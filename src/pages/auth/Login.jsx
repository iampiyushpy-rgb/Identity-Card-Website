import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ThemeSelector } from '../../components/ThemeSelector';
import { LoginHeroScene } from '../../components/LoginHeroScene';
import {
  IdCard,
  AlertCircle,
  Eye,
  EyeOff,
  CheckCircle2,
  LogOut,
} from 'lucide-react';

export const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, logout, user, isAuthenticated, siteLogo } = useAuth();
  const navigate = useNavigate();

  const getDashboardPath = (userRole) => {
    if (userRole === 'admin') return '/admin/dashboard';
    if (userRole === 'school') return '/school/dashboard';
    if (userRole === 'teacher') return '/teacher/students';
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

  return (
    <div className="split-login-shell">
      <div className="login-top-bar">
        <ThemeSelector />
      </div>

      <div className="split-login-card">
        <div className="split-login-glow-tr" aria-hidden="true" />
        <div className="split-login-glow-bl" aria-hidden="true" />

        {/* Left Blue Illustration & Animated Storyboard Panel */}
        <div className="split-login-hero">
          <div className="split-hero-copy">
            <h2 className="split-hero-heading">
              Simplify
              <br />
              management with
              <br />
              our dashboard
            </h2>
            <p className="split-hero-subtext">
              Manage schools, students &amp; smart ID cards effortlessly with TechRavisha
            </p>
          </div>

          <LoginHeroScene />
        </div>

        {/* Right Clean Login Form Panel */}
        <div className="split-login-form-pane">
          <div className="split-login-form-inner">
            <div className="split-brand-row">
              <div
                className="split-brand-badge"
                style={siteLogo ? { background: '#ffffff', padding: '3px', overflow: 'hidden' } : undefined}
              >
                {siteLogo ? (
                  <img
                    src={siteLogo}
                    alt="TechRavisha Logo"
                    style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                  />
                ) : (
                  <IdCard size={20} />
                )}
              </div>
              <span className="split-brand-name">TechRavisha</span>
            </div>

            <div className="split-form-heading">
              <h1 className="split-welcome-title">Welcome Back</h1>
              <p className="split-welcome-subtitle">Please login to your account</p>
            </div>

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

            {error && (
              <div className="login-error-banner" role="alert">
                <AlertCircle size={16} style={{ flexShrink: 0 }} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="split-login-form">
              <div className="split-field">
                <input
                  id="login-username"
                  type="text"
                  className="split-input"
                  placeholder="Username or Email"
                  aria-label="Username or Email"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (error) setError('');
                  }}
                  autoComplete="username"
                  required
                />
              </div>

              <div className="split-field">
                <div className="split-input-wrap">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    className="split-input split-input-password"
                    placeholder="Password"
                    aria-label="Password"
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
                    className="split-password-toggle"
                    title={showPassword ? 'Hide password' : 'Show password'}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="split-submit-btn"
                disabled={loading}
              >
                {loading ? 'Signing in...' : 'Login'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
