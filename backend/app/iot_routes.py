"""
REST API routes for the simulated IoT sensors.
"""

from fastapi import APIRouter, Query
from .iot_simulator import get_sensor_readings, get_recommendation

router = APIRouter(prefix="/iot", tags=["IoT Sensors"])


@router.get("/sensors")
async def read_sensors(
    dominant_class: str | None = Query(None, description="Dominant banana ripeness class"),
):
    """
    Get current simulated sensor readings and a storage recommendation.

    Optionally accepts `dominant_class` (Unripe | Ripe | Overripe)
    to tailor the recommendation to the detected ripeness.
    """
    readings = get_sensor_readings()
    rec = get_recommendation(
        temperature=readings["temperature"],
        humidity=readings["humidity"],
        dominant_class=dominant_class,
    )

    return {
        **readings,
        **rec,
    }
