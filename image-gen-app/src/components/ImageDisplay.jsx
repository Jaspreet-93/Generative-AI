import React, { useState } from 'react';

const DEFAULT_FILTERS = { brightness: 100, contrast: 100, saturation: 100 };

const EXPORT_FORMATS = [
    { id: 'png', label: 'PNG', mime: 'image/png', quality: undefined },
    { id: 'jpg', label: 'JPG', mime: 'image/jpeg', quality: 0.92 },
    { id: 'webp', label: 'WEBP', mime: 'image/webp', quality: 0.92 },
];

const hasActiveFilters = (filters) =>
    filters.brightness !== DEFAULT_FILTERS.brightness ||
    filters.contrast !== DEFAULT_FILTERS.contrast ||
    filters.saturation !== DEFAULT_FILTERS.saturation;

const dataUrlToBlob = async (dataUrl) => {
    const response = await fetch(dataUrl);
    return response.blob();
};

const renderCanvasBlob = (imageUrl, filterString, mimeType, quality) =>
    new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
            try {
                const canvas = document.createElement('canvas');
                canvas.width = img.naturalWidth || img.width;
                canvas.height = img.naturalHeight || img.height;
                const ctx = canvas.getContext('2d');
                if (mimeType === 'image/jpeg') {
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(0, 0, canvas.width, canvas.height);
                }
                if (filterString) {
                    ctx.filter = filterString;
                }
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                canvas.toBlob(
                    (blob) => (blob ? resolve(blob) : reject(new Error('Canvas export failed'))),
                    mimeType,
                    quality
                );
            } catch (err) {
                reject(err);
            }
        };
        img.onerror = () => reject(new Error('Image load failed for export'));
        img.src = imageUrl;
    });

const ImageDisplay = ({
    imageUrl,
    isLoading,
    error,
    filters = DEFAULT_FILTERS,
    filterStyle = {},
    onRetry,
    activeSeed = null,
    onLockSeed,
    onSaveToGallery,
    isSaved = false,
}) => {
    const [loadState, setLoadState] = useState({ url: null, status: 'idle' });
    const [exportFormat, setExportFormat] = useState('png');
    const [actionNotice, setActionNotice] = useState(null);

    const imgStatus = !imageUrl
        ? 'idle'
        : loadState.url === imageUrl
            ? loadState.status
            : 'loading';

    const showNotice = (text) => {
        setActionNotice(text);
        setTimeout(() => {
            setActionNotice((prev) => (prev === text ? null : prev));
        }, 2000);
    };

    const getFormattedBlob = async (formatConfig, applyFilters) => {
        const filterStr = applyFilters && hasActiveFilters(filters) ? filterStyle.filter : null;
        if (filterStr || formatConfig.id !== 'png') {
            try {
                return await renderCanvasBlob(
                    imageUrl,
                    filterStr,
                    formatConfig.mime,
                    formatConfig.quality
                );
            } catch {
                // Fallback to raw image download if CORS blocks canvas readback
            }
        }
        if (imageUrl.startsWith('data:')) {
            return dataUrlToBlob(imageUrl);
        }
        const response = await fetch(imageUrl);
        return response.blob();
    };

    const handleDownload = async () => {
        if (!imageUrl) return;
        const formatConfig = EXPORT_FORMATS.find((f) => f.id === exportFormat) || EXPORT_FORMATS[0];
        const filename = `dreamcanvas-${activeSeed ?? Date.now()}.${formatConfig.id}`;
        try {
            const blob = await getFormattedBlob(formatConfig, true);
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            showNotice(`Downloaded ${formatConfig.label}`);
        } catch (err) {
            console.error('Download failed:', err);
            window.open(imageUrl, '_blank', 'noopener,noreferrer');
        }
    };

    const handleCopyImage = async () => {
        if (!imageUrl) return;
        try {
            if (navigator.clipboard && window.ClipboardItem) {
                const pngBlob = await renderCanvasBlob(
                    imageUrl,
                    hasActiveFilters(filters) ? filterStyle.filter : null,
                    'image/png'
                );
                await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': pngBlob })]);
                showNotice('Image copied');
                return;
            }
        } catch {
            // Fall through to URL copy
        }
        try {
            await navigator.clipboard.writeText(imageUrl);
            showNotice('Link copied');
        } catch {
            showNotice('Copy failed');
        }
    };

    const handleOpenFull = async () => {
        if (!imageUrl) return;
        if (imageUrl.startsWith('data:')) {
            try {
                const blob = await dataUrlToBlob(imageUrl);
                const blobUrl = window.URL.createObjectURL(blob);
                window.open(blobUrl, '_blank', 'noopener,noreferrer');
                setTimeout(() => window.URL.revokeObjectURL(blobUrl), 60000);
                return;
            } catch (err) {
                console.error('Failed to open data URL:', err);
            }
        }
        window.open(imageUrl, '_blank', 'noopener,noreferrer');
    };

    const showSpinner = isLoading || (Boolean(imageUrl) && imgStatus === 'loading');
    const showError = Boolean(error) || (Boolean(imageUrl) && imgStatus === 'error');
    const errorMessage =
        error || 'Failed to load generated image from the provider. Please try again.';

    return (
        <div className="glass-panel">
            <div className="image-display-container">
                {showSpinner && (
                    <div className="loading-overlay">
                        <div className="loader"></div>
                        <p className="loading-text">
                            {isLoading ? 'Generating artwork...' : 'Rendering image...'}
                        </p>
                    </div>
                )}

                {showError && !isLoading ? (
                    <div className="placeholder-text error-state">
                        <p>{errorMessage}</p>
                        {onRetry && (
                            <button className="action-btn retry-btn" onClick={onRetry}>
                                Retry
                            </button>
                        )}
                    </div>
                ) : imageUrl ? (
                    <img
                        src={imageUrl}
                        alt="Generated artwork"
                        className={`generated-image ${imgStatus === 'loaded' ? 'visible' : 'hidden'}`}
                        style={filterStyle}
                        onLoad={() => setLoadState({ url: imageUrl, status: 'loaded' })}
                        onError={() => setLoadState({ url: imageUrl, status: 'error' })}
                    />
                ) : !isLoading ? (
                    <div className="placeholder-text">
                        Your imagination awaits.<br />Enter a prompt to begin.
                    </div>
                ) : null}
            </div>

            {imageUrl && !isLoading && imgStatus === 'loaded' && (
                <>
                    <div className="image-meta-row">
                        {activeSeed !== null && (
                            <button
                                type="button"
                                className="seed-badge"
                                onClick={() => onLockSeed && onLockSeed(activeSeed)}
                                title="Click to reuse this seed for reproducible results"
                            >
                                Seed: {activeSeed} 🔒
                            </button>
                        )}
                        {actionNotice && <span className="action-notice">{actionNotice}</span>}
                    </div>

                    <div className="image-actions">
                        <div className="download-group">
                            <button className="action-btn primary" onClick={handleDownload}>
                                <span>
                                    {hasActiveFilters(filters)
                                        ? `Download ${exportFormat.toUpperCase()} (Filtered)`
                                        : `Download ${exportFormat.toUpperCase()}`}
                                </span>
                            </button>
                            <select
                                className="format-select"
                                value={exportFormat}
                                onChange={(e) => setExportFormat(e.target.value)}
                                aria-label="Export format"
                                title="Export format"
                            >
                                {EXPORT_FORMATS.map((fmt) => (
                                    <option key={fmt.id} value={fmt.id}>
                                        {fmt.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="secondary-actions">
                            {onSaveToGallery && (
                                <button
                                    className={`action-btn ${isSaved ? 'saved' : ''}`}
                                    onClick={onSaveToGallery}
                                    disabled={isSaved}
                                    title={isSaved ? 'Already in gallery' : 'Save image to gallery'}
                                >
                                    <span>{isSaved ? 'Saved' : 'Save'}</span>
                                </button>
                            )}
                            <button className="action-btn" onClick={handleCopyImage} title="Copy image or link">
                                <span>Copy</span>
                            </button>
                            <button className="action-btn" onClick={handleOpenFull} title="Open full size">
                                <span>Open</span>
                            </button>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default ImageDisplay;
