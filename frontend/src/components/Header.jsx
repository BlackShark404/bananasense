import "./Header.css";

export default function Header({ isConnected, isDetecting }) {
    return (
        <header className="header">
            <div className="header-brand">
                <span className="header-icon">🍌</span>
                <h1 className="header-title">BananaSense</h1>
                <span className="header-badge">P4</span>
            </div>
            <div className="header-status">
                <span className={`status-dot ${isConnected ? "connected" : "disconnected"}`} />
                <span className="status-text">
                    {isDetecting ? "Detecting" : isConnected ? "Connected" : "Offline"}
                </span>
            </div>
        </header>
    );
}
