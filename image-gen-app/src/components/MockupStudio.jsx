import React from 'react';
import { FONT_OPTIONS, MOCKUP_FRAMES } from '../utils/mockupConstants';

const COLOR_SWATCHES = ['#FFFFFF', '#0F172A', '#00F3FF', '#FACC15', '#F43F5E'];

const MockupStudio = ({ overlay, onChange, onReset }) => {
    const update = (patch) => onChange({ ...overlay, ...patch });

    return (
        <div className="inline-panel mockup-panel">
            <div className="filter-header">
                <div>
                    <p className="section-label" style={{ marginBottom: '0.15rem' }}>
                        ✍️ Typography &amp; Mockup Studio
                    </p>
                    <p className="director-subtitle">
                        Add crisp, zero-typo headlines &amp; preview social frames — exported directly on canvas
                    </p>
                </div>
                <button type="button" className="reset-btn" onClick={onReset}>
                    Reset
                </button>
            </div>

            <div className="mockup-toggles">
                <label className="mini-toggle-row" style={{ flex: 1 }}>
                    <span>
                        <strong>Enable Text Overlay</strong>
                        <small>Crisp spelling baked into download</small>
                    </span>
                    <input
                        type="checkbox"
                        checked={overlay.enabled}
                        onChange={(e) => update({ enabled: e.target.checked })}
                    />
                </label>

                <label className="mini-toggle-row" style={{ flex: 1 }}>
                    <span>
                        <strong>Rule of Thirds Grid</strong>
                        <small>Composition guide overlay</small>
                    </span>
                    <input
                        type="checkbox"
                        checked={overlay.showGrid}
                        onChange={(e) => update({ showGrid: e.target.checked })}
                    />
                </label>
            </div>

            {/* Mockup Frame Picker */}
            <div className="director-group">
                <span className="director-label">Preview Frame</span>
                <div className="director-chips">
                    {MOCKUP_FRAMES.map((frame) => (
                        <button
                            key={frame.id}
                            type="button"
                            className={`director-chip ${overlay.mockup === frame.id ? 'active' : ''}`}
                            onClick={() => update({ mockup: frame.id })}
                        >
                            {frame.label}
                        </button>
                    ))}
                </div>
            </div>

            {overlay.enabled && (
                <div className="overlay-controls">
                    <input
                        type="text"
                        className="celebrity-search"
                        placeholder="Headline text (e.g., EPIC ROAD TRIP 2026)"
                        value={overlay.headline}
                        onChange={(e) => update({ headline: e.target.value })}
                        style={{ marginBottom: 0 }}
                    />
                    <input
                        type="text"
                        className="celebrity-search"
                        placeholder="Optional subtitle (e.g., Episode 01 • 4K)"
                        value={overlay.subtitle}
                        onChange={(e) => update({ subtitle: e.target.value })}
                        style={{ marginBottom: 0 }}
                    />

                    <div className="director-group">
                        <span className="director-label">Font Style</span>
                        <div className="director-chips">
                            {FONT_OPTIONS.map((font) => (
                                <button
                                    key={font.id}
                                    type="button"
                                    className={`director-chip ${overlay.fontId === font.id ? 'active' : ''}`}
                                    onClick={() => update({ fontId: font.id })}
                                >
                                    {font.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="overlay-row-grid">
                        <div className="director-group">
                            <span className="director-label">Position</span>
                            <div className="director-chips">
                                {['top', 'center', 'bottom'].map((pos) => (
                                    <button
                                        key={pos}
                                        type="button"
                                        className={`director-chip ${overlay.position === pos ? 'active' : ''}`}
                                        onClick={() => update({ position: pos })}
                                    >
                                        {pos[0].toUpperCase() + pos.slice(1)}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="director-group">
                            <span className="director-label">Align</span>
                            <div className="director-chips">
                                {['left', 'center', 'right'].map((al) => (
                                    <button
                                        key={al}
                                        type="button"
                                        className={`director-chip ${overlay.align === al ? 'active' : ''}`}
                                        onClick={() => update({ align: al })}
                                    >
                                        {al[0].toUpperCase() + al.slice(1)}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="director-group">
                        <span className="director-label">Backdrop</span>
                        <div className="director-chips">
                            {[
                                { id: 'none', label: 'None' },
                                { id: 'shadow', label: 'Drop Shadow' },
                                { id: 'band', label: 'Dark Band' },
                                { id: 'pill', label: 'Glass Pill' },
                            ].map((opt) => (
                                <button
                                    key={opt.id}
                                    type="button"
                                    className={`director-chip ${overlay.backdrop === opt.id ? 'active' : ''}`}
                                    onClick={() => update({ backdrop: opt.id })}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="overlay-row-grid">
                        <div className="filter-slider" style={{ marginBottom: 0 }}>
                            <label>Text Size: {overlay.size}px</label>
                            <input
                                type="range"
                                min="22"
                                max="96"
                                value={overlay.size}
                                onChange={(e) => update({ size: Number(e.target.value) })}
                            />
                        </div>

                        <div className="director-group">
                            <span className="director-label">Color</span>
                            <div className="color-picker-row">
                                {COLOR_SWATCHES.map((hex) => (
                                    <button
                                        key={hex}
                                        type="button"
                                        className={`color-dot ${overlay.color.toUpperCase() === hex ? 'active' : ''}`}
                                        style={{ backgroundColor: hex }}
                                        onClick={() => update({ color: hex })}
                                        aria-label={`Set color ${hex}`}
                                    />
                                ))}
                                <input
                                    type="color"
                                    value={overlay.color}
                                    onChange={(e) => update({ color: e.target.value })}
                                    className="color-native"
                                    title="Custom color"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MockupStudio;
