const WS_URL = "ws://localhost:8000/ws/detect";
const API_URL = "http://localhost:8000";

/**
 * Create and manage a WebSocket connection for real-time detection.
 */
export function createDetectionSocket({ onResult, onError, onOpen, onClose }) {
    let ws = null;
    let isConnected = false;

    function connect() {
        ws = new WebSocket(WS_URL);

        ws.onopen = () => {
            isConnected = true;
            console.log("🔌 WebSocket connected");
            onOpen?.();
        };

        ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                if (data.error) {
                    onError?.(data.error);
                } else {
                    onResult?.(data);
                }
            } catch (err) {
                onError?.("Failed to parse server response");
            }
        };

        ws.onerror = (event) => {
            console.error("WebSocket error:", event);
            onError?.("WebSocket connection error");
        };

        ws.onclose = () => {
            isConnected = false;
            console.log("🔌 WebSocket disconnected");
            onClose?.();
        };
    }

    function sendFrame(base64Frame, confThreshold = 0.5) {
        if (ws && isConnected) {
            ws.send(JSON.stringify({ frame: base64Frame, conf_threshold: confThreshold }));
        }
    }

    function disconnect() {
        if (ws) {
            ws.close();
            ws = null;
            isConnected = false;
        }
    }

    function getIsConnected() {
        return isConnected;
    }

    return { connect, sendFrame, disconnect, getIsConnected };
}

/**
 * Upload a single image for detection via REST API.
 */
export async function detectImage(file, confThreshold = 0.5) {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch(`${API_URL}/detect?conf_threshold=${confThreshold}`, {
        method: "POST",
        body: formData,
    });

    if (!response.ok) {
        throw new Error(`Detection failed: ${response.statusText}`);
    }

    return response.json();
}

/**
 * Check backend health.
 */
export async function checkHealth() {
    const response = await fetch(`${API_URL}/health`);
    return response.json();
}
