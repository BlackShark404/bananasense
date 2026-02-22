import base64
import cv2
import numpy as np
from .model_loader import get_model


def run_detection(frame: np.ndarray, conf_threshold: float = 0.5) -> dict:
    """
    Run YOLOv26n inference on a single frame.

    Args:
        frame: BGR numpy array (from OpenCV).
        conf_threshold: Minimum confidence to include a detection.

    Returns:
        dict with:
          - detections: list of {class_name, confidence, bbox}
          - annotated_frame: base64-encoded JPEG of the frame with boxes drawn
    """
    model = get_model()

    # Run inference
    results = model(frame, conf=conf_threshold, verbose=False)

    detections = []
    result = results[0]

    for box in result.boxes:
        cls_id = int(box.cls[0])
        confidence = float(box.conf[0])
        x1, y1, x2, y2 = box.xyxy[0].tolist()

        # Map class id to name using the model's own class mapping
        class_name = model.names.get(cls_id, f"class_{cls_id}").capitalize()

        detections.append({
            "class_name": class_name,
            "confidence": round(confidence, 4),
            "bbox": {
                "x1": round(x1, 2),
                "y1": round(y1, 2),
                "x2": round(x2, 2),
                "y2": round(y2, 2),
            },
        })

    # Draw annotated frame
    annotated = result.plot()

    # Encode to base64 JPEG
    _, buffer = cv2.imencode(".jpg", annotated, [cv2.IMWRITE_JPEG_QUALITY, 85])
    annotated_b64 = base64.b64encode(buffer).decode("utf-8")

    return {
        "detections": detections,
        "annotated_frame": annotated_b64,
    }


def decode_base64_frame(data: str) -> np.ndarray:
    """Decode a base64-encoded JPEG/PNG string into a BGR numpy array."""
    # Strip data URI prefix if present (e.g. "data:image/jpeg;base64,")
    if "," in data:
        data = data.split(",", 1)[1]

    img_bytes = base64.b64decode(data)
    np_arr = np.frombuffer(img_bytes, dtype=np.uint8)
    frame = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)

    if frame is None:
        raise ValueError("Failed to decode image from base64 data")

    return frame
