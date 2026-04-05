import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';

// Define theme configurations
const themes = {
  dark: {
    name: 'Dark',
    background: '#000000',
    backgroundSecondary: '#0a0a0a',
    backgroundTertiary: '#111111',
    text: '#ffffff',
    textSecondary: '#a0a0a0',
    textMuted: '#666666',
    border: '#1a1a1a',
    borderSecondary: '#222222',
    accent: '#3b82f6',
    accentHover: '#2563eb',
    danger: '#ef4444',
    success: '#22c55e',
  },
  light: {
    name: 'Light',
    background: '#f5f5f5',
    backgroundSecondary: '#ffffff',
    backgroundTertiary: '#e5e5e5',
    text: '#1a1a1a',
    textSecondary: '#4b5563',
    textMuted: '#6b7280',
    border: '#d1d5db',
    borderSecondary: '#e5e7eb',
    accent: '#3b82f6',
    accentHover: '#2563eb',
    danger: '#ef4444',
    success: '#22c55e',
  },
  blue: {
    name: 'Ocean Blue',
    background: '#0a1628',
    backgroundSecondary: '#0f2744',
    backgroundTertiary: '#163256',
    text: '#e0f2fe',
    textSecondary: '#7dd3fc',
    textMuted: '#38bdf8',
    border: '#1e3a5f',
    borderSecondary: '#0c4a6e',
    accent: '#0ea5e9',
    accentHover: '#0284c7',
    danger: '#f87171',
    success: '#34d399',
  },
  green: {
    name: 'Forest Green',
    background: '#052e16',
    backgroundSecondary: '#064e3b',
    backgroundTertiary: '#065f46',
    text: '#ecfdf5',
    textSecondary: '#a7f3d0',
    textMuted: '#6ee7b7',
    border: '#064e3b',
    borderSecondary: '#047857',
    accent: '#10b981',
    accentHover: '#059669',
    danger: '#f87171',
    success: '#34d399',
  },
  purple: {
    name: 'Royal Purple',
    background: '#1e1b2e',
    backgroundSecondary: '#2d2a3e',
    backgroundTertiary: '#3b3174',
    text: '#f3e8ff',
    textSecondary: '#d8b4fe',
    textMuted: '#c084fc',
    border: '#3b3174',
    borderSecondary: '#4c1d95',
    accent: '#8b5cf6',
    accentHover: '#7c3aed',
    danger: '#f87171',
    success: '#34d399',
  },
};

// Default dark theme (used for admin/auth pages and when logged out)
const defaultTheme = themes.dark;

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [currentTheme, setCurrentTheme] = useState(() => {
    // Get theme from localStorage on initial load
    const savedTheme = localStorage.getItem('theme');
    return savedTheme && themes[savedTheme] ? savedTheme : 'dark';
  });

  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    const token = localStorage.getItem('token');
    return !!token;
  });

  // Check if current page should have theme applied
  const shouldApplyTheme = useCallback(() => {
    if (!isLoggedIn) return false;
    
    const path = window.location.pathname;
    
    // Don't apply theme to admin pages
    if (path.startsWith('/admin')) return false;
    
    // Don't apply theme to auth pages
    const authPages = ['/login', '/signup', '/choose-signup', '/technician-signup', '/forgot-password', '/reset-password', '/admin/login'];
    if (authPages.some(page => path.startsWith(page))) return false;
    
    return true;
  }, [isLoggedIn]);

  // Apply theme to CSS variables
  const applyTheme = (themeName) => {
    const theme = themes[themeName] || defaultTheme;
    const root = document.documentElement;
    
    // Set CSS variables
    root.style.setProperty('--bg-primary', theme.background);
    root.style.setProperty('--bg-secondary', theme.backgroundSecondary);
    root.style.setProperty('--bg-tertiary', theme.backgroundTertiary);
    root.style.setProperty('--text-primary', theme.text);
    root.style.setProperty('--text-secondary', theme.textSecondary);
    root.style.setProperty('--text-muted', theme.textMuted);
    root.style.setProperty('--border-color', theme.border);
    root.style.setProperty('--border-secondary', theme.borderSecondary);
    root.style.setProperty('--accent', theme.accent);
    root.style.setProperty('--accent-hover', theme.accentHover);
    root.style.setProperty('--danger', theme.danger);
    root.style.setProperty('--success', theme.success);
    
    // Set body background
    document.body.style.backgroundColor = theme.background;
    document.body.style.color = theme.text;
  };

  // Apply default theme (for admin/auth pages)
  const applyDefaultTheme = useCallback(() => {
    applyTheme('dark');
  }, []);

  // Apply theme when it changes or login status changes
  useEffect(() => {
    if (shouldApplyTheme()) {
      applyTheme(currentTheme);
      localStorage.setItem('theme', currentTheme);
    } else {
      applyDefaultTheme();
    }
  }, [currentTheme, isLoggedIn, applyDefaultTheme, shouldApplyTheme]);

  // Listen for storage changes (for multi-tab support)
  useEffect(() => {
    const handleStorageChange = () => {
      const token = localStorage.getItem('token');
      setIsLoggedIn(!!token);
    };

    window.addEventListener('storage', handleStorageChange);
    
    // Also check on focus
    window.addEventListener('focus', handleStorageChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('focus', handleStorageChange);
    };
  }, []);

  // Check login status periodically
  useEffect(() => {
    const checkLoginStatus = () => {
      const token = localStorage.getItem('token');
      setIsLoggedIn(!!token);
    };

    // Check immediately
    checkLoginStatus();
    
    // Check periodically
    const interval = setInterval(checkLoginStatus, 1000);
    
    return () => clearInterval(interval);
  }, []);

  const changeTheme = (themeName) => {
    if (themes[themeName]) {
      setCurrentTheme(themeName);
    }
  };

  // Function to check if theme selector should be shown
  const canShowThemeSelector = () => {
    return isLoggedIn && shouldApplyTheme();
  };

  return (
    <ThemeContext.Provider value={{ 
      currentTheme, 
      changeTheme, 
      themes, 
      isLoggedIn,
      canShowThemeSelector 
    }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

export default ThemeContext;
