import { useState } from "react";
import DistributionChart from "./DistributionChart";
import "./StatsPanel.css";

const CLASS_EMOJI = { Unripe: "🟢", Ripe: "🟡", Overripe: "🟤" };
const CLASS_LABELS = ["Unripe", "Ripe", "Overripe"];

export default function StatsPanel({ detections, summary, inferenceTime, isDetecting }) {
    const [showList, setShowList] = useState(false);
    const counts = summary?.class_counts ?? { Unripe: 0, Ripe: 0, Overripe: 0 };

    return (
        <div className="stats-panel">
            <h2 className="stats-title">Detection Results</h2>

            {/* ---- Per-class count cards ---- */}
            <div className="stats-grid">
                {CLASS_LABELS.map((cls) => (
                    <div key={cls} className={`stat-card stat-${cls.toLowerCase()}`}>
                        <div className="stat-value">{counts[cls] ?? 0}</div>
                        <div className="stat-label">{cls}</div>
                        <div className="stat-icon">{CLASS_EMOJI[cls]}</div>
                    </div>
                ))}
            </div>

            {/* ---- Distribution Chart ---- */}
            <DistributionChart counts={counts} />

            {/* ---- Bunch Summary Card ---- */}
            <div className={`bunch-summary summary-${summary?.dominant_class?.toLowerCase() ?? ""}`}>
                <h3 className="bunch-title">🍌 Bunch Summary</h3>

                <div className="bunch-dominant">
                    <span className="bunch-dominant-label">Dominant Ripeness</span>
                    <span className={`bunch-dominant-value dominant-${summary?.dominant_class?.toLowerCase() ?? ""}`}>
                        {summary?.dominant_class
                            ? `${CLASS_EMOJI[summary.dominant_class]} ${summary.dominant_class}`
                            : "—"}
                    </span>
                </div>

                <div className="bunch-avg">
                    <span className="bunch-avg-label">Avg Confidence (all)</span>
                    <span className="bunch-avg-value">
                        {summary && summary.total_detected > 0
                            ? `${(summary.avg_confidence * 100).toFixed(1)}%`
                            : "—"}
                    </span>
                </div>

                <div className="bunch-breakdown">
                    <h4 className="breakdown-title">Per-Class Average Confidence</h4>
                    {CLASS_LABELS.map((cls) => {
                        const avg = summary?.class_avg_confidence?.[cls] ?? 0;
                        const count = counts[cls] ?? 0;
                        return (
                            <div key={cls} className="breakdown-row">
                                <span className="breakdown-label">
                                    {CLASS_EMOJI[cls]} {cls}
                                    <span className="breakdown-count">({count})</span>
                                </span>
                                <div className="breakdown-bar-track">
                                    <div
                                        className={`breakdown-bar bar-${cls.toLowerCase()}`}
                                        style={{ width: `${avg * 100}%` }}
                                    />
                                </div>
                                <span className="breakdown-value">
                                    {count > 0 ? `${(avg * 100).toFixed(1)}%` : "—"}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* ---- Meta Info ---- */}
            <div className="stats-meta">
                <div className="meta-item">
                    <span className="meta-label">Total Detected</span>
                    <span className="meta-value">{detections.length}</span>
                </div>
                <div className="meta-item">
                    <span className="meta-label">Avg Confidence</span>
                    <span className="meta-value">
                        {summary && summary.total_detected > 0
                            ? `${(summary.avg_confidence * 100).toFixed(1)}%`
                            : "—"}
                    </span>
                </div>
                <div className="meta-item">
                    <span className="meta-label">Inference Time</span>
                    <span className="meta-value">{inferenceTime ? `${inferenceTime}ms` : "—"}</span>
                </div>
                <div className="meta-item">
                    <span className="meta-label">Status</span>
                    <span className={`meta-value status-badge ${isDetecting ? "active" : "idle"}`}>
                        {isDetecting ? "● Live" : "○ Idle"}
                    </span>
                </div>
            </div>

            {/* ---- Individual Detections List (collapsible, always visible) ---- */}
            <div className="detections-list">
                <button
                    className="list-toggle"
                    onClick={() => setShowList((v) => !v)}
                >
                    <h3 className="list-title">
                        Individual Detections
                        <span className="list-count">({detections.length})</span>
                    </h3>
                    <span className={`list-chevron ${showList ? "open" : ""}`}>▾</span>
                </button>
                <div className={`detections-scroll ${showList ? "expanded" : ""}`}>
                    {detections.length > 0 ? (
                        detections.map((d, i) => (
                            <div key={i} className={`detection-item ${d.class_name.toLowerCase()}`}>
                                <span className="detection-class">{d.class_name}</span>
                                <span className="detection-conf">{(d.confidence * 100).toFixed(1)}%</span>
                            </div>
                        ))
                    ) : (
                        <div className="detections-empty">No detections yet</div>
                    )}
                </div>
            </div>
        </div>
    );
}
