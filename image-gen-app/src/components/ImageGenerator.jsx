import React from 'react';
import { enhancePrompt, getRandomPrompt } from '../utils/promptEnhancer';

const ImageGenerator = ({
    prompt,
    onPromptChange,
    onGenerate,
    isGenerating,
    selectedStyle = 'none',
}) => {
    const handleSubmit = (e) => {
        e.preventDefault();
        if (prompt.trim() && !isGenerating) {
            onGenerate(prompt.trim());
        }
    };

    const handleEnhance = () => {
        if (!prompt.trim() || isGenerating) return;
        onPromptChange(enhancePrompt(prompt, selectedStyle));
    };

    const handleSurprise = () => {
        if (isGenerating) return;
        onPromptChange(getRandomPrompt(prompt));
    };

    return (
        <form className="glass-panel input-container" onSubmit={handleSubmit}>
            <div className="prompt-wrapper">
                <textarea
                    className="prompt-input"
                    placeholder="Describe the image you want to see... e.g., 'A futuristic city on Mars at sunset'"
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

            <div className="prompt-tools">
                <button
                    type="button"
                    className="tool-chip"
                    onClick={handleEnhance}
                    disabled={!prompt.trim() || isGenerating}
                    title="Enrich your prompt with style-aware details"
                >
                    ✨ Enhance Prompt
                </button>
                <button
                    type="button"
                    className="tool-chip"
                    onClick={handleSurprise}
                    disabled={isGenerating}
                    title="Fill with a random creative prompt"
                >
                    🎲 Surprise Me
                </button>
            </div>

            <button
                type="submit"
                className="generate-btn"
                disabled={!prompt.trim() || isGenerating}
            >
                {isGenerating ? 'Dreaming...' : 'Generate Art'}
            </button>
        </form>
    );
};

export default ImageGenerator;
