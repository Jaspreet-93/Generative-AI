import React from 'react';
import { styles } from '../utils/styleHelpers';

const StyleSelector = ({ selectedStyle, onSelect }) => {
  return (
    <div className="style-selector">
      <p className="section-label">Choose a Style</p>
      <div className="style-grid">
        {styles.map((style) => (
          <button
            key={style.id}
            className={`style-chip ${selectedStyle === style.id ? 'active' : ''}`}
            onClick={() => onSelect(style.id)}
          >
            {style.label}
          </button>
        ))}
      </div>
    </div>
  );
};

export default StyleSelector;

