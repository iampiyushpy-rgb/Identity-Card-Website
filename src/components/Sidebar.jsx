import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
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
  X,
} from 'lucide-react';

export const Sidebar = ({ isOpen = false, onClose }) => {
  const { role } = useAuth();

  const adminLinks = [
    { name: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Schools Directory', path: '/admin/schools', icon: Building2 },
    { name: 'Payment History', path: '/admin/payments', icon: CreditCard },
    { name: 'Profile & Security', path: '/admin/profile-security', icon: ShieldCheck },
  ];

  const schoolLinks = [
    { name: 'Dashboard', path: '/school/dashboard', icon: LayoutDashboard },
    { name: 'Students', path: '/school/students', icon: GraduationCap },
    { name: 'Classes & Sections', path: '/school/classes', icon: Layers },
    { name: 'Session Change', path: '/school/session-change', icon: RefreshCw },
    { name: 'Teacher Profiles', path: '/school/teachers', icon: UserCheck },
    { name: 'Payment History', path: '/school/payments', icon: CreditCard },
  ];

  const teacherLinks = [
    { name: 'Dashboard', path: '/teacher/dashboard', icon: LayoutDashboard },
    { name: 'Students List', path: '/teacher/students', icon: Users },
  ];

  let links = [];
  if (role === 'admin') links = adminLinks;
  else if (role === 'school') links = schoolLinks;
  else if (role === 'teacher') links = teacherLinks;

  return (
    <aside
      className={`sidebar-container ${isOpen ? 'sidebar-open' : ''}`}
      aria-label="Sidebar Navigation"
    >
      {/* Brand Header & Mobile Close */}
      <div className="sidebar-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, var(--primary), var(--accent-secondary, #06b6d4))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              boxShadow: '0 4px 12px rgba(var(--primary-rgb, 79, 70, 229), 0.4)',
              position: 'relative',
              flexShrink: 0,
            }}
          >
            <IdCard size={20} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: '800', fontSize: '1.1rem', letterSpacing: '-0.02em', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              Tech<span style={{ color: 'var(--accent-secondary, #06b6d4)' }}>Ravisha</span>
            </div>
            <div style={{ fontSize: '0.625rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: '700' }}>
              Smart ID Card Suite
            </div>
          </div>
        </div>

        {/* Close Button for Mobile Drawer */}
        <button
          type="button"
          className="sidebar-close-btn"
          onClick={onClose}
          title="Close Navigation"
          aria-label="Close navigation"
        >
          <X size={18} />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="sidebar-nav">
        <div style={{ fontSize: '0.72rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', marginBottom: '0.75rem', paddingLeft: '0.75rem' }}>
          Console Navigation
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.path}
                to={link.path}
                onClick={onClose}
                className={({ isActive }) => `sidebar-nav-link ${isActive ? 'active' : ''}`}
              >
                <Icon size={18} />
                <span>{link.name}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </aside>
  );
};

export default Sidebar;
