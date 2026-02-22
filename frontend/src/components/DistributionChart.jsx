import "./DistributionChart.css";

const CLASS_CONFIG = [
    { key: "Unripe", emoji: "🟢", cssVar: "var(--unripe)" },
    { key: "Ripe", emoji: "🟡", cssVar: "var(--ripe)" },
    { key: "Overripe", emoji: "🟤", cssVar: "var(--overripe)" },
];

// SVG donut chart parameters
const SIZE = 120;
const STROKE = 14;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function DistributionChart({ counts }) {
    const total = CLASS_CONFIG.reduce((s, c) => s + (counts[c.key] ?? 0), 0);

    // Build segments
    let offset = 0;
    const segments = CLASS_CONFIG.map((cls) => {
        const count = counts[cls.key] ?? 0;
        const pct = total > 0 ? count / total : 0;
        const dashArray = `${pct * CIRCUMFERENCE} ${CIRCUMFERENCE}`;
        const seg = { ...cls, count, pct, dashArray, dashOffset: -offset };
        offset += pct * CIRCUMFERENCE;
        return seg;
    });

    return (
        <div className="dist-chart">
            <h3 className="dist-title">Distribution</h3>
            <div className="dist-content">
                {/* SVG Donut */}
                <div className="dist-donut-wrap">
                    <svg
                        width={SIZE}
                        height={SIZE}
                        viewBox={`0 0 ${SIZE} ${SIZE}`}
                        className="dist-donut"
                    >
                        {/* Background ring */}
                        <circle
                            cx={SIZE / 2}
                            cy={SIZE / 2}
                            r={RADIUS}
                            fill="none"
                            stroke="var(--surface-elevated)"
                            strokeWidth={STROKE}
                        />
                        {/* Segments */}
                        {segments.map((seg) =>
                            seg.pct > 0 ? (
                                <circle
                                    key={seg.key}
                                    cx={SIZE / 2}
                                    cy={SIZE / 2}
                                    r={RADIUS}
                                    fill="none"
                                    stroke={seg.cssVar}
                                    strokeWidth={STROKE}
                                    strokeDasharray={seg.dashArray}
                                    strokeDashoffset={seg.dashOffset}
                                    strokeLinecap="round"
                                    className="dist-segment"
                                />
                            ) : null
                        )}
                    </svg>
                    <div className="dist-center-label">
                        <span className="dist-center-count">{total}</span>
                        <span className="dist-center-text">total</span>
                    </div>
                </div>

                {/* Legend */}
                <div className="dist-legend">
                    {segments.map((seg) => (
                        <div key={seg.key} className="dist-legend-item">
                            <span className="dist-legend-dot" style={{ background: seg.cssVar }} />
                            <span className="dist-legend-label">{seg.emoji} {seg.key}</span>
                            <span className="dist-legend-value">
                                {seg.count}
                                <span className="dist-legend-pct">
                                    {total > 0 ? ` (${(seg.pct * 100).toFixed(0)}%)` : ""}
                                </span>
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
