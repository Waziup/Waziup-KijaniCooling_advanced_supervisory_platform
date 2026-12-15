"""
Sensor history cache for KijaniCooling ASB system dashboard.
Keeps the readings of a WaziGate sensor over the last days, grouped by hour, for the weekly performance metrics
and the trend graphs. The first load reads the full period from WaziGate, later refreshes only read the values
posted since the previous refresh, so serving the dashboard stays fast.
The raw readings are kept (not only hourly sums) so they can be aggregated with the MEAN, MEDIAN or MODE.
"""

import re
import threading
import time
from datetime import datetime, timedelta, timezone

from data_ingestion.wazigate import wazigate_EdgeAPI_util
from util_api import aggregation

show_debug_print = True

class SensorHistory:
    def __init__(self, device_name, sensor_key, days=14, refresh_interval=300):
        self.device_name = device_name
        self.sensor_key = sensor_key
        self.days = days                            # period kept in the cache
        self.refresh_interval = refresh_interval    # in seconds
        self._buckets = {}                          # {hour datetime (UTC): [readings]}, replaced (not changed) on refresh
        self._fetched_until = None                  # values up to this time are in the buckets
        self._ids = None                            # (device_id, sensor_id) the buckets belong to
        self._loaded = False                        # True once a refresh succeeded
        self._updated = 0                           # time of the last refresh attempt
        self._lock = threading.Lock()

    @property
    def loaded(self):
        return self._loaded

    def periods(self, days=7, points_per_day=1, utc_offset_hours=0, wait=True):
        """
        Aggregates over the last days (today included), points_per_day periods per day, oldest first:
        [{"time": start of the period "YYYY-MM-DDTHH:00:00Z", "value": .. or None}]
        Days are local days, utc_offset_hours from UTC (e.g. 3 for EAT). With 2 points per day, the periods are
        00:00-11:59 and 12:00-23:59. Periods without readings (e.g. the rest of today) have the value None.
        """
        buckets = self._fresh_buckets(wait)
        period_hours = 24 // points_per_day
        offset = timedelta(hours=utc_offset_hours)
        local_midnight = (current_hour() + offset).replace(hour=0) # today 00:00 local, as a UTC-labelled time
        start = local_midnight - timedelta(days=days - 1) - offset # first local midnight, in UTC
        points = []
        for i in range(days * points_per_day):
            period_start = start + timedelta(hours=i * period_hours)
            values = [v for h in range(period_hours) for v in buckets.get(period_start + timedelta(hours=h), ())]
            points.append({
                "time": period_start.strftime("%Y-%m-%dT%H:00:00Z"),
                "value": aggregation.round_value(aggregation.aggregate(values))
            })
        return points

    def readings(self, from_hour, to_hour, wait=True):
        # All readings from the start of from_hour to the end of to_hour (UTC hours)
        buckets = self._fresh_buckets(wait)
        return [v for hour, values in buckets.items() if from_hour <= hour <= to_hour for v in values]

    def preload(self, retry_interval=30):
        # Fill the cache in the background (e.g. when the API server starts),
        # retrying until the WaziGate IDs are in the config file and WaziGate answers
        def run():
            while not self._loaded:
                with self._lock:
                    if not self._loaded:
                        self._refresh()
                if not self._loaded:
                    time.sleep(retry_interval)
        threading.Thread(target=run, name=f"Preload-{self.sensor_key}", daemon=True).start()

    def _fresh_buckets(self, wait):
        # Return the cached buckets, refreshing them when outdated:
        # first load with wait=True: wait for the data; otherwise refresh in the background and serve the cache
        if not self._loaded and wait:
            with self._lock:
                if not self._loaded:
                    self._refresh()
        elif time.time() - self._updated > self.refresh_interval and self._lock.acquire(blocking=False):
            threading.Thread(target=self._refresh_and_release, name=f"History-{self.sensor_key}", daemon=True).start()
        return self._buckets

    def _refresh_and_release(self):
        try:
            self._refresh()
        finally:
            self._lock.release()

    def _refresh(self):
        try:
            data = wazigate_EdgeAPI_util.load_json()
            device = data.get("devices", {}).get(self.device_name, {})
            ids = (device.get("device_id"), device.get("sensors", {}).get(self.sensor_key, {}).get("wazigate_id"))
            if not all(ids):
                raise Exception(f"WaziGate IDs not set for {self.device_name}/ {self.sensor_key}")
            fetched_until = self._fetched_until if ids == self._ids else None # device or sensor recreated: start over

            now = datetime.now(timezone.utc).replace(microsecond=0)
            start = now.replace(minute=0, second=0) - timedelta(hours=self.days * 24 - 1)
            from_time = max(fetched_until + timedelta(seconds=1), start) if fetched_until else start
            values = wazigate_EdgeAPI_util.get_sensor_values(ids[0], ids[1], from_time, now)

            # Build new buckets and swap them in, so readers never see a half-updated cache
            old = self._buckets if fetched_until else {}
            buckets = {h: list(v) for h, v in old.items() if h >= start} # drop hours older than the period
            for item in values:
                value, hour = item.get("value"), parse_hour(item.get("time"))
                if hour is not None and hour >= start and aggregation.is_number(value):
                    buckets.setdefault(hour, []).append(value)
            self._buckets, self._fetched_until, self._ids = buckets, now, ids
            self._loaded = True
            if show_debug_print: print(f"[HISTORY CACHE] {self.sensor_key}: {len(values)} new values since {from_time.isoformat()}")
        except Exception as e:
            print(f"[HISTORY CACHE] Error refreshing {self.sensor_key} history: {e}")
        finally:
            self._updated = time.time()

def current_hour():
    return datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)

def parse_hour(timestamp):
    # WaziGate timestamps are RFC3339 with up to nanoseconds, e.g. "2026-10-29T12:34:56.123456789+03:00"
    if not timestamp:
        return None
    try:
        ts = re.sub(r"(\.\d{6})\d+", r"\1", str(timestamp)).replace("Z", "+00:00")
        t = datetime.fromisoformat(ts)
        if t.tzinfo is None:
            t = t.replace(tzinfo=timezone.utc)
        return t.astimezone(timezone.utc).replace(minute=0, second=0, microsecond=0)
    except ValueError:
        return None
