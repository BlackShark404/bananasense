import os
from ultralytics import YOLO

_model = None

WEIGHTS_PATH = os.path.join(os.path.dirname(__file__), "..", "weights", "best.pt")

CLASS_NAMES = ["Unripe", "Ripe", "Overripe"]


def load_model() -> YOLO:
    """Load the YOLOv26n model from disk (singleton)."""
    global _model
    if _model is None:
        if not os.path.exists(WEIGHTS_PATH):
            raise FileNotFoundError(f"Model weights not found at {WEIGHTS_PATH}")
        _model = YOLO(WEIGHTS_PATH)
        print(f"✅ Model loaded from {WEIGHTS_PATH}")
    return _model


def get_model() -> YOLO:
    """Return the loaded model instance."""
    if _model is None:
        return load_model()
    return _model
