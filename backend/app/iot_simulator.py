"""
Simulated IoT sensor module for BananaSense.

Generates realistic temperature & humidity readings and provides
banana storage recommendations based on current conditions and ripeness.
"""

import random
import time
import math

# ── Simulator state (persists across requests) ──────────────────────────
_state = {
    "temp_base": 27.0,       # °C — starting base temperature
    "humidity_base": 68.0,   # %  — starting base humidity
    "last_tick": time.time(),
    "temp_offset": 0.0,
    "humidity_offset": 0.0,
}


def _drift(current: float, speed: float = 0.3, limit: float = 3.0) -> float:
    """Apply a small random walk drift, clamped to ±limit."""
    delta = random.uniform(-speed, speed)
    new = current + delta
    return max(-limit, min(limit, new))


def get_sensor_readings() -> dict:
    """
    Return simulated temperature (°C) and humidity (%) readings.
    Values fluctuate realistically over time around their base.
    """
    now = time.time()
    elapsed = now - _state["last_tick"]
    _state["last_tick"] = now

    # Slow natural sine-wave cycle (~5 min period) overlaid on random drift
    cycle = math.sin(now / 300) * 1.5

    _state["temp_offset"] = _drift(_state["temp_offset"], speed=0.25, limit=3.0)
    _state["humidity_offset"] = _drift(_state["humidity_offset"], speed=0.4, limit=6.0)

    temperature = round(_state["temp_base"] + _state["temp_offset"] + cycle, 1)
    humidity = round(
        max(20, min(99, _state["humidity_base"] + _state["humidity_offset"] + cycle * 2)),
        1,
    )

    return {"temperature": temperature, "humidity": humidity}


# ── Recommendation engine ───────────────────────────────────────────────

# Ideal ranges per ripeness stage
_IDEAL_RANGES = {
    "Unripe": {
        "temp": (18, 22),
        "humidity": (85, 95),
        "goal": "Speed up ripening",
    },
    "Ripe": {
        "temp": (12, 14),
        "humidity": (85, 95),
        "goal": "Preserve freshness",
    },
    "Overripe": {
        "temp": (10, 12),
        "humidity": (50, 70),
        "goal": "Slow further decay",
    },
}


def _assess(value: float, low: float, high: float) -> str:
    """Return 'low', 'ok', or 'high' relative to the ideal range."""
    if value < low:
        return "low"
    elif value > high:
        return "high"
    return "ok"


def get_recommendation(
    temperature: float,
    humidity: float,
    dominant_class: str | None = None,
) -> dict:
    """
    Generate a storage recommendation based on sensor readings and
    the dominant banana ripeness detected.

    Returns dict with:
        recommendation (str): human-readable advice
        status (str): 'optimal' | 'warning' | 'critical'
        ideal_temp (str): ideal temperature range text
        ideal_humidity (str): ideal humidity range text
    """
    if not dominant_class or dominant_class not in _IDEAL_RANGES:
        # Generic advice when no detection is running
        tips = []
        status = "optimal"

        if temperature > 30:
            tips.append("🌡️ Temperature is high — move bananas to a cooler area")
            status = "warning"
        elif temperature < 12:
            tips.append("❄️ Temperature is very low — bananas may suffer chill injury")
            status = "warning"

        if humidity > 90:
            tips.append("💧 Humidity is very high — ensure ventilation to prevent mold")
            status = "warning"
        elif humidity < 40:
            tips.append("🏜️ Humidity is low — bananas may dry out quickly")
            status = "warning"

        if not tips:
            tips.append("✅ Conditions are acceptable for general banana storage")

        return {
            "recommendation": " · ".join(tips),
            "status": status,
            "ideal_temp": "13–22°C (varies by ripeness)",
            "ideal_humidity": "50–95% (varies by ripeness)",
        }

    # Ripeness-specific advice
    ideal = _IDEAL_RANGES[dominant_class]
    t_lo, t_hi = ideal["temp"]
    h_lo, h_hi = ideal["humidity"]

    t_status = _assess(temperature, t_lo, t_hi)
    h_status = _assess(humidity, h_lo, h_hi)

    tips = []
    severity = 0  # 0 = optimal, 1 = warning, 2 = critical

    # Temperature advice
    if t_status == "high":
        diff = temperature - t_hi
        if diff > 10:
            tips.append(f"🔴 Temperature is {temperature}°C — far too hot! Move to cold storage immediately")
            severity = max(severity, 2)
        elif diff > 5:
            tips.append(f"🟠 Temperature is {temperature}°C — reduce to {t_lo}–{t_hi}°C for {dominant_class.lower()} bananas")
            severity = max(severity, 1)
        else:
            tips.append(f"🟡 Temperature slightly high — aim for {t_lo}–{t_hi}°C to {ideal['goal'].lower()}")
            severity = max(severity, 1)
    elif t_status == "low":
        diff = t_lo - temperature
        if diff > 5:
            tips.append(f"🔴 Temperature is {temperature}°C — too cold! Risk of chill injury")
            severity = max(severity, 2)
        else:
            tips.append(f"🟡 Temperature slightly low — warm to {t_lo}–{t_hi}°C to {ideal['goal'].lower()}")
            severity = max(severity, 1)
    else:
        tips.append(f"✅ Temperature is ideal at {temperature}°C for {dominant_class.lower()} bananas")

    # Humidity advice
    if h_status == "high":
        tips.append(f"💧 Humidity at {humidity}% — increase ventilation to reach {h_lo}–{h_hi}%")
        severity = max(severity, 1)
    elif h_status == "low":
        tips.append(f"🏜️ Humidity at {humidity}% — increase moisture to reach {h_lo}–{h_hi}%")
        severity = max(severity, 1)
    else:
        tips.append(f"✅ Humidity is ideal at {humidity}% for {dominant_class.lower()} bananas")

    status_map = {0: "optimal", 1: "warning", 2: "critical"}

    return {
        "recommendation": " · ".join(tips),
        "status": status_map[severity],
        "ideal_temp": f"{t_lo}–{t_hi}°C",
        "ideal_humidity": f"{h_lo}–{h_hi}%",
    }
