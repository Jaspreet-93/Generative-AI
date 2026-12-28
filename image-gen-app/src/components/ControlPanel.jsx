import React from 'react';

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
            <div
                className={`panel-backdrop ${isOpen ? 'active' : ''}`}
                onClick={onClose}
            />

            <aside className={`control-panel ${isOpen ? 'open' : ''}`} aria-label="Engine Settings">
                <div className="panel-header">
                    <div>
                        <h2 className="panel-title">Engine Settings</h2>
                        <p className="panel-subtitle">Provider, seed lock &amp; negative prompt</p>
                    </div>
                    <button className="close-btn" onClick={onClose} aria-label="Close Settings">
                        <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                    </button>
                </div>

                <div className="panel-content">
                    {/* AI Provider */}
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

                    {/* Seed Control */}
                    <div className="panel-section">
                        <div className="filter-header">
                            <p className="section-label" style={{ marginBottom: 0 }}>Seed Lock</p>
                            <div className="seed-quick-btns">
                                {lastSeed !== null && (
                                    <button
                                        type="button"
                                        className="reset-btn"
                                        onClick={() => onSeedInputChange(String(lastSeed))}
                                    >
                                        Reuse Last
                                    </button>
                                )}
                                <button
                                    type="button"
                                    className="reset-btn"
                                    onClick={() => onSeedInputChange('')}
                                >
                                    Random
                                </button>
                            </div>
                        </div>
                        <input
                            type="number"
                            min="0"
                            step="1"
                            className="studio-input"
                            placeholder="Blank = random seed each run"
                            value={seedInput}
                            onChange={(e) => onSeedInputChange(e.target.value)}
                        />
                        <p className="field-hint">
                            Lock a number to reproduce the exact same composition (Pollinations AI &amp; HuggingFace).
                        </p>
                    </div>

                    <div className="divider"></div>

                    {/* Negative Prompt */}
                    <div className="panel-section">
                        <div className="filter-header">
                            <p className="section-label" style={{ marginBottom: 0 }}>Base Negative Prompt</p>
                            <button type="button" className="reset-btn" onClick={onResetNegativePrompt}>
                                Reset
                            </button>
                        </div>
                        <textarea
                            className="studio-textarea"
                            placeholder="Traits to exclude from generated images..."
                            value={negativePrompt}
                            onChange={(e) => onNegativePromptChange(e.target.value)}
                        />
                        <p className="field-hint">
                            Combined automatically with Style-Aware Auto-Negatives when enabled in the Director tab.
                        </p>
                    </div>
                </div>
            </aside>
        </>
    );
};

export default ControlPanel;
