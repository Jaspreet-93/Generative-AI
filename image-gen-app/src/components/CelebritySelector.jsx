import React, { useState } from 'react';
import { celebrities } from '../utils/celebrityHelpers';

// Keep only reliable, high-accuracy stylized/fictional preset categories
const RELIABLE_CATEGORIES = [
    { id: 'all', label: 'All' },
    { id: 'cartoons', label: 'Cartoons & Anime' },
    { id: 'superheroes', label: 'Superheroes' },
    { id: 'gaming', label: 'Gaming' },
];

const RELIABLE_IDS = new Set(['cartoons', 'superheroes', 'gaming']);

const CelebritySelector = ({ onSelect, isGenerating }) => {
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');

    const filteredPresets = celebrities
        .filter((item) => RELIABLE_IDS.has(item.category))
        .filter((item) => selectedCategory === 'all' || item.category === selectedCategory)
        .filter((item) => item.name.toLowerCase().includes(searchQuery.toLowerCase()));

    return (
        <div className="presets-section">
            <div className="filter-header">
                <p className="section-label" style={{ marginBottom: 0 }}>Quick Character Presets</p>
                <span className="preset-count">{filteredPresets.length}</span>
            </div>

            <input
                type="text"
                className="studio-input"
                placeholder="Search Spider-Man, Goku, Pikachu..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
            />

            <div className="director-chips">
                {RELIABLE_CATEGORIES.map((cat) => (
                    <button
                        key={cat.id}
                        type="button"
                        className={`director-chip ${selectedCategory === cat.id ? 'active' : ''}`}
                        onClick={() => setSelectedCategory(cat.id)}
                    >
                        {cat.label}
                    </button>
                ))}
            </div>

            <div className="presets-grid">
                {filteredPresets.map((item) => (
                    <button
                        key={item.id}
                        type="button"
                        className="preset-chip"
                        onClick={() => onSelect(item.prompt)}
                        disabled={isGenerating}
                        title={`Generate ${item.name}`}
                    >
                        {item.name}
                    </button>
                ))}
            </div>

            {filteredPresets.length === 0 && (
                <p className="empty-hint">No matching presets found.</p>
            )}
        </div>
    );
};

export default CelebritySelector;
