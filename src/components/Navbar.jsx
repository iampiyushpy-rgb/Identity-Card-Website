import React from 'react';
import { useAuth } from '../context/AuthContext';
import { ThemeSelector } from './ThemeSelector';
import { Menu, IdCard } from 'lucide-react';

export const Navbar = ({ onToggleMenu, isMenuOpen = false }) => {
  const { user, role, siteLogo } = useAuth();

  let roleBadgeLabel = "Operator";
  if (role === 'admin') roleBadgeLabel = "Super Admin";
  else if (role === 'school') roleBadgeLabel = "School Admin";
  else if (role === 'teacher') roleBadgeLabel = "Teacher";

  const finalRoleLabel = (user?.display_role || '').trim() || roleBadgeLabel;
  const displayName = user?.first_name
    ? `${user.first_name} ${user.last_name || ''}`.trim()
    : user?.username || 'User';

  const showSchoolBrand = (role === 'school' || role === 'teacher') && (user?.school_logo || user?.school_name);

  return (
    <header className="navbar-header">
      {/* Left: Mobile Menu Toggle & School / App Brand */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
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

        {showSchoolBrand ? (
          <div className="navbar-school-brand">
            {user?.school_logo ? (
              <div className="navbar-school-logo-frame">
                <img
                  src={user.school_logo}
                  alt={user.school_name || 'School Logo'}
                  className="navbar-school-logo-img"
                />
              </div>
            ) : (
              <div
                style={{
                  width: '30px',
                  height: '30px',
                  borderRadius: '8px',
                  background: siteLogo
                    ? '#ffffff'
                    : 'linear-gradient(135deg, var(--primary), var(--accent-secondary, #06b6d4))',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fff',
                  flexShrink: 0,
                  overflow: 'hidden',
                  padding: siteLogo ? '2px' : 0,
                }}
              >
                {siteLogo ? (
                  <img src={siteLogo} alt="Website Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                ) : (
                  <IdCard size={16} />
                )}
              </div>
            )}
            {user?.school_name && (
              <span className="navbar-school-name" title={user.school_name}>
                {user.school_name}
              </span>
            )}
          </div>
        ) : siteLogo ? (
          <div className="navbar-school-brand">
            <div className="navbar-school-logo-frame">
              <img
                src={siteLogo}
                alt="TechRavisha Logo"
                className="navbar-school-logo-img"
              />
            </div>
            <span className="navbar-school-name">
              Tech<span style={{ color: 'var(--accent-secondary, #06b6d4)' }}>Ravisha</span>
            </span>
          </div>
        ) : (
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
        )}
      </div>

      {/* Right: Theme Selector & User Profile */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <ThemeSelector />

        {/* User Identity Chip */}
        <div className="navbar-identity-badge">
          <div className="navbar-avatar-wrap">
            {user?.avatar ? (
              <div className="navbar-avatar-letter" style={{ padding: 0, overflow: 'hidden', background: 'transparent' }}>
                <img
                  src={user.avatar}
                  alt={displayName}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                />
              </div>
            ) : (
              <div className="navbar-avatar-letter">
                {displayName.charAt(0).toUpperCase() || 'U'}
              </div>
            )}
            <span className="navbar-avatar-pulse" />
          </div>
          <div className="navbar-user-details">
            <div className="navbar-user-name">
              {displayName}
            </div>
            <div className="navbar-user-role-row">
              <span className="navbar-role-pill">{finalRoleLabel}</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
