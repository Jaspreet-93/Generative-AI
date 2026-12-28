import React from 'react';

const Gallery = ({ items, onRestore, onDelete, onClear, notice }) => {
    return (
        <div className="gallery-tab-body">
            <div className="filter-header">
                <p className="section-label" style={{ marginBottom: 0 }}>
                    Saved Gallery ({items.length})
                </p>
                {items.length > 0 && (
                    <button type="button" className="reset-btn" onClick={onClear}>
                        Clear All
                    </button>
                )}
            </div>

            {notice && <p className="gallery-notice">{notice}</p>}

            {items.length === 0 ? (
                <div className="empty-state-box">
                    <p className="empty-state-title">No saved artworks yet</p>
                    <p className="empty-hint">
                        Generate an image and click <strong>Save</strong> under the canvas to keep it here.
                    </p>
                </div>
            ) : (
                <div className="gallery-grid">
                    {items.map((item) => (
                        <div key={item.id} className="gallery-card">
                            <button
                                type="button"
                                className="gallery-thumb-btn"
                                onClick={() => onRestore(item)}
                                title={`Restore: ${item.prompt}`}
                            >
                                <img src={item.url} alt={item.prompt} loading="lazy" />
                            </button>
                            <div className="gallery-card-footer">
                                <span className="gallery-caption" title={item.prompt}>
                                    {item.prompt.length > 22
                                        ? `${item.prompt.substring(0, 22)}...`
                                        : item.prompt}
                                </span>
                                <button
                                    type="button"
                                    className="gallery-delete-btn"
                                    onClick={() => onDelete(item.id)}
                                    title="Remove from gallery"
                                    aria-label="Remove from gallery"
                                >
                                    ×
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default Gallery;
