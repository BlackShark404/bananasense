import time
from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from .connection_manager import manager
from .detection import run_detection, decode_base64_frame

router = APIRouter()


@router.websocket("/ws/detect")
async def websocket_detect(websocket: WebSocket):
    """
    WebSocket endpoint for real-time banana ripeness detection.

    Protocol:
    1. Client connects
    2. Client sends JSON: { "frame": "<base64 encoded JPEG>" }
    3. Server responds with JSON: {
           "detections": [...],
           "annotated_frame": "<base64>",
           "count": N,
           "inference_time_ms": X
       }
    4. Loop until client disconnects
    """
    await manager.connect(websocket)

    try:
        while True:
            # Receive frame data from client
            data = await websocket.receive_json()

            frame_data = data.get("frame")
            if not frame_data:
                await manager.send_json(websocket, {
                    "error": "No frame data provided. Send {'frame': '<base64>'}"
                })
                continue

            try:
                # Decode base64 frame
                frame = decode_base64_frame(frame_data)

                # Run detection with timing
                start_time = time.time()
                result = run_detection(frame)
                inference_time = (time.time() - start_time) * 1000  # ms

                # Send results back
                await manager.send_json(websocket, {
                    "detections": result["detections"],
                    "annotated_frame": result["annotated_frame"],
                    "summary": result["summary"],
                    "count": len(result["detections"]),
                    "inference_time_ms": round(inference_time, 2),
                })

            except ValueError as e:
                await manager.send_json(websocket, {"error": str(e)})
            except Exception as e:
                await manager.send_json(websocket, {"error": f"Detection failed: {str(e)}"})

    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception:
        manager.disconnect(websocket)
