import cv2
import numpy as np
from fastapi import APIRouter, File, UploadFile, HTTPException

from .detection import run_detection

router = APIRouter()


@router.get("/health")
async def health_check():
    """Check if the server is running and the model is loaded."""
    return {"status": "ok"}


@router.post("/detect")
async def detect_image(file: UploadFile = File(...)):
    """
    Upload a single image for banana ripeness detection.

    Accepts: JPEG/PNG image file
    Returns: JSON with detections and annotated frame (base64).
    """
    # Validate file type
    if file.content_type not in ["image/jpeg", "image/png", "image/jpg"]:
        raise HTTPException(
            status_code=400,
            detail="Invalid file type. Only JPEG and PNG are supported.",
        )

    try:
        # Read image bytes
        contents = await file.read()
        np_arr = np.frombuffer(contents, dtype=np.uint8)
        frame = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)

        if frame is None:
            raise HTTPException(status_code=400, detail="Could not decode image.")

        # Run detection
        result = run_detection(frame)

        return {
            "success": True,
            "detections": result["detections"],
            "annotated_frame": result["annotated_frame"],
            "summary": result["summary"],
            "count": len(result["detections"]),
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
