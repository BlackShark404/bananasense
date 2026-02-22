import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { detectImage } from "../services/websocket";
import "./ImageUpload.css";

export default function ImageUpload({ onResult, confThreshold = 0.5 }) {
    const fileInputRef = useRef(null);
    const [preview, setPreview] = useState(null);
    const [annotatedFrame, setAnnotatedFrame] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [lightboxOpen, setLightboxOpen] = useState(false);

    const handleFileSelect = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setError(null);
        setAnnotatedFrame(null);

        // Show preview
        const reader = new FileReader();
        reader.onload = (ev) => setPreview(ev.target.result);
        reader.readAsDataURL(file);

        // Upload for detection
        uploadAndDetect(file);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const file = e.dataTransfer.files[0];
        if (file && (file.type === "image/jpeg" || file.type === "image/png")) {
            setError(null);
            setAnnotatedFrame(null);

            const reader = new FileReader();
            reader.onload = (ev) => setPreview(ev.target.result);
            reader.readAsDataURL(file);

            uploadAndDetect(file);
        } else {
            setError("Only JPEG and PNG images are supported.");
        }
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        e.stopPropagation();
    };

    const uploadAndDetect = async (file) => {
        setIsLoading(true);
        try {
            const result = await detectImage(file, confThreshold);
            setAnnotatedFrame(result.annotated_frame);
            onResult?.(result);
        } catch (err) {
            setError(err.message || "Detection failed");
        } finally {
            setIsLoading(false);
        }
    };

    const handleClear = () => {
        setPreview(null);
        setAnnotatedFrame(null);
        setError(null);
        setLightboxOpen(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
        onResult?.({ detections: [], annotated_frame: null, count: 0 });
    };

    // Open lightbox when clicking a loaded image (not the empty drop zone)
    const handleImageClick = (e) => {
        e.stopPropagation(); // prevent file picker from opening
        setLightboxOpen(true);
    };

    // Lock body scroll when lightbox is open
    useEffect(() => {
        document.body.style.overflow = lightboxOpen ? "hidden" : "";
        return () => { document.body.style.overflow = ""; };
    }, [lightboxOpen]);

    const lightboxSrc = annotatedFrame
        ? `data:image/jpeg;base64,${annotatedFrame}`
        : preview;

    return (
        <div className="image-upload">
            <h3 className="upload-title">📷 Upload Image</h3>

            {/* Drop zone */}
            <div
                className={`drop-zone ${preview ? "has-preview" : ""}`}
                onClick={() => fileInputRef.current?.click()}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
            >
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png"
                    onChange={handleFileSelect}
                    className="file-input"
                    id="image-upload-input"
                />

                {isLoading ? (
                    <div className="upload-loading">
                        <div className="spinner" />
                        <p>Analyzing...</p>
                    </div>
                ) : annotatedFrame ? (
                    <img
                        className="result-image"
                        src={`data:image/jpeg;base64,${annotatedFrame}`}
                        alt="Detection result"
                        onClick={handleImageClick}
                    />
                ) : preview ? (
                    <img
                        className="preview-image"
                        src={preview}
                        alt="Preview"
                        onClick={handleImageClick}
                    />
                ) : (
                    <div className="drop-placeholder">
                        <span className="drop-icon">📁</span>
                        <p>Drop an image here or click to upload</p>
                        <p className="drop-hint">JPEG or PNG</p>
                    </div>
                )}

                {/* Hover action buttons */}
                {(annotatedFrame || preview) && !isLoading && (
                    <>
                        <button
                            className="drop-zone-close"
                            onClick={(e) => { e.stopPropagation(); handleClear(); }}
                            title="Remove image"
                        >
                            ✕
                        </button>
                        <button
                            className="drop-zone-replace"
                            onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                            title="Upload new image"
                        >
                            📷
                        </button>
                        <div className="expand-hint" onClick={handleImageClick}>
                            <span>🔍</span>
                        </div>
                    </>
                )}
            </div>

            {error && <p className="upload-error">⚠️ {error}</p>}

            {preview && (
                <button className="btn btn-clear" onClick={handleClear} id="clear-upload">
                    Clear
                </button>
            )}

            {/* Lightbox overlay — portaled to body to escape stacking contexts */}
            {lightboxOpen && lightboxSrc && createPortal(
                <div className="lightbox-overlay" onClick={() => setLightboxOpen(false)}>
                    <button className="lightbox-close" onClick={() => setLightboxOpen(false)}>
                        ✕
                    </button>
                    <img
                        className="lightbox-image"
                        src={lightboxSrc}
                        alt="Full size view"
                        onClick={(e) => e.stopPropagation()}
                    />
                </div>,
                document.body
            )}
        </div>
    );
}
