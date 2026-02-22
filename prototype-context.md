# AI-Based Banana Ripeness Detection System (Live Camera Prototype)

## 1. Project Overview

This prototype is a real-time banana ripeness detection system that uses a laptop camera to detect and classify bananas into three categories:

* Unripe
* Ripe
* Overripe

The system runs locally on a MacBook Air M1 and performs live object detection using a lightweight YOLOv26n model. The backend is built with Python and FastAPI, while the frontend interface is developed using React.

The goal of this prototype is to demonstrate a working, real-time AI detection system before integrating additional IoT hardware components.

---

## 2. Objectives

* Develop a real-time banana ripeness detection system
* Use a lightweight object detection model optimized for edge performance
* Provide a clean web-based interface for live monitoring
* Ensure the system runs smoothly on a standard laptop without dedicated IoT hardware
* Create a scalable architecture that can later integrate with ESP32, LCD, or other external devices

---

## 3. System Architecture

### High-Level Flow

Laptop Camera → OpenCV → YOLOv26n Model → FastAPI Backend → React Frontend → Display Results

### Component Breakdown

#### 3.1 Camera & Frame Capture

* Uses MacBook Air M1 built-in webcam
* Frames captured using OpenCV
* Frames resized and preprocessed before inference

#### 3.2 AI Model (YOLOv26n)

* Nano version for lightweight inference
* Custom-trained on banana ripeness dataset
* Detects banana objects and classifies ripeness level
* Outputs:

  * Bounding boxes
  * Class labels
  * Confidence scores

#### 3.3 Backend (Python + FastAPI)

Responsibilities:

* Load trained YOLOv26n model
* Handle live frame processing
* Perform inference
* Return detection results via REST API or WebSocket
* Manage system configuration

Possible API Endpoints:

* `GET /health` → Check server status
* `POST /detect` → Send single frame for detection (fallback mode)
* `WS /ws/detect` → WebSocket endpoint for real-time bidirectional detection streaming

WebSocket Responsibilities:

* Maintain persistent connection between frontend and backend
* Stream detection results in real time
* Reduce latency compared to repeated HTTP requests
* Enable start/stop live detection dynamically

#### 3.4 Frontend (React)

Responsibilities:

* Display live camera feed
* Show bounding boxes and ripeness labels
* Display confidence scores
* Show summary statistics (optional)
* Provide start/stop detection controls

---

## 4. Detection Strategy

This prototype uses object detection instead of simple classification because:

* It can detect multiple bananas in one frame
* Each banana can be classified individually
* It is more scalable for real-world deployment

However, the model is limited to 3 classes only to reduce complexity:

1. Unripe
2. Ripe
3. Overripe

This keeps training manageable and improves accuracy.

---

## 5. Hardware Requirements (Prototype Phase)

* MacBook Air M1
* Built-in webcam
* Python 3.10+
* Node.js (for React frontend)

No ESP32, Raspberry Pi, or external LCD required for initial prototype.

---

## 6. Future IoT Integration (Optional Phase)

After validating the AI system, the following enhancements can be added:

* ESP32 for external LCD display
* LED indicators (Green = Ripe, Yellow = Unripe, Red = Overripe)
* MQTT communication
* Deployment to Raspberry Pi for edge computing

These additions are optional and will only be implemented if time permits.

---

## 7. Folder Structure (Proposed)

```
banana-ripeness-system/
│
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── model_loader.py
│   │   ├── detection.py
│   │   └── routes.py
│   ├── requirements.txt
│   └── weights/
│       └── yolov26n.pt
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── App.jsx
│   └── package.json
│
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── model_loader.py
│   │   ├── detection.py
│   │   ├── routes.py
│   │   ├── websocket_handler.py   # Handles WebSocket real-time streaming
│   │   └── connection_manager.py  # Manages active WebSocket connections
│   ├── requirements.txt
│   └── weights/
│       └── yolov26n.pt
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   │   └── websocket.js      # Handles frontend WebSocket connection
│   │   └── App.jsx
│   └── package.json
│
└── README.md
```

---

## 8. Expected Output

The system should:

* Detect bananas in real-time
* Draw bounding boxes around each detected banana
* Label each banana with:

  * Ripeness stage
  * Confidence percentage
* Operate at near real-time performance on MacBook Air M1

---

## 9. Scope Limitations

* Only supports 3 ripeness categories
* Runs locally (no cloud deployment in prototype)
* Accuracy depends on dataset quality
* Lighting conditions may affect detection performance

---

## 10. Conclusion

This prototype demonstrates a practical, scalable, and technically feasible AI-based banana ripeness detection system using modern web and machine learning technologies.

By focusing first on live laptop-based detection, the project minimizes hardware complexity while proving the core AI functionality. IoT integration can be added later once the detection system is stable and validated.
