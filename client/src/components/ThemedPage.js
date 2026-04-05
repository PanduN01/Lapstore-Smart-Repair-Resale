import React from 'react';

const ThemedPage = ({ children, className = '' }) => {
  return (
    <div 
      className={`themed-page ${className}`}
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
      {children}
    </div>
  );
};

export default ThemedPage;
