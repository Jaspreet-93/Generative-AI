import React from 'react';
const ImageDisplay = ({ imageUrl, isLoading, error }) => {
    return (
        <div className="glass-panel">
            <div className="image-display-container">
                {isLoading ? (
                    <div className="loader"></div>
                ) : error ? (
                    <div className="placeholder-text" style={{ color: '#ef4444' }}>
                        {error}
                    </div>
                ) : imageUrl ? (
                    <img src={imageUrl} alt="Generated" className="generated-image" />
                ) : (
                    <div className="placeholder-text">
                        Your imagination awaits.<br />Enter a prompt to begin.
                    </div>
                )}
            </div>
        </div>
    );
};
export default ImageDisplay;
