import React, { useState, useRef, useEffect } from 'react';
import { Palette, Sun, Moon, Check } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export const ThemeSelector = () => {
  const {
    isDark,
    setTheme,
    colorTheme,
    setColorTheme,
    activeColorPalette,
    colorThemes,
  } = useTheme();

  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  return (
    <div className="theme-selector-wrapper" ref={containerRef}>
      {/* ID Card Color Palette Trigger */}
      <button
        type="button"
        className={`theme-mode-toggle theme-palette-btn ${isOpen ? 'open' : ''}`}
        onClick={() => setIsOpen((prev) => !prev)}
        title={`ID Card Color Theme: ${activeColorPalette.name}`}
        aria-label="Choose ID card color theme"
        aria-expanded={isOpen}
      >
        <Palette size={17} style={{ color: activeColorPalette.primary }} />
        <span
          className="theme-palette-dot"
          style={{
            background: `linear-gradient(135deg, ${activeColorPalette.primary}, ${activeColorPalette.secondary})`,
          }}
        />
      </button>

      {/* ID Card Color Combination Popover */}
      {isOpen && (
        <div className="theme-picker-popover" role="dialog" aria-label="ID Card Theme Picker">
          <div className="theme-picker-header">
            <div>
              <div className="theme-picker-title">ID Card Color Theme</div>
              <div className="theme-picker-subtitle">Customize website palette</div>
            </div>

            <div className="theme-mode-pills">
              <button
                type="button"
                className={`theme-mode-pill ${!isDark ? 'active' : ''}`}
                onClick={() => setTheme('light')}
              >
                <Sun size={12} /> Light
              </button>
              <button
                type="button"
                className={`theme-mode-pill ${isDark ? 'active' : ''}`}
                onClick={() => setTheme('dark')}
              >
                <Moon size={12} /> Dark
              </button>
            </div>
          </div>

          <div className="theme-swatches-grid">
            {colorThemes.map((item) => {
              const isSelected = item.id === colorTheme;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`theme-swatch-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => setColorTheme(item.id)}
                >
                  <div
                    className="theme-swatch-card-header"
                    style={{ background: item.headerGradient }}
                  >
                    <span className="theme-swatch-card-chip" />
                    {isSelected && (
                      <span className="theme-swatch-check">
                        <Check size={11} />
                      </span>
                    )}
                  </div>
                  <div className="theme-swatch-card-body">
                    <span className="theme-swatch-name">{item.name}</span>
                    <span className="theme-swatch-dots">
                      <span
                        className="theme-swatch-dot"
                        style={{ background: item.primary }}
                      />
                      <span
                        className="theme-swatch-dot"
                        style={{ background: item.secondary }}
                      />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default ThemeSelector;

