import React, { useState, useEffect } from 'react';
import { FONT_OPTIONS, DEFAULT_OVERLAY } from '../utils/mockupConstants';

const DEFAULT_FILTERS = { brightness: 100, contrast: 100, saturation: 100, warmth: 0, vignette: 0 };

const EXPORT_FORMATS = [
    { id: 'png', label: 'PNG', mime: 'image/png', quality: undefined },
    { id: 'jpg', label: 'JPG', mime: 'image/jpeg', quality: 0.92 },
    { id: 'webp', label: 'WEBP', mime: 'image/webp', quality: 0.92 },
];

const hasActiveFilters = (filters) =>
    filters.brightness !== DEFAULT_FILTERS.brightness ||
    filters.contrast !== DEFAULT_FILTERS.contrast ||
    filters.saturation !== DEFAULT_FILTERS.saturation ||
    (filters.warmth || 0) !== 0 ||
    (filters.vignette || 0) !== 0;

const hasActiveOverlayText = (overlay) =>
    Boolean(overlay?.enabled && (overlay.headline?.trim() || overlay.subtitle?.trim()));

const getFontConfig = (fontId) => FONT_OPTIONS.find((f) => f.id === fontId) || FONT_OPTIONS[0];

const drawOverlayText = (ctx, width, height, overlay) => {
    if (!hasActiveOverlayText(overlay)) return;

    const fontCfg = getFontConfig(overlay.fontId);
    const scale = Math.max(0.5, width / 900);
    const headlineSize = Math.round((overlay.size || 46) * scale);
    const subSize = Math.round(headlineSize * 0.44);
    const padX = Math.round(width * 0.06);
    const gap = Math.round(subSize * 0.5);
    const headline = overlay.headline?.trim() || '';
    const subtitle = overlay.subtitle?.trim() || '';

    ctx.save();
    ctx.filter = 'none';
    ctx.textAlign = overlay.align || 'center';
    ctx.textBaseline = 'middle';

    const anchorX =
        overlay.align === 'left'
            ? padX
            : overlay.align === 'right'
                ? width - padX
                : width / 2;

    const totalHeight =
        (headline ? headlineSize * 1.15 : 0) +
        (subtitle ? subSize * 1.2 : 0) +
        (headline && subtitle ? gap : 0);

    let centerY = height / 2;
    if (overlay.position === 'top') {
        centerY = Math.max(totalHeight / 2 + padX, height * 0.14);
    } else if (overlay.position === 'bottom') {
        centerY = Math.min(height - totalHeight / 2 - padX, height * 0.86);
    }

    // Measure block width for pill backdrop
    let maxTextWidth = 0;
    if (headline) {
        ctx.font = `${fontCfg.weight} ${headlineSize}px ${fontCfg.css}`;
        maxTextWidth = Math.max(maxTextWidth, ctx.measureText(headline).width);
    }
    if (subtitle) {
        ctx.font = `600 ${subSize}px ${fontCfg.css}`;
        maxTextWidth = Math.max(maxTextWidth, ctx.measureText(subtitle).width);
    }

    if (overlay.backdrop === 'band') {
        const bandPad = Math.round(28 * scale);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
        ctx.fillRect(0, centerY - totalHeight / 2 - bandPad, width, totalHeight + bandPad * 2);
    } else if (overlay.backdrop === 'pill') {
        const pillPadX = Math.round(28 * scale);
        const pillPadY = Math.round(18 * scale);
        const pillW = Math.min(width - padX, maxTextWidth + pillPadX * 2);
        const pillH = totalHeight + pillPadY * 2;
        const pillX =
            overlay.align === 'left'
                ? anchorX - pillPadX
                : overlay.align === 'right'
                    ? anchorX - pillW + pillPadX
                    : anchorX - pillW / 2;
        const pillY = centerY - pillH / 2;
        const radius = Math.round(18 * scale);

        ctx.fillStyle = 'rgba(0, 0, 0, 0.56)';
        ctx.beginPath();
        ctx.roundRect(pillX, pillY, pillW, pillH, radius);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.lineWidth = Math.max(1, 1.5 * scale);
        ctx.stroke();
    }

    if (overlay.backdrop === 'shadow') {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
        ctx.shadowBlur = Math.round(18 * scale);
        ctx.shadowOffsetY = Math.round(4 * scale);
    }

    ctx.fillStyle = overlay.color || '#FFFFFF';
    let cursorY = centerY - totalHeight / 2;
    if (headline) {
        ctx.font = `${fontCfg.weight} ${headlineSize}px ${fontCfg.css}`;
        ctx.fillText(headline, anchorX, cursorY + (headlineSize * 1.15) / 2, width - padX * 2);
        cursorY += headlineSize * 1.15 + gap;
    }
    if (subtitle) {
        ctx.font = `600 ${subSize}px ${fontCfg.css}`;
        ctx.globalAlpha = 0.92;
        ctx.fillText(subtitle, anchorX, cursorY + (subSize * 1.2) / 2, width - padX * 2);
    }

    ctx.restore();
};

const dataUrlToBlob = async (dataUrl) => {
    const response = await fetch(dataUrl);
    return response.blob();
};

const drawVignette = (ctx, width, height, strength) => {
    if (!strength || strength <= 0) return;
    const outerRadius = Math.hypot(width, height) * 0.55;
    const innerRadius = Math.min(width, height) * 0.28;
    const grad = ctx.createRadialGradient(
        width / 2,
        height / 2,
        innerRadius,
        width / 2,
        height / 2,
        outerRadius
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(0,0,0,${Math.min(0.85, strength / 100)})`);
    ctx.save();
    ctx.filter = 'none';
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
};

const renderCanvasBlob = (imageUrl, filterString, vignetteStrength, overlay, mimeType, quality) =>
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
                drawVignette(ctx, canvas.width, canvas.height, vignetteStrength);
                drawOverlayText(ctx, canvas.width, canvas.height, overlay);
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

const rgbToHex = (r, g, b) =>
    `#${[r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`.toUpperCase();

const extractPalette = (imageUrl) =>
    new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
            try {
                const size = 48;
                const canvas = document.createElement('canvas');
                canvas.width = size;
                canvas.height = size;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, size, size);
                const { data } = ctx.getImageData(0, 0, size, size);
                const buckets = new Map();

                for (let i = 0; i < data.length; i += 4) {
                    if (data[i + 3] < 200) continue;
                    const qr = Math.round(data[i] / 32) * 32;
                    const qg = Math.round(data[i + 1] / 32) * 32;
                    const qb = Math.round(data[i + 2] / 32) * 32;
                    const key = `${qr},${qg},${qb}`;
                    const entry = buckets.get(key) || { count: 0, r: 0, g: 0, b: 0 };
                    entry.count += 1;
                    entry.r += data[i];
                    entry.g += data[i + 1];
                    entry.b += data[i + 2];
                    buckets.set(key, entry);
                }

                const sorted = [...buckets.values()].sort((a, b) => b.count - a.count);
                const chosen = [];
                for (const bucket of sorted) {
                    const avg = {
                        r: bucket.r / bucket.count,
                        g: bucket.g / bucket.count,
                        b: bucket.b / bucket.count,
                    };
                    const isDistinct = chosen.every(
                        (c) => Math.hypot(c.r - avg.r, c.g - avg.g, c.b - avg.b) > 48
                    );
                    if (isDistinct) {
                        chosen.push(avg);
                    }
                    if (chosen.length === 5) break;
                }
                resolve(chosen.map((c) => rgbToHex(c.r, c.g, c.b)));
            } catch {
                resolve([]);
            }
        };
        img.onerror = () => resolve([]);
        img.src = imageUrl;
    });

const ImageDisplay = ({
    imageUrl,
    imageLabel = null,
    isLoading,
    error,
    filters = DEFAULT_FILTERS,
    filterStyle = {},
    overlay = DEFAULT_OVERLAY,
    onRetry,
    activeSeed = null,
    onLockSeed,
    onSaveToGallery,
    isSaved = false,
    compareUrl = null,
    onPinCompare,
    onClearCompare,
}) => {
    const [loadState, setLoadState] = useState({ url: null, status: 'idle' });
    const [exportFormat, setExportFormat] = useState('png');
    const [actionNotice, setActionNotice] = useState(null);
    const [compareMode, setCompareMode] = useState(false);
    const [splitPos, setSplitPos] = useState(50);
    const [paletteState, setPaletteState] = useState({ url: null, colors: [] });

    const imgStatus = !imageUrl
        ? 'idle'
        : loadState.url === imageUrl
            ? loadState.status
            : 'loading';

    const palette = paletteState.url === imageUrl ? paletteState.colors : [];

    useEffect(() => {
        if (!imageUrl || imgStatus !== 'loaded') return;
        let active = true;
        extractPalette(imageUrl).then((colors) => {
            if (active) setPaletteState({ url: imageUrl, colors });
        });
        return () => {
            active = false;
        };
    }, [imageUrl, imgStatus]);

    const showNotice = (text) => {
        setActionNotice(text);
        setTimeout(() => {
            setActionNotice((prev) => (prev === text ? null : prev));
        }, 2000);
    };

    const getFormattedBlob = async (formatConfig, applyFilters) => {
        const shouldFilter = applyFilters && hasActiveFilters(filters);
        const hasText = hasActiveOverlayText(overlay);
        const filterStr = shouldFilter ? filterStyle.filter : null;
        const vig = shouldFilter ? filters.vignette || 0 : 0;
        if (shouldFilter || hasText || formatConfig.id !== 'png') {
            try {
                return await renderCanvasBlob(
                    imageUrl,
                    filterStr,
                    vig,
                    overlay,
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
                    hasActiveFilters(filters) ? filters.vignette || 0 : 0,
                    overlay,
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

    const handleCopyHex = async (hex) => {
        try {
            await navigator.clipboard.writeText(hex);
            showNotice(`Copied ${hex}`);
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

    const canCompare = Boolean(imageUrl) && imgStatus === 'loaded' && (hasActiveFilters(filters) || Boolean(compareUrl));
    const isSplitActive = compareMode && canCompare;
    const beforeImageUrl = compareUrl || imageUrl;
    const beforeLabel = compareUrl ? 'Ref A' : 'Original';
    const afterLabel = compareUrl ? 'Current' : 'Graded';

    const vignetteOpacity = Math.min(0.85, (filters.vignette || 0) / 100);
    const vignetteOverlayStyle =
        vignetteOpacity > 0
            ? {
                  background: `radial-gradient(circle, rgba(0,0,0,0) 45%, rgba(0,0,0,${vignetteOpacity}) 100%)`,
              }
            : null;

    const overlayFont = getFontConfig(overlay?.fontId);
    const showTextOverlay = hasActiveOverlayText(overlay) && imgStatus === 'loaded' && !isLoading;
    const mockupClass = overlay?.mockup && overlay.mockup !== 'none' ? `mockup-${overlay.mockup}` : '';

    return (
        <div className="glass-panel">
            <div className={`image-display-container ${mockupClass}`}>
                {imageLabel && imgStatus === 'loaded' && !isLoading && (
                    <span className="image-corner-label">{imageLabel}</span>
                )}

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
                    isSplitActive ? (
                        <div className="split-compare-stage">
                            {/* Graded / Current full background */}
                            <img
                                src={imageUrl}
                                alt={afterLabel}
                                className="generated-image visible"
                                style={filterStyle}
                            />
                            {vignetteOverlayStyle && (
                                <div className="vignette-overlay" style={vignetteOverlayStyle} />
                            )}

                            {/* Clipped Before / Ref A layer */}
                            <div
                                className="split-before-layer"
                                style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
                            >
                                <img
                                    src={beforeImageUrl}
                                    alt={beforeLabel}
                                    className="generated-image visible"
                                />
                            </div>

                            <div className="split-divider" style={{ left: `${splitPos}%` }}>
                                <span className="split-handle">⇔</span>
                            </div>

                            <span className="split-tag left">{beforeLabel}</span>
                            <span className="split-tag right">{afterLabel}</span>

                            <input
                                type="range"
                                min="0"
                                max="100"
                                value={splitPos}
                                onChange={(e) => setSplitPos(Number(e.target.value))}
                                className="split-range-input"
                                aria-label="Drag to compare before and after"
                            />
                        </div>
                    ) : (
                        <>
                            <img
                                src={imageUrl}
                                alt="Generated artwork"
                                className={`generated-image ${imgStatus === 'loaded' ? 'visible' : 'hidden'}`}
                                style={filterStyle}
                                onLoad={() => setLoadState({ url: imageUrl, status: 'loaded' })}
                                onError={() => setLoadState({ url: imageUrl, status: 'error' })}
                            />
                            {imgStatus === 'loaded' && vignetteOverlayStyle && (
                                <div className="vignette-overlay" style={vignetteOverlayStyle} />
                            )}
                        </>
                    )
                ) : !isLoading ? (
                    <div className="placeholder-text">
                        Your imagination awaits.<br />Use the Camera &amp; Accuracy Director for exact results.
                    </div>
                ) : null}

                {/* Rule of Thirds Composition Guide */}
                {overlay?.showGrid && imageUrl && imgStatus === 'loaded' && !isLoading && (
                    <div className="thirds-grid" aria-hidden="true">
                        <span className="grid-v one" />
                        <span className="grid-v two" />
                        <span className="grid-h one" />
                        <span className="grid-h two" />
                    </div>
                )}

                {/* Crisp Typography Overlay Preview */}
                {showTextOverlay && (
                    <div
                        className={`text-overlay-layer pos-${overlay.position} align-${overlay.align} backdrop-${overlay.backdrop}`}
                        style={{
                            fontFamily: overlayFont.css,
                            color: overlay.color || '#FFFFFF',
                        }}
                    >
                        <div className="text-overlay-content">
                            {overlay.headline?.trim() && (
                                <p
                                    className="overlay-headline"
                                    style={{
                                        fontWeight: overlayFont.weight,
                                        fontSize: `${Math.max(14, Math.round(overlay.size * 0.56))}px`,
                                    }}
                                >
                                    {overlay.headline}
                                </p>
                            )}
                            {overlay.subtitle?.trim() && (
                                <p
                                    className="overlay-subtitle"
                                    style={{
                                        fontSize: `${Math.max(11, Math.round(overlay.size * 0.28))}px`,
                                    }}
                                >
                                    {overlay.subtitle}
                                </p>
                            )}
                        </div>
                    </div>
                )}

                {/* Social Mockup Frame Header/Footer Chrome */}
                {overlay?.mockup === 'instagram' && imgStatus === 'loaded' && !isLoading && (
                    <div className="mockup-chrome-top">● dreamcanvas.studio • Original Art</div>
                )}
                {overlay?.mockup === 'youtube' && imgStatus === 'loaded' && !isLoading && (
                    <div className="mockup-yt-badge">16:9 HD</div>
                )}
            </div>

            {imageUrl && !isLoading && imgStatus === 'loaded' && (
                <>
                    {/* Palette Extractor Row */}
                    {palette.length > 0 && (
                        <div className="palette-row">
                            <span className="palette-title">Palette</span>
                            <div className="palette-swatches">
                                {palette.map((hex) => (
                                    <button
                                        key={hex}
                                        type="button"
                                        className="palette-swatch"
                                        style={{ backgroundColor: hex }}
                                        onClick={() => handleCopyHex(hex)}
                                        title={`Copy ${hex}`}
                                    >
                                        <span>{hex}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Seed & Compare Controls Row */}
                    <div className="image-meta-row">
                        <div className="meta-left-group">
                            {activeSeed !== null && (
                                <button
                                    type="button"
                                    className="seed-badge"
                                    onClick={() => onLockSeed && onLockSeed(activeSeed)}
                                    title="Click to lock & reuse this seed"
                                >
                                    Seed: {activeSeed} 🔒
                                </button>
                            )}
                            {canCompare && (
                                <button
                                    type="button"
                                    className={`compare-chip ${isSplitActive ? 'active' : ''}`}
                                    onClick={() => setCompareMode((v) => !v)}
                                >
                                    {isSplitActive ? 'Exit Split View' : '⇔ Split Compare'}
                                </button>
                            )}
                            {onPinCompare && (
                                compareUrl === imageUrl ? (
                                    <button
                                        type="button"
                                        className="compare-chip active"
                                        onClick={onClearCompare}
                                        title="Unpin reference image"
                                    >
                                        Ref A Pinned ×
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        className="compare-chip"
                                        onClick={() => onPinCompare(imageUrl)}
                                        title="Pin this image as Ref A for side-by-side split comparison"
                                    >
                                        Pin Ref A
                                    </button>
                                )
                            )}
                        </div>
                        {actionNotice && <span className="action-notice">{actionNotice}</span>}
                    </div>

                    <div className="image-actions">
                        <div className="download-group">
                            <button className="action-btn primary" onClick={handleDownload}>
                                <span>
                                    {hasActiveFilters(filters) || hasActiveOverlayText(overlay)
                                        ? `Download ${exportFormat.toUpperCase()} (Edited)`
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
