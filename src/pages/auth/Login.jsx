import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ThemeSelector } from '../../components/ThemeSelector';
import {
  IdCard,
  ShieldCheck,
  School,
  BookOpen,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
  CheckCircle2,
  LogOut,
  User,
  Lock,
} from 'lucide-react';

export const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [authenticatingRole, setAuthenticatingRole] = useState(null);

  const { login, logout, user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const getDashboardPath = (userRole) => {
    if (userRole === 'admin') return '/admin/dashboard';
    if (userRole === 'school') return '/school/dashboard';
    if (userRole === 'teacher') return '/teacher/dashboard';
    return '/';
  };

  const executeLogin = async (u, p) => {
    if (!u || !p) {
      setError('Please enter both username and password.');
      return;
    }
    setError('');
    setLoading(true);

    const res = await login(u, p);
    setLoading(false);
    setAuthenticatingRole(null);

    if (res.success) {
      const destination = getDashboardPath(res.user?.role);
      navigate(destination, { replace: true });
    } else {
      setError(res.error || 'Authentication failed. Please verify credentials.');
    }
  };

  const handleFormSubmit = async (e) => {
    e?.preventDefault();
    await executeLogin(username, password);
  };

  const handleQuickKeycardLogin = async (roleName, u, p) => {
    setUsername(u);
    setPassword(p);
    setAuthenticatingRole(roleName);
    await executeLogin(u, p);
  };

  const keycards = [
    {
      role: 'admin',
      title: 'Super Admin',
      username: 'admin',
      password: 'admin123',
      icon: ShieldCheck,
      variant: 'admin',
    },
    {
      role: 'school',
      title: 'School Admin',
      username: 'school_sch001',
      password: 'school123',
      icon: School,
      variant: 'school',
    },
    {
      role: 'teacher',
      title: 'Teacher',
      username: 'teacher_sarah',
      password: 'teacher123',
      icon: BookOpen,
      variant: 'teacher',
    },
  ];

  return (
    <div className="id-theme-bg id-login-shell">
      {/* Top-Right ID Card Theme & Mode Controls */}
      <div className="login-top-bar">
        <ThemeSelector />
      </div>

      <div className="id-login-wrapper">
        {/* Physical Lanyard & Brushed Metal Clasp */}
        <div className="id-lanyard-assembly" aria-hidden="true">
          <div className="lanyard-strap" />
          <div className="metallic-clip">
            <div className="metallic-clip-pin" />
          </div>
        </div>

        {/* Premium Laminated PVC Smart ID Access Card */}
        <div className="id-pass-card">
          {/* Card Header Strip with Punch Slot */}
          <div className="id-pass-header">
            <div className="id-pass-punch-slot" aria-hidden="true" />

            <div className="id-pass-header-row">
              <div className="id-pass-brand">
                <div className="id-pass-brand-logo">
                  <IdCard size={18} />
                </div>
                <div className="id-pass-brand-text">
                  <div className="id-pass-brand-title">
                    Tech<span className="id-pass-brand-accent">Ravisha</span>
                  </div>
                  <div className="id-pass-brand-sub">Identity &amp; Access Pass</div>
                </div>
              </div>
            </div>
          </div>

          {/* Card Interior Content */}
          <div className="id-pass-body">
            {/* Active Session Banner if already logged in */}
            {isAuthenticated && user && (
              <div className="id-pass-session-banner">
                <div className="id-pass-session-info">
                  <CheckCircle2 size={15} className="id-pass-session-icon" />
                  <span>
                    Active: <strong>{user.username}</strong> ({user.role})
                  </span>
                </div>
                <div className="id-pass-session-actions">
                  <button
                    type="button"
                    onClick={() => navigate(getDashboardPath(user.role))}
                    className="btn btn-primary btn-sm"
                  >
                    Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={logout}
                    className="btn btn-secondary btn-sm"
                    title="Sign Out"
                    aria-label="Sign Out"
                  >
                    <LogOut size={13} />
                  </button>
                </div>
              </div>
            )}

            <div className="id-pass-heading">
              <h1 className="id-pass-title">Access Authorization</h1>
              <p className="id-pass-subtitle">
                Enter your operator credentials or tap an instant keycard
              </p>
            </div>

            {error && (
              <div className="login-error-banner" role="alert">
                <AlertCircle size={16} style={{ flexShrink: 0 }} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="id-pass-form">
              <div className="form-group id-pass-field">
                <label className="id-pass-label" htmlFor="login-username">
                  Operator ID / Username
                </label>
                <div className="login-input-wrap">
                  <User size={16} className="login-input-icon" />
                  <input
                    id="login-username"
                    type="text"
                    className="login-input"
                    placeholder="e.g. admin or school_sch001"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (error) setError('');
                    }}
                    autoComplete="username"
                    required
                  />
                </div>
              </div>

              <div className="form-group id-pass-field">
                <label className="id-pass-label" htmlFor="login-password">
                  Access PIN / Password
                </label>
                <div className="login-input-wrap">
                  <Lock size={16} className="login-input-icon" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    className="login-input"
                    placeholder="Enter password (e.g. admin123)"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError('');
                    }}
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="login-password-toggle"
                    title={showPassword ? 'Hide password' : 'Show password'}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary id-pass-submit-btn"
                disabled={loading}
              >
                {loading && !authenticatingRole ? (
                  'Scanning Credentials...'
                ) : (
                  <>
                    <span>Authorize Pass</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>

            {/* Quick Keycards */}
            <div className="id-keycards-section">
              <div className="id-keycards-header">
                <span className="id-keycards-title">One-Click Instant Keycards</span>
                <span className="id-keycards-hint">Tap to Login</span>
              </div>

              <div className="id-keycards-grid">
                {keycards.map((kc) => {
                  const Icon = kc.icon;
                  const isAuth = authenticatingRole === kc.role;
                  return (
                    <button
                      key={kc.role}
                      type="button"
                      className={`id-keycard id-keycard-${kc.variant} ${isAuth ? 'authenticating' : ''}`}
                      onClick={() => handleQuickKeycardLogin(kc.role, kc.username, kc.password)}
                      disabled={loading}
                    >
                      <span className="id-keycard-strip" aria-hidden="true" />
                      <div className="id-keycard-icon">
                        <Icon size={16} />
                      </div>
                      <div className="id-keycard-meta">
                        <span className="id-keycard-title">{kc.title}</span>
                        <span className="id-keycard-sub">{kc.password}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {authenticatingRole && (
                <div className="login-authenticating-status">
                  Authorizing {authenticatingRole} pass...
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
