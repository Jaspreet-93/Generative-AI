import React, { useState } from 'react';
const ImageGenerator = ({ onGenerate, isGenerating }) => {
    const [prompt, setPrompt] = useState('');
    const handleSubmit = (e) => {
        e.preventDefault();
        if (prompt.trim()) {
            onGenerate(prompt);
        }
    };
    return (
        <div className="glass-panel input-container">
            <textarea
                className="prompt-input"
                placeholder="Describe the image you want to see... e.g., 'A futuristic city on Mars at sunset'"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                disabled={isGenerating}
            />
            <button
                className="generate-btn"
                onClick={handleSubmit}
                disabled={!prompt.trim() || isGenerating}
            >
                {isGenerating ? 'Dreaming...' : 'Generate Art'}
            </button>
        </div>
    );
};
export default ImageGenerator;
