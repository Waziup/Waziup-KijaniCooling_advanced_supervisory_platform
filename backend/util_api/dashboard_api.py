"""
Dashboard API service for KijaniCooling ASB system.
Returns the latest WaziGate sensor values and the weekly performance metrics shown on the dashboard.
The weekly metrics aggregate the readings of the last 7 days with the method set in main.py (MEAN, MEDIAN or MODE).
"""

from datetime import date, timedelta

from flask import Blueprint, jsonify, request

from data_ingestion.wazigate import wazigate_EdgeAPI_util
from util_api import aggregation
from util_api.history_cache import SensorHistory, current_hour

BIODIGESTER_DEVICE_NAME = "KijaniCooling ASB-biodigester"
CHILLER_DEVICE_NAME = "KijaniCooling ASB-chiller"
METRICS_DEVICE_NAME = "KijaniCooling ASB metrics"

# Sensors shown on the dashboard, per WaziGate device (signal names from the P&ID parameters list)
DASHBOARD_SENSORS = {
    BIODIGESTER_DEVICE_NAME: [
        "pi_11", "ti_14", "ty_06", "lit_06",                    # biogas pressure (PT 11), biogas temp (TE 14), heating system, substrate level
        "pi_06_3", "ti_06_1", "ti_06_4", "fit_04",              # biogas pressure (PT 06 3), substrate temp, biogas temp, substrate flow
        "si_02", "al_02",                                       # slurry/feeding pump status and alarm
        "si_03", "al_03",                                       # storing tank stirrer status and alarm
        "si_07", "al_07",                                       # digestate pump status and alarm
        "si_06", "al_06"                                        # substrate recycling pump status and alarm
    ],
    CHILLER_DEVICE_NAME: ["vg1", "th1", "th2", "vc1", "pg1", "cc1", "cc2", "ch1"]
    # The metrics device (energy output, gas production, substrate feeding rate) is shown as weekly aggregates,
    # see compute_weekly_metrics()
}

# Weekly performance metrics, computed from the metrics device value history on WaziGate
WEEKLY_METRICS = ["energy_output", "gas_production", "substrate_feeding_rate"]
WEEK_DAYS = 7

dashboard_api = Blueprint("dashboard_api", __name__, url_prefix="/kijanicooling/api/v1")

# Readings of the metrics over the last 2 weeks: this week for the cards and graphs, the previous one for the % change
metric_histories = {metric: SensorHistory(METRICS_DEVICE_NAME, metric, days=2 * WEEK_DAYS) for metric in WEEKLY_METRICS}

def preload_history():
    for history in metric_histories.values():
        history.preload()

def get_device_sensor_values(device_name, sensor_keys, data=None):
    # Look up the WaziGate IDs in the config file, then read the latest sensor values from WaziGate
    # Returns {sensor_key: value}
    if data is None:
        data = wazigate_EdgeAPI_util.load_json()
    device = data.get("devices", {}).get(device_name, {})
    device_id = device.get("device_id")
    if not device_id:
        raise Exception(f"device_id not set for {device_name}")

    wazigate_device = wazigate_EdgeAPI_util.get_device(device_id)
    wazigate_values = {s.get("id"): s.get("value") for s in wazigate_device.get("sensors") or []}

    sensors = device.get("sensors", {})
    values = {}
    for sensor_key in sensor_keys:
        sensor_id = sensors.get(sensor_key, {}).get("wazigate_id")
        values[sensor_key] = wazigate_values.get(sensor_id) if sensor_id else None
    return values

def percent_change(previous, current):
    if previous is None or current is None or previous == 0:
        return None
    return round((current - previous) / abs(previous) * 100, 1)

def compute_weekly_metrics():
    """
    Aggregate the cached metrics history with the method set in main.py (MEAN, MEDIAN or MODE) and return:
      values: aggregate of the last 7 days (the last 168 hours), {"ENERGY_OUTPUT": .., ...}
      change: % change of that aggregate compared to the 7 days before, {"ENERGY_OUTPUT": .., ...}
      trends: aggregate of each of the last 7 days (UTC days), [{"date", "day", "ENERGY_OUTPUT", ...}]
    Values are None until the history is loaded from WaziGate (the cache loads in the background).
    """
    this_week_end = current_hour()
    this_week_start = this_week_end - timedelta(hours=WEEK_DAYS * 24 - 1)
    previous_week_end = this_week_start - timedelta(hours=1)
    previous_week_start = this_week_start - timedelta(days=WEEK_DAYS)

    values, change, trends = {}, {}, None
    for metric, history in metric_histories.items():
        key = metric.upper()
        this_week = aggregation.aggregate(history.readings(this_week_start, this_week_end, wait=False))
        previous_week = aggregation.aggregate(history.readings(previous_week_start, previous_week_end, wait=False))
        values[key] = aggregation.round_value(this_week)
        change[key] = percent_change(previous_week, this_week)
        days = history.periods(WEEK_DAYS, wait=False)
        if trends is None:
            trends = [{"date": p["time"][:10], "day": date.fromisoformat(p["time"][:10]).strftime("%a")} for p in days]
        for point, day in zip(trends, days):
            point[key] = day["value"]
    return {"values": values, "change": change, "trends": trends}

@dashboard_api.route("/dashboard-biodigester", methods=["GET"])
def get_dashboard_biodigester():
    try:
        data = wazigate_EdgeAPI_util.load_json()
    except Exception as e:
        print(f"[DASHBOARD API] Error loading config: {e}")
        return jsonify({"error": "Failed to load WaziGate config"}), 500

    values = {}
    errors = 0
    for device_name, sensor_keys in DASHBOARD_SENSORS.items():
        try:
            device_values = get_device_sensor_values(device_name, sensor_keys, data)
        except Exception as e: # keep the values of the other devices
            errors += 1
            print(f"[DASHBOARD API] Error reading {device_name} values: {e}")
            device_values = dict.fromkeys(sensor_keys)
        values.update({key.upper(): value for key, value in device_values.items()})
    if errors == len(DASHBOARD_SENSORS):
        return jsonify({"error": "Failed to read sensor values from WaziGate"}), 502

    weekly = compute_weekly_metrics()
    values["GAS_PRODUCTION_TARGET"] = data.get("gas_production_target")
    values["AGGREGATION_METHOD"] = aggregation.get_method()
    values["WEEKLY_VALUES"] = weekly["values"]
    values["WEEKLY_CHANGE"] = weekly["change"]
    values["WEEKLY_TRENDS"] = weekly["trends"]
    return jsonify(values)

@dashboard_api.route("/dashboard-aggregate-<method>", methods=["GET", "POST"])
def set_dashboard_aggregation_method(method):
    # Switch the aggregation method of the weekly metrics and graphs, e.g. /dashboard-aggregate-median.
    # Kept in memory: after a restart the method set in main.py (AGGREGATION_METHOD) is used again
    try:
        aggregation.set_method(method)
    except ValueError as e:
        return jsonify({"error": str(e), "method": aggregation.get_method()}), 400
    print(f"[DASHBOARD API] Aggregation method set to {aggregation.get_method()}")
    return jsonify({"method": aggregation.get_method()})

def graph_points(metric):
    # Graph points of a metric over the last 7 days, aggregation.GRAPH_POINTS_PER_DAY points per day.
    # The optional "utc_offset" query parameter (minutes, as sent by the browser) makes the days local days;
    # the readings are grouped by hour, so it is rounded to whole hours
    utc_offset = request.args.get("utc_offset", default=0, type=int)
    utc_offset_hours = round(max(-14 * 60, min(14 * 60, utc_offset)) / 60)
    return metric_histories[metric].periods(WEEK_DAYS, aggregation.GRAPH_POINTS_PER_DAY, utc_offset_hours)

@dashboard_api.route("/dashboard-energy-output-history", methods=["GET"])
def get_dashboard_energy_output_history():
    # Energy output (kWh) over the last 7 days, aggregated per day (or half day) with the current method
    return jsonify({
        "method": aggregation.get_method(),
        "points_per_day": aggregation.GRAPH_POINTS_PER_DAY,
        "values": graph_points("energy_output")
    })

@dashboard_api.route("/dashboard-biogas-production", methods=["GET"])
def get_dashboard_biogas_production():
    # Gas production (m3/h) over the last 7 days, aggregated per day (or half day) with the current method,
    # with the target gas production
    try:
        target = wazigate_EdgeAPI_util.load_json().get("gas_production_target")
    except Exception as e:
        print(f"[DASHBOARD API] Error loading config: {e}")
        target = None
    return jsonify({
        "method": aggregation.get_method(),
        "points_per_day": aggregation.GRAPH_POINTS_PER_DAY,
        "target": target,
        "values": graph_points("gas_production")
    })
