import { useState, useEffect, useCallback } from "react";
import "./IoTSensorPanel.css";

const API_BASE = "http://localhost:8000";
const POLL_INTERVAL_MS = 5000;

const STATUS_CONFIG = {
    optimal: { emoji: "✅", label: "Optimal", className: "status-optimal" },
    warning: { emoji: "⚠️", label: "Warning", className: "status-warning" },
    critical: { emoji: "🔴", label: "Critical", className: "status-critical" },
};

export default function IoTSensorPanel({ dominantClass }) {
    const [sensorData, setSensorData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchSensorData = useCallback(async () => {
        try {
            const params = new URLSearchParams();
            if (dominantClass) params.set("dominant_class", dominantClass);
            const url = `${API_BASE}/iot/sensors${params.toString() ? "?" + params : ""}`;

            const res = await fetch(url);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            setSensorData(data);
            setError(null);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [dominantClass]);

    // Poll sensor data
    useEffect(() => {
        fetchSensorData();
        const id = setInterval(fetchSensorData, POLL_INTERVAL_MS);
        return () => clearInterval(id);
    }, [fetchSensorData]);

    if (loading && !sensorData) {
        return (
            <div className="iot-panel">
                <h2 className="iot-title">🌡️ IoT Environment Sensors</h2>
                <div className="iot-loading">Connecting to sensors…</div>
            </div>
        );
    }

    if (error && !sensorData) {
        return (
            <div className="iot-panel">
                <h2 className="iot-title">🌡️ IoT Environment Sensors</h2>
                <div className="iot-error">⚠️ Sensor offline: {error}</div>
            </div>
        );
    }

    const { temperature, humidity, recommendation, status, ideal_temp, ideal_humidity } = sensorData;
    const statusCfg = STATUS_CONFIG[status] || STATUS_CONFIG.optimal;

    // Gauge percentages (temp: 0–50°C range, humidity: 0–100%)
    const tempPct = Math.min(100, Math.max(0, (temperature / 50) * 100));
    const humidityPct = Math.min(100, Math.max(0, humidity));

    return (
        <div className="iot-panel">
            <h2 className="iot-title">🌡️ IoT Environment Sensors</h2>

            {/* ---- Sensor Gauges ---- */}
            <div className="iot-gauges">
                {/* Temperature Gauge */}
                <div className="iot-gauge-card">
                    <div className="gauge-header">
                        <span className="gauge-icon">🌡️</span>
                        <span className="gauge-label">Temperature</span>
                    </div>
                    <div className="gauge-value-row">
                        <span className="gauge-value">{temperature}</span>
                        <span className="gauge-unit">°C</span>
                    </div>
                    <div className="gauge-bar-track">
                        <div
                            className={`gauge-bar gauge-bar-temp ${temperature > 30 ? "hot" : temperature < 14 ? "cold" : "normal"}`}
                            style={{ width: `${tempPct}%` }}
                        />
                    </div>
                    <div className="gauge-ideal">Ideal: {ideal_temp}</div>
                </div>

                {/* Humidity Gauge */}
                <div className="iot-gauge-card">
                    <div className="gauge-header">
                        <span className="gauge-icon">💧</span>
                        <span className="gauge-label">Humidity</span>
                    </div>
                    <div className="gauge-value-row">
                        <span className="gauge-value">{humidity}</span>
                        <span className="gauge-unit">%</span>
                    </div>
                    <div className="gauge-bar-track">
                        <div
                            className={`gauge-bar gauge-bar-humidity ${humidity > 90 ? "high" : humidity < 40 ? "low" : "normal"}`}
                            style={{ width: `${humidityPct}%` }}
                        />
                    </div>
                    <div className="gauge-ideal">Ideal: {ideal_humidity}</div>
                </div>
            </div>

            {/* ---- Recommendation ---- */}
            <div className={`iot-recommendation rec-${status}`}>
                <div className="rec-header">
                    <span className={`rec-badge ${statusCfg.className}`}>
                        {statusCfg.emoji} {statusCfg.label}
                    </span>
                    {dominantClass && (
                        <span className="rec-context">
                            for <strong>{dominantClass}</strong> bananas
                        </span>
                    )}
                </div>
                <p className="rec-text">{recommendation}</p>
            </div>

            {/* ---- Live indicator ---- */}
            <div className="iot-live-indicator">
                <span className="live-dot" />
                <span className="live-text">Live · Updates every 5s</span>
            </div>
        </div>
    );
}
