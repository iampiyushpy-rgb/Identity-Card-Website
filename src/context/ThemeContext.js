import React, { createContext, useContext, useState, useEffect } from 'react';

export const ID_CARD_COLOR_THEMES = [
  {
    id: 'navy',
    name: 'Royal Navy',
    tag: 'Classic Indigo & Cyan',
    primary: '#4f46e5',
    primaryHover: '#4338ca',
    primaryRgb: '79, 70, 229',
    secondary: '#06b6d4',
    secondaryRgb: '6, 182, 212',
    headerGradient: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 55%, #0e7490 100%)',
    lanyardGradient: 'linear-gradient(90deg, #1e1b4b, #312e81, #4f46e5, #312e81, #1e1b4b)',
  },
  {
    id: 'cyan',
    name: 'Cyber Cyan',
    tag: 'Teal & Aqua Wave',
    primary: '#0891b2',
    primaryHover: '#0e7490',
    primaryRgb: '8, 145, 178',
    secondary: '#22d3ee',
    secondaryRgb: '34, 211, 238',
    headerGradient: 'linear-gradient(135deg, #083344 0%, #0e7490 50%, #06b6d4 100%)',
    lanyardGradient: 'linear-gradient(90deg, #083344, #0e7490, #0891b2, #0e7490, #083344)',
  },
  {
    id: 'emerald',
    name: 'Emerald Heritage',
    tag: 'Cambridge Green',
    primary: '#059669',
    primaryHover: '#047857',
    primaryRgb: '5, 150, 105',
    secondary: '#10b981',
    secondaryRgb: '16, 185, 129',
    headerGradient: 'linear-gradient(135deg, #064e3b 0%, #047857 50%, #10b981 100%)',
    lanyardGradient: 'linear-gradient(90deg, #064e3b, #047857, #059669, #047857, #064e3b)',
  },
  {
    id: 'crimson',
    name: 'Imperial Crimson',
    tag: 'Ruby & Amber Crest',
    primary: '#e11d48',
    primaryHover: '#be123c',
    primaryRgb: '225, 29, 72',
    secondary: '#f59e0b',
    secondaryRgb: '245, 158, 11',
    headerGradient: 'linear-gradient(135deg, #4c0519 0%, #9f1239 50%, #e11d48 100%)',
    lanyardGradient: 'linear-gradient(90deg, #4c0519, #881337, #e11d48, #881337, #4c0519)',
  },
  {
    id: 'obsidian',
    name: 'VIP Black & Gold',
    tag: 'Executive Gold',
    primary: '#d97706',
    primaryHover: '#b45309',
    primaryRgb: '217, 119, 6',
    secondary: '#fbbf24',
    secondaryRgb: '251, 191, 36',
    headerGradient: 'linear-gradient(135deg, #09090b 0%, #18181b 50%, #78350f 100%)',
    lanyardGradient: 'linear-gradient(90deg, #09090b, #27272a, #d97706, #27272a, #09090b)',
  },
  {
    id: 'violet',
    name: 'Royal Amethyst',
    tag: 'Plum & Orchid',
    primary: '#7c3aed',
    primaryHover: '#6d28d9',
    primaryRgb: '124, 58, 237',
    secondary: '#ec4899',
    secondaryRgb: '236, 72, 153',
    headerGradient: 'linear-gradient(135deg, #2e1065 0%, #5b21b6 50%, #9333ea 100%)',
    lanyardGradient: 'linear-gradient(90deg, #2e1065, #5b21b6, #7c3aed, #5b21b6, #2e1065)',
  },
];

const ThemeContext = createContext(null);

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    try {
      const savedTheme = localStorage.getItem('app_theme');
      if (savedTheme === 'light' || savedTheme === 'dark') {
        return savedTheme;
      }
    } catch (e) {
      console.warn('Could not read theme from localStorage', e);
    }
    return 'light';
  });

  const [colorTheme, setColorThemeState] = useState(() => {
    try {
      const savedColor = localStorage.getItem('app_color_theme');
      if (ID_CARD_COLOR_THEMES.some((t) => t.id === savedColor)) {
        return savedColor;
      }
    } catch (e) {
      console.warn('Could not read color theme from localStorage', e);
    }
    return 'navy';
  });

  useEffect(() => {
    try {
      document.documentElement.setAttribute('data-theme', theme);
      if (document.body) {
        document.body.setAttribute('data-theme', theme);
      }
      localStorage.setItem('app_theme', theme);
    } catch (e) {
      console.warn('Could not save theme to localStorage', e);
    }
  }, [theme]);

  useEffect(() => {
    const palette =
      ID_CARD_COLOR_THEMES.find((t) => t.id === colorTheme) || ID_CARD_COLOR_THEMES[0];
    const targets = [document.documentElement, document.body].filter(Boolean);

    targets.forEach((el) => {
      el.setAttribute('data-color-theme', palette.id);
      el.style.setProperty('--primary', palette.primary);
      el.style.setProperty('--primary-hover', palette.primaryHover);
      el.style.setProperty('--primary-rgb', palette.primaryRgb);
      el.style.setProperty('--accent-cyan', palette.secondary);
      el.style.setProperty('--accent-secondary', palette.secondary);
      el.style.setProperty('--secondary-rgb', palette.secondaryRgb);
      el.style.setProperty(
        '--primary-light',
        `rgba(${palette.primaryRgb}, ${theme === 'light' ? '0.09' : '0.16'})`
      );
      el.style.setProperty('--border-focus', palette.primary);
      el.style.setProperty('--shadow-glow', `0 0 20px rgba(${palette.primaryRgb}, 0.22)`);
      el.style.setProperty('--id-header-gradient', palette.headerGradient);
      el.style.setProperty('--id-lanyard-gradient', palette.lanyardGradient);
    });

    try {
      localStorage.setItem('app_color_theme', palette.id);
    } catch (e) {
      console.warn('Could not save color theme to localStorage', e);
    }
  }, [colorTheme, theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const setExplicitTheme = (newTheme) => {
    if (newTheme === 'dark' || newTheme === 'light') {
      setTheme(newTheme);
    }
  };

  const setColorTheme = (newColorTheme) => {
    if (ID_CARD_COLOR_THEMES.some((t) => t.id === newColorTheme)) {
      setColorThemeState(newColorTheme);
    }
  };

  const activeColorPalette =
    ID_CARD_COLOR_THEMES.find((t) => t.id === colorTheme) || ID_CARD_COLOR_THEMES[0];

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark: theme === 'dark',
        toggleTheme,
        setTheme: setExplicitTheme,
        colorTheme,
        setColorTheme,
        activeColorPalette,
        colorThemes: ID_CARD_COLOR_THEMES,
      }}
    >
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
