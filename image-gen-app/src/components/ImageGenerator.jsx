import React from 'react';

const ImageGenerator = ({ prompt, onPromptChange, onGenerate, isGenerating }) => {
    const handleSubmit = (e) => {
        e.preventDefault();
        if (prompt.trim() && !isGenerating) {
            onGenerate(prompt.trim());
        }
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
