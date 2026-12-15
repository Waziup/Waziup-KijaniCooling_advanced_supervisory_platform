"""
Aggregation methods for KijaniCooling ASB system dashboard metrics.
Reduces a list of sensor readings to one value with the MEAN, MEDIAN or MODE. The method is chosen in main.py
(AGGREGATION_METHOD, or switched with the /dashboard-aggregate-<method> API) and is used for the weekly performance
cards, their weekly % change and the trend graphs. The settings below set the decimal places of the results and
the number of points per day in the trend graphs.

  MEAN:   average of the readings. For rates (m3/h, tons/h) it gives the average rate, so mean x hours = total.
  MEDIAN: middle reading. Not pulled by short spikes or dropouts (e.g. a sensor glitch or a 0 during an outage).
  MODE:   most frequent reading. Readings are continuous, so they are first rounded to MODE_SIGNIFICANT_DIGITS
          significant digits; when several values are equally frequent (e.g. all readings differ),
          the result is the mean of those values.
"""

import math
import statistics

MEAN = "MEAN"
MEDIAN = "MEDIAN"
MODE = "MODE"
METHODS = (MEAN, MEDIAN, MODE)

MODE_SIGNIFICANT_DIGITS = 3 # e.g. 523.7 -> 524, 12.34 -> 12.3, 0.1234 -> 0.123

# Decimal places of the aggregated values sent to the dashboard (cards and graphs), e.g. 2: 110.0472 -> 110.05
DECIMAL_PLACES = 1

# Points per day in the Energy Output Trend and Actual vs Target Gas Production graphs:
#   1: one point per day, aggregating all the readings of the day
#   2: two points per day, 12AM (readings from 00:00 to 11:59) and 12PM (readings from 12:00 to 23:59)
GRAPH_POINTS_PER_DAY = 1
if GRAPH_POINTS_PER_DAY not in (1, 2):
    raise ValueError(f"GRAPH_POINTS_PER_DAY must be 1 or 2, not {GRAPH_POINTS_PER_DAY}")

_method = MEAN

def set_method(method):
    # Set the aggregation method used by the dashboard, "MEAN", "MEDIAN" or "MODE"
    global _method
    name = str(method).strip().upper()
    if name not in METHODS:
        raise ValueError(f"Unknown aggregation method '{method}', use one of {', '.join(METHODS)}")
    _method = name

def get_method():
    return _method

def is_number(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)

def aggregate(values, method=None):
    # Aggregate the numeric values with the given method (default: the method set in main.py), None if no values
    values = [v for v in values if is_number(v)]
    if not values:
        return None
    method = method or _method
    if method == MEAN:
        return statistics.fmean(values)
    if method == MEDIAN:
        return statistics.median(values)
    if method == MODE:
        return statistics.fmean(statistics.multimode(round_significant(v, MODE_SIGNIFICANT_DIGITS) for v in values))
    raise ValueError(f"Unknown aggregation method '{method}'")

def round_value(value):
    # Round an aggregated value to DECIMAL_PLACES for the dashboard, None stays None
    return None if value is None else round(value, DECIMAL_PLACES)

def round_significant(value, digits):
    return float(f"{value:.{digits}g}")
