import React from 'react';
import StyleSelector from './StyleSelector';

const PROVIDER_OPTIONS = [
    { id: 'auto', label: 'Auto (Best Available)' },
    { id: 'pollinations', label: 'Pollinations AI (Free)' },
    { id: 'gemini', label: 'Google Gemini' },
    { id: 'openai', label: 'OpenAI DALL-E 3' },
    { id: 'huggingface', label: 'HuggingFace RealVisXL' },
];

const ControlPanel = ({
    isOpen,
    onClose,
    selectedStyle,
    onStyleSelect,
    isHighQuality,
    onQualityChange,
    selectedRatio,
    onRatioChange,
    selectedProvider,
    onProviderChange,
    configuredProviders = {},
    negativePrompt,
    onNegativePromptChange,
    onResetNegativePrompt,
    seedInput,
    onSeedInputChange,
    lastSeed,
}) => {
    return (
        <>
            {/* Backdrop */}
            <div
                className={`panel-backdrop ${isOpen ? 'active' : ''}`}
                onClick={onClose}
            />

            {/* Side Panel */}
            <aside className={`control-panel ${isOpen ? 'open' : ''}`} aria-label="Studio Controls">
                <div className="panel-header">
                    <h2 className="panel-title">Studio Controls</h2>
                    <button className="close-btn" onClick={onClose} aria-label="Close Studio Controls">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                    </button>
                </div>

                <div className="panel-content">
                    {/* Provider Selection */}
                    <div className="panel-section">
                        <p className="section-label">AI Provider</p>
                        <div className="provider-list">
                            {PROVIDER_OPTIONS.map((provider) => {
                                const isAvailable =
                                    provider.id === 'auto' ||
                                    provider.id === 'pollinations' ||
                                    Boolean(configuredProviders[provider.id]);
                                return (
                                    <button
                                        key={provider.id}
                                        type="button"
                                        className={`provider-btn ${selectedProvider === provider.id ? 'active' : ''}`}
                                        onClick={() => onProviderChange(provider.id)}
                                    >
                                        <span>{provider.label}</span>
                                        <span className={`provider-status ${isAvailable ? 'ready' : 'missing'}`}>
                                            {provider.id === 'auto'
                                                ? 'Default'
                                                : isAvailable
                                                    ? 'Ready'
                                                    : 'No Key'}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="divider"></div>

                    {/* Negative Prompt */}
                    <div className="panel-section">
                        <div className="filter-header">
                            <p className="section-label" style={{ marginBottom: 0 }}>Negative Prompt</p>
                            <button type="button" className="reset-btn" onClick={onResetNegativePrompt}>
                                Reset
                            </button>
                        </div>
                        <textarea
                            className="prompt-input negative-prompt-input"
                            placeholder="Things to exclude from generated images..."
                            value={negativePrompt}
                            onChange={(e) => onNegativePromptChange(e.target.value)}
                        />
                    </div>

                    <div className="divider"></div>

                    {/* Seed Control */}
                    <div className="panel-section">
                        <div className="filter-header">
                            <p className="section-label" style={{ marginBottom: 0 }}>Seed Control</p>
                            <div className="seed-quick-btns">
                                {lastSeed !== null && (
                                    <button
                                        type="button"
                                        className="reset-btn"
                                        onClick={() => onSeedInputChange(String(lastSeed))}
                                        title="Reuse last generated seed"
                                    >
                                        Reuse Last
                                    </button>
                                )}
                                <button
                                    type="button"
                                    className="reset-btn"
                                    onClick={() => onSeedInputChange('')}
                                    title="Use a random seed each generation"
                                >
                                    Random
                                </button>
                            </div>
                        </div>
                        <input
                            type="number"
                            min="0"
                            step="1"
                            className="celebrity-search seed-input"
                            placeholder="Leave blank for random seed"
                            value={seedInput}
                            onChange={(e) => onSeedInputChange(e.target.value)}
                        />
                        <p className="asterisk-note" style={{ marginBottom: 0 }}>
                            Set a fixed number to reproduce results (Pollinations AI &amp; HuggingFace).
                        </p>
                    </div>

                    <div className="divider"></div>

                    {/* Quality Settings */}
                    <div className="panel-section">
                        <p className="section-label">Generation Quality</p>
                        <label className="toggle-container">
                            <span className="toggle-label">
                                <span className="toggle-title">High Quality</span>
                                <span className="toggle-desc">Slower, but more detailed</span>
                            </span>
                            <input
                                type="checkbox"
                                className="toggle-checkbox"
                                checked={isHighQuality}
                                onChange={(e) => onQualityChange(e.target.checked)}
                            />
                            <span className="toggle-switch"></span>
                        </label>
                    </div>

                    {/* Aspect Ratio Section */}
                    <div className="panel-section">
                        <p className="section-label">Aspect Ratio</p>
                        <div className="ratio-grid">
                            <button
                                type="button"
                                className={`ratio-btn ${selectedRatio === 'square' ? 'active' : ''}`}
                                onClick={() => onRatioChange('square')}
                                title="Square (1:1)"
                            >
                                <div className="ratio-icon square"></div>
                                <span>Square</span>
                            </button>
                            <button
                                type="button"
                                className={`ratio-btn ${selectedRatio === 'portrait' ? 'active' : ''}`}
                                onClick={() => onRatioChange('portrait')}
                                title="Portrait (3:4)"
                            >
                                <div className="ratio-icon portrait"></div>
                                <span>Portrait</span>
                            </button>
                            <button
                                type="button"
                                className={`ratio-btn ${selectedRatio === 'landscape' ? 'active' : ''}`}
                                onClick={() => onRatioChange('landscape')}
                                title="Landscape (4:3)"
                            >
                                <div className="ratio-icon landscape"></div>
                                <span>Landscape</span>
                            </button>
                        </div>
                    </div>

                    <div className="divider"></div>

                    {/* Style Selector */}
                    <StyleSelector
                        selectedStyle={selectedStyle}
                        onSelect={onStyleSelect}
                    />
                </div>
            </aside>
        </>
    );
};

export default ControlPanel;
