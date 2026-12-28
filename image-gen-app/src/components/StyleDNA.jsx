import React, { useState, useRef } from 'react';

const clamp = (val, min, max) => Math.max(min, Math.min(max, Math.round(val)));

const rgbToHex = (r, g, b) =>
    `#${[r, g, b].map((v) => clamp(v, 0, 255).toString(16).padStart(2, '0')).join('')}`.toUpperCase();

const rgbToSat = (r, g, b) => {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const l = (max + min) / 2;
    if (max === min) return 0;
    const d = max - min;
    return l > 0.5 ? d / (2 - max - min) : d / (max + min);
};

const analyzeReferenceFile = (file) =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Could not read file.'));
        reader.onload = () => {
            const dataUrl = reader.result;
            const img = new Image();
            img.onerror = () => reject(new Error('Unsupported image format.'));
            img.onload = () => {
                const size = 64;
                const canvas = document.createElement('canvas');
                canvas.width = size;
                canvas.height = size;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, size, size);
                const { data } = ctx.getImageData(0, 0, size, size);

                let sumLum = 0;
                let sumSat = 0;
                let sumRB = 0;
                let count = 0;
                const luminances = [];
                const buckets = new Map();

                for (let i = 0; i < data.length; i += 4) {
                    if (data[i + 3] < 180) continue;
                    const r = data[i];
                    const g = data[i + 1];
                    const b = data[i + 2];
                    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
                    luminances.push(lum);
                    sumLum += lum;
                    sumSat += rgbToSat(r, g, b);
                    sumRB += r - b;
                    count += 1;

                    const key = `${Math.round(r / 32) * 32},${Math.round(g / 32) * 32},${Math.round(b / 32) * 32}`;
                    const entry = buckets.get(key) || { count: 0, r: 0, g: 0, b: 0 };
                    entry.count += 1;
                    entry.r += r;
                    entry.g += g;
                    entry.b += b;
                    buckets.set(key, entry);
                }

                if (count === 0) {
                    reject(new Error('Image has no visible pixels.'));
                    return;
                }

                const avgLum = sumLum / count; // 0..255
                const variance =
                    luminances.reduce((acc, l) => acc + (l - avgLum) ** 2, 0) / count;
                const stdDev = Math.sqrt(variance); // ~0..90
                const avgSat = sumSat / count; // 0..1
                const avgRB = sumRB / count; // -255..+255

                const sorted = [...buckets.values()].sort((a, b) => b.count - a.count);
                const chosen = [];
                for (const b of sorted) {
                    const avg = { r: b.r / b.count, g: b.g / b.count, b: b.b / b.count };
                    if (chosen.every((c) => Math.hypot(c.r - avg.r, c.g - avg.g, c.b - avg.b) > 45)) {
                        chosen.push(avg);
                    }
                    if (chosen.length === 5) break;
                }

                // Determine matching Studio ratio
                const aspect = img.naturalWidth / (img.naturalHeight || 1);
                let ratio = 'square';
                if (aspect > 1.18) ratio = 'landscape';
                else if (aspect < 0.85) ratio = 'portrait';

                // Derive grading values safely
                const brightness = clamp(88 + (avgLum / 255) * 28, 78, 122);
                const contrast = clamp(88 + (stdDev / 70) * 36, 86, 134);
                const saturation = clamp(avgSat < 0.08 ? 0 : 70 + avgSat * 95, 0, 145);
                const warmth = clamp((avgRB / 110) * 28, -28, 28);

                // Pick closest Camera Mood preset
                let moodId = 'editorial';
                if (avgSat < 0.1) moodId = 'noir';
                else if (warmth >= 12) moodId = 'warm';
                else if (warmth <= -10) moodId = 'tealorange';
                else if (avgLum > 175 && avgSat < 0.35) moodId = 'pastel';
                else if (avgSat < 0.25) moodId = 'muted';

                resolve({
                    name: file.name,
                    previewUrl: dataUrl,
                    colors: chosen.map((c) => rgbToHex(c.r, c.g, c.b)),
                    brightness,
                    contrast,
                    saturation,
                    warmth,
                    moodId,
                    ratio,
                });
            };
            img.src = dataUrl;
        };
        reader.readAsDataURL(file);
    });

const StyleDNA = ({ onApplyDNA }) => {
    const [dna, setDna] = useState(null);
    const [error, setError] = useState(null);
    const [applied, setApplied] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef(null);

    const handleFile = async (file) => {
        if (!file || !file.type.startsWith('image/')) {
            setError('Please drop a valid image file (PNG, JPG, WEBP).');
            return;
        }
        setError(null);
        setApplied(false);
        try {
            const extracted = await analyzeReferenceFile(file);
            setDna(extracted);
        } catch (err) {
            setError(err.message || 'Failed to analyze image.');
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer?.files?.[0];
        handleFile(file);
    };

    const handleApply = () => {
        if (!dna) return;
        onApplyDNA(dna);
        setApplied(true);
        setTimeout(() => setApplied(false), 2200);
    };

    return (
        <div className="inline-panel dna-panel">
            <div className="filter-header">
                <div>
                    <p className="section-label" style={{ marginBottom: '0.15rem' }}>
                        🧬 Style DNA Extractor
                    </p>
                    <p className="director-subtitle">
                        Drop any reference photo — copy its colors, warmth, mood &amp; framing (100% local)
                    </p>
                </div>
                {dna && (
                    <button
                        type="button"
                        className="reset-btn"
                        onClick={() => {
                            setDna(null);
                            setError(null);
                            setApplied(false);
                        }}
                    >
                        Clear
                    </button>
                )}
            </div>

            {!dna ? (
                <div
                    className={`dna-dropzone ${isDragging ? 'dragging' : ''}`}
                    onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                    }}
                >
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={(e) => handleFile(e.target.files?.[0])}
                    />
                    <span className="dna-drop-icon">📷</span>
                    <span className="dna-drop-title">Drop a reference image or click to browse</span>
                    <span className="dna-drop-sub">Never uploaded anywhere — scanned privately in your browser</span>
                </div>
            ) : (
                <div className="dna-result">
                    <div className="dna-top">
                        <img src={dna.previewUrl} alt={dna.name} className="dna-preview" />
                        <div className="dna-stats">
                            <span className="dna-stat">Mood: <strong>{dna.moodId}</strong></span>
                            <span className="dna-stat">Ratio: <strong>{dna.ratio}</strong></span>
                            <span className="dna-stat">Bright: <strong>{dna.brightness}%</strong></span>
                            <span className="dna-stat">Contrast: <strong>{dna.contrast}%</strong></span>
                            <span className="dna-stat">Sat: <strong>{dna.saturation}%</strong></span>
                            <span className="dna-stat">Warmth: <strong>{dna.warmth > 0 ? `+${dna.warmth}` : dna.warmth}</strong></span>
                        </div>
                    </div>

                    <div className="palette-swatches">
                        {dna.colors.map((hex) => (
                            <button
                                key={hex}
                                type="button"
                                className="palette-swatch"
                                style={{ backgroundColor: hex }}
                                onClick={() => navigator.clipboard?.writeText(hex)}
                                title={`Copy ${hex}`}
                            >
                                <span>{hex}</span>
                            </button>
                        ))}
                    </div>

                    <button type="button" className="matrix-btn" onClick={handleApply}>
                        {applied ? '✓ Style DNA Applied to Studio!' : 'Apply Style DNA to Studio'}
                    </button>
                </div>
            )}

            {error && <p className="dna-error">{error}</p>}
        </div>
    );
};

export default StyleDNA;
