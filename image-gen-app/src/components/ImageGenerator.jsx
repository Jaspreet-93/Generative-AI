import React from 'react';
import { enhancePrompt, getRandomPrompt } from '../utils/promptEnhancer';

const ImageGenerator = ({
    prompt,
    onPromptChange,
    onGenerate,
    isGenerating,
    selectedStyle = 'none',
    selectedRatio,
    onRatioChange,
    variationCount,
    onVariationChange,
    isHighQuality,
    onQualityChange,
}) => {
    const handleSubmit = (e) => {
        e.preventDefault();
        if (prompt.trim() && !isGenerating) {
            onGenerate(prompt.trim());
        }
    };

    return (
        <form className="composer-form" onSubmit={handleSubmit}>
            <div className="prompt-wrapper">
                <textarea
                    className="prompt-input"
                    placeholder="Describe your scene... e.g., 'A glass cabin in a misty pine forest at golden hour'"
                    value={prompt}
                    onChange={(e) => onPromptChange(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSubmit(e);
                        }
                    }}
                    disabled={isGenerating}
                />
                {prompt && !isGenerating && (
                    <button
                        type="button"
                        className="clear-prompt-btn"
                        onClick={() => onPromptChange('')}
                        title="Clear prompt"
                        aria-label="Clear prompt"
                    >
                        ×
                    </button>
                )}
            </div>

            <div className="composer-quick-row">
                <div className="prompt-tools">
                    <button
                        type="button"
                        className="tool-chip"
                        onClick={() => prompt.trim() && onPromptChange(enhancePrompt(prompt, selectedStyle))}
                        disabled={!prompt.trim() || isGenerating}
                        title="Add style-aware details"
                    >
                        ✨ Enhance
                    </button>
                    <button
                        type="button"
                        className="tool-chip"
                        onClick={() => onPromptChange(getRandomPrompt(prompt))}
                        disabled={isGenerating}
                        title="Try a creative prompt"
                    >
                        🎲 Surprise
                    </button>
                </div>

                <button
                    type="button"
                    className={`hd-pill ${isHighQuality ? 'active' : ''}`}
                    onClick={() => onQualityChange(!isHighQuality)}
                    title="Toggle high-detail cues & higher inference steps"
                >
                    HD {isHighQuality ? 'ON' : 'OFF'}
                </button>
            </div>

            <div className="composer-params">
                <div className="segmented-mini" role="group" aria-label="Aspect Ratio">
                    {[
                        { id: 'square', label: '1:1' },
                        { id: 'portrait', label: '3:4' },
                        { id: 'landscape', label: '4:3' },
                    ].map((r) => (
                        <button
                            key={r.id}
                            type="button"
                            className={`seg-btn ${selectedRatio === r.id ? 'active' : ''}`}
                            onClick={() => onRatioChange(r.id)}
                        >
                            {r.label}
                        </button>
                    ))}
                </div>

                <div className="segmented-mini" role="group" aria-label="Image count">
                    {[1, 2, 3, 4].map((num) => (
                        <button
                            key={num}
                            type="button"
                            className={`seg-btn ${variationCount === num ? 'active' : ''}`}
                            onClick={() => onVariationChange(num)}
                            title={`Generate ${num} image${num > 1 ? 's' : ''}`}
                        >
                            ×{num}
                        </button>
                    ))}
                </div>
            </div>

            <button
                type="submit"
                className="generate-btn"
                disabled={!prompt.trim() || isGenerating}
            >
                {isGenerating ? 'Generating...' : 'Generate Art'}
            </button>
        </form>
    );
};

export default ImageGenerator;
