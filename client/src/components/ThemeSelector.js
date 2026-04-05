import React from 'react';
import { useTheme } from '../context/ThemeContext';
import { FiX, FiCheck } from 'react-icons/fi';
import './ThemeSelector.css';

const ThemeSelector = ({ isOpen, onClose }) => {
  const { currentTheme, changeTheme, themes } = useTheme();

  if (!isOpen) return null;

  const handleThemeSelect = (themeName) => {
    changeTheme(themeName);
    onClose();
  };

  return (
    <div className="theme-overlay" onClick={onClose}>
      <div className="theme-modal" onClick={(e) => e.stopPropagation()}>
        <div className="theme-header">
          <h3>Choose Theme</h3>
          <button className="theme-close-btn" onClick={onClose}>
            <FiX />
          </button>
        </div>
        
        <div className="theme-options">
          {Object.entries(themes).map(([key, theme]) => (
            <div
              key={key}
              className={`theme-option ${currentTheme === key ? 'active' : ''}`}
              onClick={() => handleThemeSelect(key)}
            >
              <div className="theme-preview">
                <div 
                  className="theme-color-block" 
                  style={{ backgroundColor: theme.background }}
                >
                  <div 
                    className="theme-accent-bar" 
                    style={{ backgroundColor: theme.accent }}
                  ></div>
                </div>
                <div className="theme-text-preview">
                  <span style={{ color: theme.text }}>Aa</span>
                  <span style={{ color: theme.textSecondary }}>Sample Text</span>
                </div>
              </div>
              <div className="theme-info">
                <span className="theme-name">{theme.name}</span>
                {currentTheme === key && (
                  <span className="theme-check">
                    <FiCheck />
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ThemeSelector;
