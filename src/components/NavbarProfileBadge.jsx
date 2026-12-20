import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  ChevronDown,
  ShieldCheck,
  Mail,
  Phone,
  Building2,
  IdCard,
  User,
  Briefcase,
} from 'lucide-react';

export const NavbarProfileBadge = ({ className = '' }) => {
  const { user, role } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };

    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  if (!user) return null;

  let defaultRoleLabel = 'Operator';
  if (role === 'admin') defaultRoleLabel = 'Super Admin';
  else if (role === 'school') defaultRoleLabel = 'School Admin';
  else if (role === 'teacher') defaultRoleLabel = 'Teacher';

  const roleBadgeLabel =
    role === 'teacher'
      ? (user?.designation || '').trim() || (user?.display_role || '').trim() || defaultRoleLabel
      : (user?.display_role || '').trim() || defaultRoleLabel;

  const fullName = [user?.first_name, user?.last_name].filter(Boolean).join(' ').trim();
  const displayName =
    role === 'school'
      ? fullName || user?.principal_name || user?.school_name || user?.username || 'School Admin'
      : fullName || user?.username || 'User';

  const avatarSrc =
    role === 'school'
      ? user?.avatar || user?.school_logo || null
      : role === 'teacher'
      ? user?.avatar || user?.teacher_photo || null
      : user?.avatar || null;

  const infoRows = [];
  if (role === 'admin') {
    if (user?.email) infoRows.push({ icon: Mail, label: 'Email', value: user.email });
    if (user?.phone) infoRows.push({ icon: Phone, label: 'Phone', value: user.phone });
  } else if (role === 'school') {
    if (user?.school_name) infoRows.push({ icon: Building2, label: 'School', value: user.school_name });
    if (user?.school_code) infoRows.push({ icon: IdCard, label: 'School Code', value: user.school_code });
    if (user?.principal_name) infoRows.push({ icon: User, label: 'Principal', value: user.principal_name });
    if (user?.school_email || user?.email) {
      infoRows.push({ icon: Mail, label: 'Email', value: user.school_email || user.email });
    }
    if (user?.school_phone || user?.phone) {
      infoRows.push({ icon: Phone, label: 'Phone', value: user.school_phone || user.phone });
    }
  } else if (role === 'teacher') {
    if (user?.school_name) infoRows.push({ icon: Building2, label: 'School', value: user.school_name });
    if (user?.employee_id) infoRows.push({ icon: IdCard, label: 'Employee ID', value: user.employee_id });
    if (user?.designation) infoRows.push({ icon: Briefcase, label: 'Designation', value: user.designation });
    if (user?.teacher_phone || user?.phone) {
      infoRows.push({ icon: Phone, label: 'Phone', value: user.teacher_phone || user.phone });
    }
    if (user?.email) infoRows.push({ icon: Mail, label: 'Email', value: user.email });
  }

  const initialLetter = (displayName || 'U').charAt(0).toUpperCase();

  return (
    <div ref={containerRef} className={`navbar-profile-slot ${className}`.trim()}>
      <button
        type="button"
        className={`navbar-identity-badge navbar-profile-trigger ${open ? 'is-open' : ''}`}
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="true"
        title={`${displayName} (${roleBadgeLabel})`}
      >
        <div className="navbar-avatar-wrap">
          {avatarSrc ? (
            <div
              className="navbar-avatar-letter"
              style={{
                padding: 0,
                overflow: 'hidden',
                background: role === 'school' && !user?.avatar ? '#ffffff' : 'transparent',
              }}
            >
              <img
                src={avatarSrc}
                alt={displayName}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: role === 'school' && !user?.avatar ? 'contain' : 'cover',
                  borderRadius: '50%',
                }}
              />
            </div>
          ) : (
            <div className="navbar-avatar-letter">{initialLetter}</div>
          )}
          <span className="navbar-avatar-pulse" />
        </div>

        <div className="navbar-user-details">
          <div className="navbar-user-name">{displayName}</div>
          <div className="navbar-user-role-row">
            <span className="navbar-role-pill">{roleBadgeLabel}</span>
          </div>
        </div>

        <ChevronDown
          size={14}
          className={`navbar-profile-chevron ${open ? 'rotated' : ''}`}
        />
      </button>

      {open && (
        <div className="navbar-profile-popover" role="dialog" aria-label="Logged in user profile">
          <div className="navbar-profile-popover-header">
            <div className="navbar-avatar-wrap">
              {avatarSrc ? (
                <div
                  className="navbar-profile-popover-avatar"
                  style={{
                    background: role === 'school' && !user?.avatar ? '#ffffff' : 'transparent',
                  }}
                >
                  <img
                    src={avatarSrc}
                    alt={displayName}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: role === 'school' && !user?.avatar ? 'contain' : 'cover',
                      borderRadius: '50%',
                    }}
                  />
                </div>
              ) : (
                <div className="navbar-profile-popover-avatar">{initialLetter}</div>
              )}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="navbar-profile-popover-name">{displayName}</div>
              <div className="navbar-profile-popover-meta">
                <span className="navbar-role-pill">{roleBadgeLabel}</span>
                {user?.username && (
                  <span className="navbar-profile-popover-username">@{user.username}</span>
                )}
              </div>
            </div>
          </div>

          {infoRows.length > 0 && (
            <div className="navbar-profile-popover-body">
              {infoRows.map((row) => {
                const Icon = row.icon;
                return (
                  <div key={row.label} className="navbar-profile-popover-row">
                    <span className="navbar-profile-row-label">
                      <Icon size={13} />
                      <span>{row.label}</span>
                    </span>
                    <span className="navbar-profile-row-value" title={String(row.value)}>
                      {row.value}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {role === 'admin' && (
            <div className="navbar-profile-popover-footer">
              <button
                type="button"
                className="navbar-profile-manage-btn"
                onClick={() => {
                  setOpen(false);
                  navigate('/admin/profile-security');
                }}
              >
                <ShieldCheck size={14} />
                <span>My Profile &amp; Security</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NavbarProfileBadge;
