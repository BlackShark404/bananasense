import { useRef, useState, useCallback, useEffect } from "react";

/**
 * Custom hook that manages the webcam feed via getUserMedia.
 * Returns a ref for the <video> element, the stream state, and controls.
 */
export function useCamera() {
    const videoRef = useRef(null);
    const canvasRef = useRef(document.createElement("canvas"));
    const [isStreaming, setIsStreaming] = useState(false);
    const [error, setError] = useState(null);

    const startCamera = useCallback(async () => {
        try {
            setError(null);
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    width: { ideal: 640 },
                    height: { ideal: 480 },
                    facingMode: "environment",
                },
                audio: false,
            });

            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                await videoRef.current.play();
                setIsStreaming(true);
            }
        } catch (err) {
            console.error("Camera error:", err);
            setError("Could not access camera. Please allow camera permissions.");
            setIsStreaming(false);
        }
    }, []);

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
        // Check video element readiness directly (avoids stale closure with isStreaming)
        if (!video || video.readyState < 2) return null;

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        const ctx = canvas.getContext("2d");
        ctx.drawImage(video, 0, 0);

        // Return base64 with the data URI prefix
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
        startCamera,
        stopCamera,
        captureFrame,
    };
}
