import { forwardRef } from "react";
import "./CameraFeed.css";

const CameraFeed = forwardRef(function CameraFeed(
    { isStreaming, annotatedFrame, isDetecting, onStart, onStop, error,
        devices, selectedDeviceId, onDeviceChange },
    ref
) {
    return (
        <div className="camera-feed">
            {/* Camera selector — shown when multiple cameras are available */}
            {devices && devices.length > 1 && (
                <div className="camera-selector">
                    <label className="selector-label" htmlFor="camera-select">
                        📹 Camera
                    </label>
                    <select
                        id="camera-select"
                        className="camera-select"
                        value={selectedDeviceId}
                        onChange={(e) => onDeviceChange(e.target.value)}
                    >
                        {devices.map((d) => (
                            <option key={d.deviceId} value={d.deviceId}>
                                {d.label}
                            </option>
                        ))}
                    </select>
                </div>
            )}

            <div className="feed-container">
                {/* Live camera video (hidden when showing annotated results) */}
                <video
                    ref={ref}
                    className={`feed-video ${isDetecting && annotatedFrame ? "hidden" : ""}`}
                    autoPlay
                    playsInline
                    muted
                />

                {/* Annotated frame from YOLO (shown during detection) */}
                {isDetecting && annotatedFrame && (
                    <img
                        className="feed-annotated"
                        src={`data:image/jpeg;base64,${annotatedFrame}`}
                        alt="Annotated detection"
                    />
                )}

                {/* Camera not started overlay */}
                {!isStreaming && !error && (
                    <div className="feed-placeholder">
                        <span className="placeholder-icon">📷</span>
                        <p>Camera feed will appear here</p>
                        <p className="placeholder-hint">Click "Start Detection" to begin</p>
                    </div>
                )}

                {/* Error overlay */}
                {error && (
                    <div className="feed-error">
                        <span className="error-icon">⚠️</span>
                        <p>{error}</p>
                    </div>
                )}
            </div>

            {/* Controls */}
            <div className="feed-controls">
                {!isDetecting ? (
                    <button className="btn btn-start" onClick={onStart} id="start-detection">
                        <span className="btn-icon">▶</span>
                        Start Detection
                    </button>
                ) : (
                    <button className="btn btn-stop" onClick={onStop} id="stop-detection">
                        <span className="btn-icon">■</span>
                        Stop Detection
                    </button>
                )}
            </div>
        </div>
    );
});

export default CameraFeed;
