import React from 'react';
import './ProgressBar.css';

const ProgressBar = ({ percentage, showLabel = true, size = 'medium', animated = true }) => {
  const getColor = () => {
    if (percentage >= 100) return '#22c55e';
    if (percentage >= 75) return '#3b82f6';
    if (percentage >= 50) return '#f59e0b';
    return '#ef4444';
  };

  const getSize = () => {
    switch (size) {
      case 'small': return { height: '8px', fontSize: '12px' };
      case 'large': return { height: '24px', fontSize: '18px' };
      default: return { height: '16px', fontSize: '14px' };
    }
  };

  const sizeStyle = getSize();

  return (
    <div className="progress-bar-container">
      {showLabel && (
        <div className="progress-label">
          <span>Profile Completion</span>
          <span style={{ color: getColor(), fontWeight: 'bold' }}>{percentage}%</span>
        </div>
      )}
      <div className="progress-bar-wrapper" style={{ height: sizeStyle.height }}>
        <div 
          className={`progress-bar-fill ${animated ? 'animated' : ''}`}
          style={{ 
            width: `${percentage}%`,
            backgroundColor: getColor()
          }}
        />
        {percentage >= 100 && (
          <div className="progress-check">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
              <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProgressBar;
