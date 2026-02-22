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

    # Color map based on ripeness classification (BGR format)
    COLOR_MAP = {
        "Unripe":   (0, 200, 0),     # Green
        "Ripe":     (0, 220, 255),    # Yellow
        "Overripe": (0, 0, 220),      # Red
    }
    TEXT_COLOR_MAP = {
        "Unripe":   (0, 0, 0),        # Black text on green
        "Ripe":     (0, 0, 0),        # Black text on yellow
        "Overripe": (255, 255, 255),  # White text on red
    }
    DEFAULT_COLOR = (200, 200, 200)   # Gray fallback
    DEFAULT_TEXT = (0, 0, 0)          # Black fallback

    # Draw annotated frame with classification-based colors
    annotated = frame.copy()
    for det in detections:
        x1 = int(det["bbox"]["x1"])
        y1 = int(det["bbox"]["y1"])
        x2 = int(det["bbox"]["x2"])
        y2 = int(det["bbox"]["y2"])
        label = det["class_name"]
        conf = det["confidence"]

        color = COLOR_MAP.get(label, DEFAULT_COLOR)
        text_color = TEXT_COLOR_MAP.get(label, DEFAULT_TEXT)

        # Draw bounding box
        cv2.rectangle(annotated, (x1, y1), (x2, y2), color, 2)

        # Draw label background and text
        text = f"{label} {conf:.0%}"
        (tw, th), _ = cv2.getTextSize(text, cv2.FONT_HERSHEY_SIMPLEX, 0.6, 1)
        cv2.rectangle(annotated, (x1, y1 - th - 8), (x1 + tw + 4, y1), color, -1)
        cv2.putText(annotated, text, (x1 + 2, y1 - 4),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.6, text_color, 1, cv2.LINE_AA)

    # Encode to base64 JPEG
    _, buffer = cv2.imencode(".jpg", annotated, [cv2.IMWRITE_JPEG_QUALITY, 85])
    annotated_b64 = base64.b64encode(buffer).decode("utf-8")

    summary = compute_summary(detections)

    return {
        "detections": detections,
        "annotated_frame": annotated_b64,
        "summary": summary,
    }


def compute_summary(detections: list) -> dict:
    """
    Compute an aggregate summary across all detected bananas in a frame.

    Returns:
        dict with total_detected, avg_confidence, dominant_class,
        class_counts, and class_avg_confidence.
    """
    class_names = ["Unripe", "Ripe", "Overripe"]
    class_counts = {c: 0 for c in class_names}
    class_conf_sums = {c: 0.0 for c in class_names}

    for det in detections:
        name = det["class_name"]
        if name in class_counts:
            class_counts[name] += 1
            class_conf_sums[name] += det["confidence"]

    total = len(detections)
    avg_confidence = round(sum(d["confidence"] for d in detections) / total, 4) if total > 0 else 0.0

    # Per-class average confidence
    class_avg_confidence = {}
    for c in class_names:
        if class_counts[c] > 0:
            class_avg_confidence[c] = round(class_conf_sums[c] / class_counts[c], 4)
        else:
            class_avg_confidence[c] = 0.0

    # Dominant class = the one with the most detections
    dominant_class = max(class_counts, key=class_counts.get) if total > 0 else None

    return {
        "total_detected": total,
        "avg_confidence": avg_confidence,
        "dominant_class": dominant_class,
        "class_counts": class_counts,
        "class_avg_confidence": class_avg_confidence,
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
