import React, { useRef, useState, useEffect, useMemo } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ThemeSelector } from './ThemeSelector';
import { adminApi } from '../api/adminApi';
import { schoolApi } from '../api/schoolApi';
import { teacherApi } from '../api/teacherApi';
import {
  LayoutDashboard,
  Building2,
  Users,
  CreditCard,
  ShieldCheck,
  GraduationCap,
  Layers,
  UserCheck,
  RefreshCw,
  IdCard,
  Menu,
  X,
  LogOut,
} from 'lucide-react';

export const Sidebar = ({ isOpen = false, onClose, expanded = false, onToggleExpand }) => {
  const { user, role, siteLogo, logout } = useAuth();
  const location = useLocation();
  const listRef = useRef(null);
  const itemRefs = useRef({});
  const [notchTop, setNotchTop] = useState(null);

  const links = useMemo(() => {
    const adminLinks = [
      { name: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
      { name: 'Schools Directory', path: '/admin/schools', icon: Building2 },
      { name: 'Payment History', path: '/admin/payments', icon: CreditCard },
      { name: 'Profile & Security', path: '/admin/profile-security', icon: ShieldCheck },
    ];

    const schoolLinks = [
      { name: 'Dashboard', path: '/school/dashboard', icon: LayoutDashboard },
      { name: 'Students', path: '/school/students', icon: GraduationCap },
      { name: 'Teacher Profiles', path: '/school/teachers', icon: UserCheck },
      { name: 'Classes & Sections', path: '/school/classes', icon: Layers },
      { name: 'Session Change', path: '/school/session-change', icon: RefreshCw },
      { name: 'Payment History', path: '/school/payments', icon: CreditCard },
    ];

    const teacherLinks = [
      { name: 'Students List', path: '/teacher/students', icon: Users },
    ];

    if (role === 'admin') return adminLinks;
    if (role === 'school') return schoolLinks;
    if (role === 'teacher') return teacherLinks;
    return [];
  }, [role]);

  const activeLink = useMemo(
    () =>
      links.find(
        (l) => location.pathname === l.path || location.pathname.startsWith(`${l.path}/`)
      ) || links[0],
    [links, location.pathname]
  );

  useEffect(() => {
    if (!activeLink || !listRef.current) return;
    const el = itemRefs.current[activeLink.path];
    if (el) {
      setNotchTop(el.offsetTop + el.offsetHeight / 2);
    }
  }, [activeLink, expanded, isOpen, links.length]);

  const prefetchRouteData = (path) => {
    try {
      if (path === '/admin/dashboard') adminApi.getStats().catch(() => {});
      else if (path === '/admin/schools') adminApi.getSchools().catch(() => {});
      else if (path === '/admin/payments') {
        adminApi.getPaymentSummary().catch(() => {});
        adminApi.getSchools().catch(() => {});
      } else if (path === '/school/dashboard') {
        schoolApi.getStudents().catch(() => {});
        schoolApi.getClasses().catch(() => {});
      } else if (path === '/school/students') {
        schoolApi.getStudents().catch(() => {});
        schoolApi.getClasses().catch(() => {});
      } else if (path === '/school/classes') {
        schoolApi.getClasses().catch(() => {});
        schoolApi.getSections().catch(() => {});
      } else if (path === '/school/teachers') {
        schoolApi.getTeachers().catch(() => {});
      } else if (path === '/school/payments') {
        schoolApi.getPayments().catch(() => {});
      } else if (path === '/teacher/students') {
        teacherApi.getStudents().catch(() => {});
      }
    } catch {
      // ignore prefetch errors
    }
  };

  return (
    <aside
      className={`sidebar-container pill-sidebar ${expanded ? 'pill-expanded' : 'pill-collapsed'} ${
        isOpen ? 'sidebar-open' : ''
      }`}
      aria-label="Sidebar Navigation"
    >
      {/* Top Floating Pill Capsule: Toggle + Navigation */}
      <div className="pill-top-dock">
        <div className="pill-top-bg" aria-hidden="true" />

        {/* Top Menu / Brand Toggle */}
        <div className="pill-sidebar-top">
          <button
            type="button"
            className="pill-menu-btn"
            onClick={onToggleExpand}
            title={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
            aria-label={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            <Menu size={20} />
          </button>

          {(expanded || isOpen) && (
            <div className="pill-brand-label">
              {(role === 'school' || role === 'teacher') && user?.school_logo ? (
                <>
                  <div
                    className="pill-brand-icon"
                    style={{ background: '#ffffff', padding: '2px', overflow: 'hidden', border: '1px solid var(--border-color)' }}
                  >
                    <img
                      src={user.school_logo}
                      alt={user?.school_name || 'School Logo'}
                      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                    />
                  </div>
                  <span
                    className="pill-brand-text"
                    title={user?.school_name || 'School Portal'}
                    style={{ overflow: 'hidden', textOverflow: 'ellipsis', fontSize: '0.88rem' }}
                  >
                    {user?.school_name || 'School Portal'}
                  </span>
                </>
              ) : (
                <>
                  {siteLogo ? (
                    <div
                      className="pill-brand-icon"
                      style={{ background: '#ffffff', padding: '2px', overflow: 'hidden', border: '1px solid var(--border-color)' }}
                    >
                      <img
                        src={siteLogo}
                        alt="TechRavisha Logo"
                        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                      />
                    </div>
                  ) : (
                    <div className="pill-brand-icon">
                      <IdCard size={16} />
                    </div>
                  )}
                  <span className="pill-brand-text">
                    Tech<span style={{ color: '#00BFA6' }}>Ravisha</span>
                  </span>
                </>
              )}
            </div>
          )}

          <button
            type="button"
            className="sidebar-close-btn pill-mobile-close"
            onClick={onClose}
            title="Close Navigation"
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation Links with Floating Curved Active Notch */}
        <nav className="pill-sidebar-nav">
          <div className="pill-nav-list" ref={listRef}>
            {/* Curved Outward Bulge Indicator (visible in slim pill mode) */}
            {!expanded && !isOpen && notchTop !== null && (
              <div
                className="pill-active-bump"
                style={{ transform: `translateY(${notchTop - 48}px)` }}
                aria-hidden="true"
              >
                <svg viewBox="0 0 36 96" width="36" height="96">
                  <path
                    d="M0,0 C0,22 30,22 30,48 C30,74 0,74 0,96 Z"
                    className="pill-bump-fill"
                  />
                  <path
                    d="M0,0 C0,22 30,22 30,48 C30,74 0,74 0,96"
                    fill="none"
                    className="pill-bump-stroke"
                    strokeWidth="1.2"
                  />
                </svg>
              </div>
            )}

            {links.map((link) => {
              const Icon = link.icon;
              return (
                <NavLink
                  key={link.path}
                  to={link.path}
                  ref={(node) => {
                    if (node) itemRefs.current[link.path] = node;
                  }}
                  onClick={onClose}
                  onMouseEnter={() => prefetchRouteData(link.path)}
                  onFocus={() => prefetchRouteData(link.path)}
                  title={link.name}
                  className={({ isActive }) => `pill-nav-link ${isActive ? 'active' : ''}`}
                >
                  <span className="pill-nav-icon-circle">
                    <Icon size={19} strokeWidth={2} />
                  </span>
                  <span className="pill-nav-text">{link.name}</span>
                </NavLink>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Bottom Floating Pill Capsule: Logout + Day/Night Theme Toggle */}
      <div className="pill-bottom-dock">
        <div className="pill-sidebar-footer">
          <button
            type="button"
            className="pill-logout-btn"
            onClick={logout}
            title="Logout"
            aria-label="Logout"
          >
            <span className="pill-logout-icon">
              <LogOut size={18} />
            </span>
            {(expanded || isOpen) && <span className="pill-footer-label">Logout</span>}
          </button>

          <div className="pill-theme-slot">
            <ThemeSelector />
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
