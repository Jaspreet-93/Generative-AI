import React, { useState } from 'react';
import {
    SHOT_PRESETS,
    LENS_PRESETS,
    LIGHTING_PRESETS,
    MOOD_PRESETS,
    FIDELITY_MODES,
    POLLINATIONS_MODELS,
} from '../utils/promptDirector';

const ChipRow = ({ label, options, value, onChange }) => (
    <div className="director-group">
        <span className="director-label">{label}</span>
        <div className="director-chips">
            {options.map((opt) => (
                <button
                    key={opt.id}
                    type="button"
                    className={`director-chip ${value === opt.id ? 'active' : ''}`}
                    onClick={() => onChange(opt.id)}
                >
                    {opt.label}
                </button>
            ))}
        </div>
    </div>
);

const CameraDirector = ({
    shotId,
    onShotChange,
    lensId,
    onLensChange,
    lightingId,
    onLightingChange,
    moodId,
    onMoodChange,
    fidelityId,
    onFidelityChange,
    styleAwareNegative,
    onStyleAwareNegativeChange,
    pollinationsModel,
    onPollinationsModelChange,
    activeProvider,
    blueprint,
    onRunStyleMatrix,
    canRunMatrix,
    isGenerating,
    onResetDirection,
}) => {
    const [showBlueprint, setShowBlueprint] = useState(false);

    const activeFidelity = FIDELITY_MODES.find((m) => m.id === fidelityId) || FIDELITY_MODES[0];

    return (
        <div className="inline-panel director-panel">
            <div className="filter-header">
                <div>
                    <p className="section-label" style={{ marginBottom: '0.15rem' }}>
                        🎬 Camera &amp; Accuracy Director
                    </p>
                    <p className="director-subtitle">
                        Structured visual controls for exact results — no prompt guessing
                    </p>
                </div>
                <button type="button" className="reset-btn" onClick={onResetDirection}>
                    Reset
                </button>
            </div>

            {/* Accuracy Fidelity Mode */}
            <div className="director-group">
                <span className="director-label">Prompt Fidelity</span>
                <div className="fidelity-grid">
                    {FIDELITY_MODES.map((mode) => (
                        <button
                            key={mode.id}
                            type="button"
                            className={`fidelity-btn ${fidelityId === mode.id ? 'active' : ''}`}
                            onClick={() => onFidelityChange(mode.id)}
                            title={mode.desc}
                        >
                            {mode.label}
                        </button>
                    ))}
                </div>
                <p className="director-hint">{activeFidelity.desc}</p>
            </div>

            {/* Engine model selector when on Pollinations */}
            {activeProvider === 'pollinations' && (
                <ChipRow
                    label="Flux Model"
                    options={POLLINATIONS_MODELS}
                    value={pollinationsModel}
                    onChange={onPollinationsModelChange}
                />
            )}

            <ChipRow label="Shot Framing" options={SHOT_PRESETS} value={shotId} onChange={onShotChange} />
            <ChipRow label="Lens" options={LENS_PRESETS} value={lensId} onChange={onLensChange} />
            <ChipRow label="Lighting" options={LIGHTING_PRESETS} value={lightingId} onChange={onLightingChange} />
            <ChipRow label="Color Mood" options={MOOD_PRESETS} value={moodId} onChange={onMoodChange} />

            {/* Style-Aware Negative Toggle */}
            <label className="mini-toggle-row">
                <span>
                    <strong>Style-Aware Auto-Negative</strong>
                    <small>Prevents conflicting photo/cartoon traits for higher accuracy</small>
                </span>
                <input
                    type="checkbox"
                    checked={styleAwareNegative}
                    onChange={(e) => onStyleAwareNegativeChange(e.target.checked)}
                />
            </label>

            {/* Unique Action Row: Style Matrix & Live Blueprint */}
            <div className="director-actions">
                <button
                    type="button"
                    className="matrix-btn"
                    onClick={onRunStyleMatrix}
                    disabled={!canRunMatrix || isGenerating}
                    title="Generate the same subject & seed across 4 styles (Photorealistic, Anime, Cyberpunk, Oil Painting)"
                >
                    🧪 Run 4-Style Matrix
                </button>
                <button
                    type="button"
                    className="blueprint-toggle-btn"
                    onClick={() => setShowBlueprint((v) => !v)}
                >
                    {showBlueprint ? 'Hide Blueprint' : 'Inspect Prompt'}
                </button>
            </div>

            {showBlueprint && blueprint && (
                <div className="blueprint-box">
                    <div className="blueprint-section">
                        <span className="blueprint-tag">Positive Prompt</span>
                        <p>{blueprint.positivePrompt || 'Enter a prompt to preview the compiled instruction.'}</p>
                    </div>
                    <div className="blueprint-section">
                        <span className="blueprint-tag neg">Negative Prompt</span>
                        <p>{blueprint.negativePrompt || 'None'}</p>
                    </div>
                    <div className="blueprint-meta">
                        <span>Silent Rewrite: {blueprint.enhance ? 'ON (Creative)' : 'OFF (Exact)'}</span>
                        {activeProvider === 'pollinations' && <span>Model: {pollinationsModel}</span>}
                    </div>
                </div>
            )}
        </div>
    );
};

export default CameraDirector;
