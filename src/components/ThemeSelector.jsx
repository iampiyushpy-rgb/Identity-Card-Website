import React from 'react';
import { useTheme } from '../context/ThemeContext';

export const ThemeSelector = () => {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Switch to Day Mode' : 'Switch to Night Mode'}
      title={isDark ? 'Night Mode (Click for Day Mode)' : 'Day Mode (Click for Night Mode)'}
      onClick={toggleTheme}
      className={`daynight-toggle ${isDark ? 'is-night' : 'is-day'}`}
    >
      {/* Animated Sky Backdrop Layers */}
      <span className="daynight-sky-day" aria-hidden="true" />
      <span className="daynight-sky-night" aria-hidden="true" />

      {/* Day Mode Elements: Right Sun + Flying Birds */}
      <span className="daynight-day-celestials" aria-hidden="true">
        <span className="daynight-day-sun" />
        <svg className="daynight-bird daynight-bird-1" viewBox="0 0 16 10" width="10" height="7" fill="none">
          <path d="M1 7C3.5 3 6.5 3 8 6C9.5 3 12.5 3 15 7" stroke="#ffffff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <svg className="daynight-bird daynight-bird-2" viewBox="0 0 16 10" width="8" height="5" fill="none">
          <path d="M1 7C3.5 3 6.5 3 8 6C9.5 3 12.5 3 15 7" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <svg className="daynight-bird daynight-bird-3" viewBox="0 0 16 10" width="7" height="5" fill="none">
          <path d="M1 7C3.5 3 6.5 3 8 6C9.5 3 12.5 3 15 7" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>

      {/* Night Mode Elements: Left Crescent Moon + Twinkling Stars */}
      <span className="daynight-night-celestials" aria-hidden="true">
        <svg
          className="daynight-crescent"
          viewBox="0 0 24 24"
          width="15"
          height="15"
          fill="none"
        >
          <path
            d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8.001 8.001 0 1 0 10 10z"
            fill="#FDE047"
          />
        </svg>
        <span className="daynight-star daynight-star-1" />
        <span className="daynight-star daynight-star-2" />
        <span className="daynight-star daynight-star-3" />
        <span className="daynight-star daynight-star-4" />
      </span>

      {/* Floating Mid-Sky Cloud (visible especially in Night Mode, drifts smoothly) */}
      <svg
        className="daynight-mid-cloud"
        viewBox="0 0 48 18"
        width="30"
        height="11"
        aria-hidden="true"
      >
        <path
          d="M8 16h31c3.5 0 6-2 6-4.5S42.5 7 39.5 7c-.6-3.2-3.7-5.5-7.5-5.5-2.7 0-5.1 1.2-6.5 3.1-1-.6-2.2-1-3.5-1-3.3 0-6 2.3-6.5 5.2-.7-.2-1.4-.3-2.2-.3C9.6 8.5 7 10.6 7 13c0 1.7 1.3 3 1 3z"
          fill="#E0EEFF"
        />
      </svg>

      {/* Layered Cartoon Horizon Clouds */}
      <span className="daynight-clouds" aria-hidden="true">
        <svg
          className="daynight-clouds-svg daynight-clouds-back"
          viewBox="0 0 140 42"
          preserveAspectRatio="none"
        >
          <path
            d="M0 42V26c5-7 14-8 20-3 5-10 19-12 28-4 7-7 19-6 25 2 6-8 20-9 28-2 6-6 17-5 23 2 5-4 12-3 16 3v18H0z"
            fill="#93C5FD"
          />
        </svg>
        <svg
          className="daynight-clouds-svg daynight-clouds-front"
          viewBox="0 0 140 36"
          preserveAspectRatio="none"
        >
          <path
            d="M0 36V26c6-6 16-6 22 0 6-9 19-10 27-2 7-6 18-5 24 3 7-7 19-8 26-1 6-5 15-4 21 2 6-4 14-3 20 2v6H0z"
            fill="#FFFFFF"
          />
        </svg>
      </span>

      {/* Pure Glowing White Orb Thumb (Left in Day -> Right in Night) */}
      <span className="daynight-thumb" aria-hidden="true" />
    </button>
  );
};

export default ThemeSelector;

