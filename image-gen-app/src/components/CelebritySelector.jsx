import React, { useState } from 'react';
import { celebrityCategories, getCelebritiesByCategory } from '../utils/celebrityHelpers';

const CelebritySelector = ({ onSelect, isGenerating }) => {
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');

    const filteredCelebrities = getCelebritiesByCategory(selectedCategory)
        .filter(celeb =>
            celeb.name.toLowerCase().includes(searchQuery.toLowerCase())
        );

    const handleCelebrityClick = (celebrity) => {
        onSelect(celebrity.prompt);
    };

    return (
        <div className="celebrity-selector">
            <p className="section-label">🌟 Quick Generate - Characters</p>
            <p className="selector-note">✨ Best results: Cartoons, Superheroes, Gaming</p>

            {/* Search Input */}
            <input
                type="text"
                className="celebrity-search"
                placeholder="Search by name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
            />

            {/* Category Tabs */}
            <div className="category-tabs">
                {celebrityCategories.map((cat) => (
                    <button
                        key={cat.id}
                        className={`category-tab ${selectedCategory === cat.id ? 'active' : ''}`}
                        onClick={() => setSelectedCategory(cat.id)}
                    >
                        {cat.label}
                    </button>
                ))}
            </div>

            {/* Info about asterisk */}
            <p className="asterisk-note">* = Artistic interpretation (free AI limitation)</p>

            {/* Celebrity Grid */}
            <div className="celebrity-grid">
                {filteredCelebrities.map((celeb) => (
                    <button
                        key={celeb.id}
                        className="celebrity-chip"
                        onClick={() => handleCelebrityClick(celeb)}
                        disabled={isGenerating}
                        title={`Generate image of ${celeb.name}`}
                    >
                        {celeb.name}
                    </button>
                ))}
            </div>

            {filteredCelebrities.length === 0 && (
                <p className="no-results">No characters found. Try a different search.</p>
            )}
        </div>
    );
};

export default CelebritySelector;
