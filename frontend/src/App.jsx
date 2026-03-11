import { useState, useRef, useCallback, useEffect } from "react";
import Header from "./components/Header";
import CameraFeed from "./components/CameraFeed";
import ImageUpload from "./components/ImageUpload";
import VideoUpload from "./components/VideoUpload";
import StatsPanel from "./components/StatsPanel";
import IoTSensorPanel from "./components/IoTSensorPanel";
import { createDetectionSocket } from "./services/websocket";
import { useCamera } from "./hooks/useCamera";
import "./App.css";

const FRAME_INTERVAL_MS = 150; // ~6-7 FPS to balance performance/responsiveness

export default function App() {
  const { videoRef, isStreaming, error: cameraError, startCamera, stopCamera, captureFrame,
    devices, selectedDeviceId, setSelectedDeviceId } = useCamera();
  const socketRef = useRef(null);
  const intervalRef = useRef(null);

  const [isConnected, setIsConnected] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [detections, setDetections] = useState([]);
  const [annotatedFrame, setAnnotatedFrame] = useState(null);
  const [inferenceTime, setInferenceTime] = useState(null);
  const [summary, setSummary] = useState(null);
  const [mode, setMode] = useState("live"); // "live" or "upload"
  const [confThreshold, setConfThreshold] = useState(0.5);
  const confThresholdRef = useRef(0.5);

  // Handle detection results from WebSocket
  const handleResult = useCallback((data) => {
    setDetections(data.detections || []);
    setAnnotatedFrame(data.annotated_frame || null);
    setInferenceTime(data.inference_time_ms || null);
    setSummary(data.summary || null);
  }, []);

  // Start live detection
  const handleStart = useCallback(async () => {
    // 1. Start camera
    await startCamera();

    // 2. Connect WebSocket
    const socket = createDetectionSocket({
      onResult: handleResult,
      onError: (err) => console.error("Detection error:", err),
      onOpen: () => {
        setIsConnected(true);
        setIsDetecting(true);

        // 3. Start sending frames
        intervalRef.current = setInterval(() => {
          const frame = captureFrame();
          if (frame) {
            socket.sendFrame(frame, confThresholdRef.current);
          }
        }, FRAME_INTERVAL_MS);
      },
      onClose: () => {
        setIsConnected(false);
        setIsDetecting(false);
        clearInterval(intervalRef.current);
      },
    });

    socket.connect();
    socketRef.current = socket;
  }, [startCamera, captureFrame, handleResult, selectedDeviceId]);

  // Stop live detection
  const handleStop = useCallback(() => {
    // Stop frame capture loop
    clearInterval(intervalRef.current);

    // Disconnect WebSocket
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }

    // Stop camera
    stopCamera();

    // Reset state
    setIsDetecting(false);
    setIsConnected(false);
    setAnnotatedFrame(null);
  }, [stopCamera]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearInterval(intervalRef.current);
      socketRef.current?.disconnect();
    };
  }, []);

  // Handle upload results
  const handleUploadResult = useCallback((data) => {
    setDetections(data.detections || []);
    setInferenceTime(null);
    setSummary(data.summary || null);
  }, []);

  // Switch modes cleanly
  const switchMode = useCallback((newMode) => {
    if (isDetecting) handleStop();
    setDetections([]);
    setAnnotatedFrame(null);
    setInferenceTime(null);
    setSummary(null);
    setMode(newMode);
  }, [isDetecting, handleStop]);

  // Handle camera device change
  const handleDeviceChange = useCallback(async (deviceId) => {
    setSelectedDeviceId(deviceId);
    // If currently streaming/detecting, restart with new device
    if (isDetecting) {
      // Stop current stream tracks, then restart camera with the new device
      if (videoRef.current && videoRef.current.srcObject) {
        videoRef.current.srcObject.getTracks().forEach((t) => t.stop());
        videoRef.current.srcObject = null;
      }
      await startCamera(deviceId);
    }
  }, [isDetecting, setSelectedDeviceId, startCamera, videoRef]);

  return (
    <div className="app">
      <Header isConnected={isConnected} isDetecting={isDetecting} />

      <main className="main-content">
        {/* Mode Toggle */}
        <div className="mode-toggle">
          <button
            className={`mode-btn ${mode === "live" ? "active" : ""}`}
            onClick={() => switchMode("live")}
            id="mode-live"
          >
            🎥 Live Camera
          </button>
          <button
            className={`mode-btn ${mode === "upload" ? "active" : ""}`}
            onClick={() => switchMode("upload")}
            id="mode-upload"
          >
            📁 Upload Image
          </button>
          <button
            className={`mode-btn ${mode === "video" ? "active" : ""}`}
            onClick={() => switchMode("video")}
            id="mode-video"
          >
            🎬 Upload Video
          </button>
        </div>

        {/* Confidence Threshold Slider */}
        <div className="threshold-control">
          <label className="threshold-label" htmlFor="conf-slider">
            Confidence Threshold
          </label>
          <div className="threshold-slider-row">
            <input
              id="conf-slider"
              type="range"
              min="0.1"
              max="1.0"
              step="0.05"
              value={confThreshold}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                setConfThreshold(val);
                confThresholdRef.current = val;
              }}
              className="threshold-slider"
            />
            <span className="threshold-value">{(confThreshold * 100).toFixed(0)}%</span>
          </div>
        </div>

        <div className="content-grid">
          <div className="camera-section">
            {mode === "live" ? (
              <CameraFeed
                ref={videoRef}
                isStreaming={isStreaming}
                annotatedFrame={annotatedFrame}
                isDetecting={isDetecting}
                onStart={handleStart}
                onStop={handleStop}
                error={cameraError}
                devices={devices}
                selectedDeviceId={selectedDeviceId}
                onDeviceChange={handleDeviceChange}
              />
            ) : mode === "upload" ? (
              <ImageUpload onResult={handleUploadResult} confThreshold={confThreshold} />
            ) : (
              <VideoUpload onResult={handleResult} confThreshold={confThreshold} />
            )}
          </div>

          <div className="stats-section">
            <StatsPanel
              detections={detections}
              summary={summary}
              inferenceTime={inferenceTime}
              isDetecting={isDetecting}
            />
            <IoTSensorPanel dominantClass={summary?.dominant_class ?? null} />
          </div>
        </div>
      </main>

      <footer className="footer">
        <p>BananaSense P4 · YOLOv26n · Real-time Banana Ripeness Detection</p>
      </footer>
    </div>
  );
}
