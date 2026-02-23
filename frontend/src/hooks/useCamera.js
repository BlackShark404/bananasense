import { useRef, useState, useCallback, useEffect } from "react";

/**
 * Custom hook that manages the webcam feed via getUserMedia.
 * Supports enumerating video devices so the user can pick between
 * the built-in camera and an external webcam.
 */
export function useCamera() {
    const videoRef = useRef(null);
    const canvasRef = useRef(document.createElement("canvas"));
    const [isStreaming, setIsStreaming] = useState(false);
    const [error, setError] = useState(null);
    const [devices, setDevices] = useState([]);
    const [selectedDeviceId, setSelectedDeviceId] = useState("");

    /**
     * Enumerate all video input devices.
     * Must be called after at least one getUserMedia grant so labels are populated.
     */
    const refreshDevices = useCallback(async () => {
        try {
            const allDevices = await navigator.mediaDevices.enumerateDevices();
            const videoDevices = allDevices
                .filter((d) => d.kind === "videoinput")
                .map((d) => ({
                    deviceId: d.deviceId,
                    label: d.label || `Camera ${d.deviceId.slice(0, 6)}`,
                }));
            setDevices(videoDevices);

            // Auto-select first device if nothing is selected yet
            setSelectedDeviceId((prev) => {
                if (!prev && videoDevices.length > 0) return videoDevices[0].deviceId;
                // If current selection no longer exists, reset
                if (prev && !videoDevices.find((d) => d.deviceId === prev)) {
                    return videoDevices.length > 0 ? videoDevices[0].deviceId : "";
                }
                return prev;
            });
        } catch (err) {
            console.error("Could not enumerate devices:", err);
        }
    }, []);

    // Listen for device changes (plug/unplug)
    useEffect(() => {
        navigator.mediaDevices.addEventListener("devicechange", refreshDevices);
        // Do an initial enumeration (labels may be empty until permission is granted)
        refreshDevices();
        return () => {
            navigator.mediaDevices.removeEventListener("devicechange", refreshDevices);
        };
    }, [refreshDevices]);

    const startCamera = useCallback(async (deviceId) => {
        try {
            setError(null);

            const targetDeviceId = deviceId || selectedDeviceId;

            // Build constraints — use exact deviceId when available
            const videoConstraints = {
                width: { ideal: 640 },
                height: { ideal: 480 },
            };

            if (targetDeviceId) {
                videoConstraints.deviceId = { exact: targetDeviceId };
            } else {
                videoConstraints.facingMode = "environment";
            }

            const stream = await navigator.mediaDevices.getUserMedia({
                video: videoConstraints,
                audio: false,
            });

            if (videoRef.current) {
                // Stop any existing tracks first
                if (videoRef.current.srcObject) {
                    videoRef.current.srcObject.getTracks().forEach((t) => t.stop());
                }
                videoRef.current.srcObject = stream;
                await videoRef.current.play();
                setIsStreaming(true);
            }

            // After permission is granted, re-enumerate to get full labels
            await refreshDevices();
        } catch (err) {
            console.error("Camera error:", err);
            setError("Could not access camera. Please allow camera permissions.");
            setIsStreaming(false);
        }
    }, [selectedDeviceId, refreshDevices]);

    const stopCamera = useCallback(() => {
        if (videoRef.current && videoRef.current.srcObject) {
            const tracks = videoRef.current.srcObject.getTracks();
            tracks.forEach((track) => track.stop());
            videoRef.current.srcObject = null;
            setIsStreaming(false);
        }
    }, []);

    /**
     * Capture the current video frame as a base64 JPEG string.
     */
    const captureFrame = useCallback(() => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || video.readyState < 2) return null;

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        const ctx = canvas.getContext("2d");
        ctx.drawImage(video, 0, 0);

        return canvas.toDataURL("image/jpeg", 0.8);
    }, []);

    // Cleanup on unmount
    useEffect(() => {
        return () => stopCamera();
    }, [stopCamera]);

    return {
        videoRef,
        isStreaming,
        error,
        devices,
        selectedDeviceId,
        setSelectedDeviceId,
        startCamera,
        stopCamera,
        captureFrame,
    };
}
