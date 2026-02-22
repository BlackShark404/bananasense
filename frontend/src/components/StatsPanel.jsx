import "./StatsPanel.css";

export default function StatsPanel({ detections, inferenceTime, isDetecting }) {
    const counts = { Unripe: 0, Ripe: 0, Overripe: 0 };
    let avgConfidence = 0;

    if (detections.length > 0) {
        detections.forEach((d) => {
            if (counts[d.class_name] !== undefined) counts[d.class_name]++;
            avgConfidence += d.confidence;
        });
        avgConfidence = ((avgConfidence / detections.length) * 100).toFixed(1);
    }

    return (
        <div className="stats-panel">
            <h2 className="stats-title">Detection Results</h2>

            <div className="stats-grid">
                <div className="stat-card stat-unripe">
                    <div className="stat-value">{counts.Unripe}</div>
                    <div className="stat-label">Unripe</div>
                    <div className="stat-icon">🟢</div>
                </div>
                <div className="stat-card stat-ripe">
                    <div className="stat-value">{counts.Ripe}</div>
                    <div className="stat-label">Ripe</div>
                    <div className="stat-icon">🟡</div>
                </div>
                <div className="stat-card stat-overripe">
                    <div className="stat-value">{counts.Overripe}</div>
                    <div className="stat-label">Overripe</div>
                    <div className="stat-icon">🟤</div>
                </div>
            </div>

            <div className="stats-meta">
                <div className="meta-item">
                    <span className="meta-label">Total Detected</span>
                    <span className="meta-value">{detections.length}</span>
                </div>
                <div className="meta-item">
                    <span className="meta-label">Avg Confidence</span>
                    <span className="meta-value">{detections.length > 0 ? `${avgConfidence}%` : "—"}</span>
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

            {detections.length > 0 && (
                <div className="detections-list">
                    <h3 className="list-title">Detections</h3>
                    {detections.map((d, i) => (
                        <div key={i} className={`detection-item ${d.class_name.toLowerCase()}`}>
                            <span className="detection-class">{d.class_name}</span>
                            <span className="detection-conf">{(d.confidence * 100).toFixed(1)}%</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
