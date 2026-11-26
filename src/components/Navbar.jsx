import React from 'react';
import { useAuth } from '../context/AuthContext';
import { ThemeSelector } from './ThemeSelector';
import { LogOut, Menu, IdCard } from 'lucide-react';

export const Navbar = ({ onToggleMenu, isMenuOpen = false }) => {
  const { user, role, logout } = useAuth();

  let roleBadgeLabel = "Operator";
  if (role === 'admin') roleBadgeLabel = "Super Admin";
  else if (role === 'school') roleBadgeLabel = "School Admin";
  else if (role === 'teacher') roleBadgeLabel = "Teacher";

  return (
    <header className="navbar-header">
      {/* Left: Mobile Menu Toggle & Brand for Mobile View */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <button
          type="button"
          className="navbar-menu-btn"
          onClick={onToggleMenu}
          title="Open Menu"
          aria-label="Toggle navigation menu"
          aria-expanded={isMenuOpen}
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
              background: 'linear-gradient(135deg, var(--primary), var(--accent-secondary, #06b6d4))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              flexShrink: 0,
            }}
          >
            <IdCard size={16} />
          </div>
          <span>Tech<span style={{ color: 'var(--accent-secondary, #06b6d4)' }}>Ravisha</span></span>
        </div>
      </div>

      {/* Right: Theme Selector, User Profile & Logout */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <ThemeSelector />

        {/* User Identity Chip */}
        <div className="navbar-identity-badge">
          <div className="navbar-avatar-wrap">
            <div className="navbar-avatar-letter">
              {user?.username?.charAt(0).toUpperCase() || 'U'}
            </div>
            <span className="navbar-avatar-pulse" />
          </div>
          <div className="navbar-user-details">
            <div className="navbar-user-name">
              {user?.first_name ? `${user.first_name} ${user.last_name || ''}` : user?.username}
            </div>
            <div className="navbar-user-role-row">
              <span className="navbar-role-pill">{roleBadgeLabel}</span>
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
