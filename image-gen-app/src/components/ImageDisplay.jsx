import React, { useState } from 'react';

const DEFAULT_FILTERS = { brightness: 100, contrast: 100, saturation: 100 };

const hasActiveFilters = (filters) =>
    filters.brightness !== DEFAULT_FILTERS.brightness ||
    filters.contrast !== DEFAULT_FILTERS.contrast ||
    filters.saturation !== DEFAULT_FILTERS.saturation;

const dataUrlToBlob = async (dataUrl) => {
    const response = await fetch(dataUrl);
    return response.blob();
};

const renderFilteredBlob = (imageUrl, filterString) =>
    new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
            try {
                const canvas = document.createElement('canvas');
                canvas.width = img.naturalWidth || img.width;
                canvas.height = img.naturalHeight || img.height;
                const ctx = canvas.getContext('2d');
                ctx.filter = filterString;
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                canvas.toBlob(
                    (blob) => (blob ? resolve(blob) : reject(new Error('Canvas export failed'))),
                    'image/png'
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
}) => {
    const [loadState, setLoadState] = useState({ url: null, status: 'idle' });
    const imgStatus = !imageUrl
        ? 'idle'
        : loadState.url === imageUrl
            ? loadState.status
            : 'loading';

    const handleDownload = async () => {
        if (!imageUrl) return;
        const filename = `dreamcanvas-${Date.now()}.png`;
        const triggerDownload = (blob) => {
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
        };

        try {
            let blob;
            if (hasActiveFilters(filters) && filterStyle.filter) {
                try {
                    blob = await renderFilteredBlob(imageUrl, filterStyle.filter);
                } catch {
                    // Fallback to unfiltered download if CORS blocks canvas readback
                    const response = await fetch(imageUrl);
                    blob = await response.blob();
                }
            } else if (imageUrl.startsWith('data:')) {
                blob = await dataUrlToBlob(imageUrl);
            } else {
                const response = await fetch(imageUrl);
                blob = await response.blob();
            }
            triggerDownload(blob);
        } catch (err) {
            console.error('Download failed:', err);
            window.open(imageUrl, '_blank', 'noopener,noreferrer');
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
                <div className="image-actions">
                    <button className="action-btn primary" onClick={handleDownload}>
                        <span>{hasActiveFilters(filters) ? 'Download (Filtered)' : 'Download'}</span>
                    </button>
                    <button className="action-btn" onClick={handleOpenFull}>
                        <span>Open Full</span>
                    </button>
                </div>
            )}
        </div>
    );
};

export default ImageDisplay;
