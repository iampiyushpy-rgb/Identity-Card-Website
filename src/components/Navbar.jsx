import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { LogOut, Menu, Moon, Sun, IdCard } from 'lucide-react';

export const Navbar = ({ onToggleMenu }) => {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  return (
    <header className="navbar-header">
      {/* Left: Mobile Menu Toggle & Brand for Mobile View */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <button
          className="navbar-menu-btn"
          onClick={onToggleMenu}
          title="Open Menu"
          aria-label="Toggle navigation menu"
        >
          <Menu size={20} />
        </button>

        {/* Mobile-only brand badge */}
        <div className="navbar-brand-mobile">
          <div
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #4f46e5, #06b6d4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              flexShrink: 0,
            }}
          >
            <IdCard size={16} />
          </div>
          <span>Tech<span style={{ color: '#06b6d4' }}>Ravisha</span></span>
        </div>
      </div>

      {/* Right: Theme Toggle, User Profile & Logout */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        {/* Theme Mode Toggle Button */}
        <button
          type="button"
          className="theme-mode-toggle"
          onClick={toggleTheme}
          title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
          aria-label="Toggle theme mode"
        >
          <span className="theme-toggle-icon-wrap">
            {isDark ? (
              <Sun size={17} className="theme-icon sun-icon" />
            ) : (
              <Moon size={17} className="theme-icon moon-icon" />
            )}
          </span>
        </button>

        {/* User Info Avatar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #4f46e5, #06b6d4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontWeight: '700',
              fontSize: '0.85rem',
              flexShrink: 0,
            }}
            title={user?.username}
          >
            {user?.username?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="navbar-user-details">
            <div style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-primary)', lineHeight: 1.2 }}>
              {user?.first_name ? `${user.first_name} ${user.last_name || ''}` : user?.username}
            </div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
              {user?.email || user?.username}
            </div>
          </div>
        </div>

        {/* Sign Out Button */}
        <button
          onClick={logout}
          className="btn btn-secondary btn-sm"
          title="Sign Out"
          style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.4rem 0.75rem' }}
          aria-label="Logout"
        >
          <LogOut size={15} />
          <span className="logout-btn-text" style={{ fontSize: '0.8rem' }}>Logout</span>
        </button>
      </div>
    </header>
  );
};

export default Navbar;
