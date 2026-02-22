import { useState, useRef, useCallback, useEffect } from "react";
import { createDetectionSocket } from "../services/websocket";
import "./VideoUpload.css";

const FRAME_INTERVAL_MS = 150; // ~6-7 FPS

export default function VideoUpload({ onResult, confThreshold = 0.5 }) {
    const fileInputRef = useRef(null);
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const socketRef = useRef(null);
    const intervalRef = useRef(null);
    const confRef = useRef(confThreshold);

    const [videoSrc, setVideoSrc] = useState(null);
    const [annotatedFrame, setAnnotatedFrame] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isConnected, setIsConnected] = useState(false);
    const [progress, setProgress] = useState(0);
    const [duration, setDuration] = useState(0);
    const [error, setError] = useState(null);

    // Keep confRef in sync
    useEffect(() => {
        confRef.current = confThreshold;
    }, [confThreshold]);

    // Capture current video frame as base64 JPEG
    const captureFrame = useCallback(() => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas || video.paused || video.ended) return null;

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(video, 0, 0);
        return canvas.toDataURL("image/jpeg", 0.8);
    }, []);

    // Connect WebSocket and start frame loop
    const startDetection = useCallback(() => {
        const socket = createDetectionSocket({
            onResult: (data) => {
                setAnnotatedFrame(data.annotated_frame || null);
                onResult?.(data);
            },
            onError: (err) => console.error("Video detection error:", err),
            onOpen: () => {
                setIsConnected(true);
                // Start frame capture loop
                intervalRef.current = setInterval(() => {
                    const frame = captureFrame();
                    if (frame) {
                        socket.sendFrame(frame, confRef.current);
                    }
                }, FRAME_INTERVAL_MS);
            },
            onClose: () => {
                setIsConnected(false);
                clearInterval(intervalRef.current);
            },
        });

        socket.connect();
        socketRef.current = socket;
    }, [captureFrame, onResult]);

    // Stop detection
    const stopDetection = useCallback(() => {
        clearInterval(intervalRef.current);
        if (socketRef.current) {
            socketRef.current.disconnect();
            socketRef.current = null;
        }
        setIsConnected(false);
    }, []);

    // Handle file selection
    const handleFileSelect = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (!file.type.startsWith("video/")) {
            setError("Please select a valid video file.");
            return;
        }

        setError(null);
        setAnnotatedFrame(null);
        setIsPlaying(false);
        setProgress(0);
        stopDetection();

        const url = URL.createObjectURL(file);
        setVideoSrc(url);
    };

    // Handle drop
    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const file = e.dataTransfer.files[0];
        if (file && file.type.startsWith("video/")) {
            setError(null);
            setAnnotatedFrame(null);
            setIsPlaying(false);
            setProgress(0);
            stopDetection();
            setVideoSrc(URL.createObjectURL(file));
        } else {
            setError("Please drop a valid video file (MP4, WebM, MOV).");
        }
    };

    // Play/Pause toggle
    const togglePlayback = useCallback(() => {
        const video = videoRef.current;
        if (!video) return;

        if (video.paused) {
            video.play();
            setIsPlaying(true);
            startDetection();
        } else {
            video.pause();
            setIsPlaying(false);
            stopDetection();
        }
    }, [startDetection, stopDetection]);

    // Track progress
    const handleTimeUpdate = () => {
        const video = videoRef.current;
        if (video) {
            setProgress(video.currentTime);
        }
    };

    // Video loaded metadata
    const handleLoadedMetadata = () => {
        const video = videoRef.current;
        if (video) {
            setDuration(video.duration);
        }
    };

    // Video ended
    const handleEnded = () => {
        setIsPlaying(false);
        stopDetection();
    };

    // Seek
    const handleSeek = (e) => {
        const video = videoRef.current;
        if (video) {
            video.currentTime = parseFloat(e.target.value);
            setProgress(video.currentTime);
        }
    };

    // Clear video
    const handleClear = () => {
        stopDetection();
        if (videoSrc) URL.revokeObjectURL(videoSrc);
        setVideoSrc(null);
        setAnnotatedFrame(null);
        setIsPlaying(false);
        setProgress(0);
        setDuration(0);
        setError(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
        onResult?.({ detections: [], annotated_frame: null, count: 0 });
    };

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            stopDetection();
            if (videoSrc) URL.revokeObjectURL(videoSrc);
        };
    }, [stopDetection, videoSrc]);

    const formatTime = (s) => {
        const min = Math.floor(s / 60);
        const sec = Math.floor(s % 60).toString().padStart(2, "0");
        return `${min}:${sec}`;
    };

    return (
        <div className="video-upload">
            <h3 className="upload-title">🎬 Upload Video</h3>

            {/* Hidden canvas for frame capture */}
            <canvas ref={canvasRef} style={{ display: "none" }} />

            {!videoSrc ? (
                /* Drop zone */
                <div
                    className="drop-zone"
                    onClick={() => fileInputRef.current?.click()}
                    onDrop={handleDrop}
                    onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                >
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="video/*"
                        onChange={handleFileSelect}
                        className="file-input"
                    />
                    <div className="drop-placeholder">
                        <span className="drop-icon">🎬</span>
                        <p>Drop a video here or click to upload</p>
                        <p className="drop-hint">MP4, WebM, MOV</p>
                    </div>
                </div>
            ) : (
                /* Video player with detection overlay */
                <div className="video-player">
                    <div className="video-display" onClick={togglePlayback} style={{ cursor: "pointer" }}>
                        {/* Native video for frame extraction */}
                        <video
                            ref={videoRef}
                            src={videoSrc}
                            onTimeUpdate={handleTimeUpdate}
                            onLoadedMetadata={handleLoadedMetadata}
                            onEnded={handleEnded}
                            muted
                            playsInline
                            className="video-element"
                        />

                        {/* Annotated frame overlay */}
                        {annotatedFrame && isPlaying && (
                            <img
                                className="video-annotated-overlay"
                                src={`data:image/jpeg;base64,${annotatedFrame}`}
                                alt="Detection overlay"
                            />
                        )}

                        {/* Play overlay when paused */}
                        {!isPlaying && (
                            <div className="video-play-overlay">
                                <span className="play-icon">▶</span>
                            </div>
                        )}
                    </div>

                    {/* Controls */}
                    <div className="video-controls">
                        <button className="video-ctrl-btn" onClick={togglePlayback}>
                            {isPlaying ? "⏸" : "▶"}
                        </button>

                        <input
                            type="range"
                            min="0"
                            max={duration || 0}
                            step="0.1"
                            value={progress}
                            onChange={handleSeek}
                            className="video-progress"
                        />

                        <span className="video-time">
                            {formatTime(progress)} / {formatTime(duration)}
                        </span>

                        {isConnected && (
                            <span className="video-live-badge">● Detecting</span>
                        )}
                    </div>

                    {/* Action buttons */}
                    <div className="video-actions">
                        <button className="btn btn-clear" onClick={handleClear}>
                            Clear
                        </button>
                        <button
                            className="btn btn-replace"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            📷 Replace
                        </button>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="video/*"
                            onChange={handleFileSelect}
                            className="file-input"
                        />
                    </div>
                </div>
            )}

            {error && <p className="upload-error">⚠️ {error}</p>}
        </div>
    );
}
