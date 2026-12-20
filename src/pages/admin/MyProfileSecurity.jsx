import React, { useState, useEffect, useRef } from 'react';
import { adminApi } from '../../api/adminApi';
import { useAuth } from '../../context/AuthContext';
import { NavbarProfileBadge } from '../../components/NavbarProfileBadge';
import {
  ShieldCheck,
  KeyRound,
  User,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Copy,
  Check,
  RotateCcw,
  Upload,
  IdCard,
  Image as ImageIcon,
} from 'lucide-react';

const RESET_FIELDS = [
  {
    key: 'new_password',
    label: 'New Password',
    placeholder: 'Minimum 6 characters',
    autoComplete: 'new-password',
  },
  {
    key: 'confirm_password',
    label: 'Confirm New Password',
    placeholder: 'Repeat new password',
    autoComplete: 'new-password',
  },
];

export const MyProfileSecurity = () => {
  const { user, siteLogo, updateUser, updateSiteLogo } = useAuth();

  // Profile Form
  const [profileData, setProfileData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    display_role: '',
  });
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [clearAvatar, setClearAvatar] = useState(false);
  const [siteLogoFile, setSiteLogoFile] = useState(null);
  const [siteLogoPreview, setSiteLogoPreview] = useState('');
  const [clearSiteLogo, setClearSiteLogo] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileError, setProfileError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const avatarInputRef = useRef(null);
  const siteLogoInputRef = useRef(null);
  const blobUrlsRef = useRef({ avatar: null, logo: null });

  const revokeBlobUrl = (key) => {
    const prev = blobUrlsRef.current[key];
    if (prev && prev.startsWith('blob:')) {
      URL.revokeObjectURL(prev);
    }
    blobUrlsRef.current[key] = null;
  };

  useEffect(() => {
    return () => {
      revokeBlobUrl('avatar');
      revokeBlobUrl('logo');
    };
  }, []);

  // Current Username, Current Password & Reset Password State
  const [currentUsername, setCurrentUsername] = useState(user?.username || '');
  const [currentPassword, setCurrentPassword] = useState(user?.current_password || '');
  const [showCurrentPassword, setShowCurrentPassword] = useState(true);
  const [copiedField, setCopiedField] = useState('');
  const [resetData, setResetData] = useState({
    new_password: '',
    confirm_password: '',
  });
  const [showResetFields, setShowResetFields] = useState({
    new_password: false,
    confirm_password: false,
  });
  const [pwdSuccess, setPwdSuccess] = useState('');
  const [pwdError, setPwdError] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const toggleResetVisibility = (field) => {
    setShowResetFields((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  useEffect(() => {
    if (user) {
      setProfileData({
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        email: user.email || '',
        phone: user.phone || '',
        display_role: user.display_role || '',
      });
      if (!avatarFile && !clearAvatar) {
        setAvatarPreview(user.avatar || '');
      }
      if (user.username !== undefined) {
        setCurrentUsername(user.username || '');
      }
      if (user.current_password !== undefined) {
        setCurrentPassword(user.current_password || '');
      }
    }
  }, [user]);

  useEffect(() => {
    if (!siteLogoFile && !clearSiteLogo) {
      setSiteLogoPreview(siteLogo || '');
    }
  }, [siteLogo]);

  useEffect(() => {
    let cancelled = false;
    adminApi
      .getProfile()
      .then((res) => {
        if (!cancelled && res?.data?.id) {
          setCurrentUsername(res.data.username || '');
          setCurrentPassword(res.data.current_password || '');
          updateUser(res.data);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    revokeBlobUrl('avatar');
    const url = URL.createObjectURL(file);
    blobUrlsRef.current.avatar = url;
    setAvatarFile(file);
    setAvatarPreview(url);
    setClearAvatar(false);
    e.target.value = '';
  };

  const handleRemoveAvatar = () => {
    revokeBlobUrl('avatar');
    setAvatarFile(null);
    setAvatarPreview('');
    setClearAvatar(true);
  };

  const handleSiteLogoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    revokeBlobUrl('logo');
    const url = URL.createObjectURL(file);
    blobUrlsRef.current.logo = url;
    setSiteLogoFile(file);
    setSiteLogoPreview(url);
    setClearSiteLogo(false);
    e.target.value = '';
  };

  const handleRemoveSiteLogo = () => {
    revokeBlobUrl('logo');
    setSiteLogoFile(null);
    setSiteLogoPreview('');
    setClearSiteLogo(true);
  };

  const handleCopyText = async (value, fieldKey) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(fieldKey);
      setTimeout(() => setCopiedField((prev) => (prev === fieldKey ? '' : prev)), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileSuccess('');
    setProfileError('');
    setSavingProfile(true);
    try {
      const fd = new FormData();
      fd.append('first_name', profileData.first_name || '');
      fd.append('last_name', profileData.last_name || '');
      fd.append('email', profileData.email || '');
      fd.append('phone', profileData.phone || '');
      fd.append('display_role', profileData.display_role || '');
      if (avatarFile) {
        fd.append('avatar', avatarFile);
      } else if (clearAvatar) {
        fd.append('clear_avatar', 'true');
      }

      const profileRes = await adminApi.updateProfile(fd);

      let updatedSiteLogo = siteLogo;
      if (siteLogoFile || clearSiteLogo) {
        const brandFd = new FormData();
        if (siteLogoFile) {
          brandFd.append('site_logo', siteLogoFile);
        } else if (clearSiteLogo) {
          brandFd.append('clear_logo', 'true');
        }
        const brandRes = await adminApi.updateSiteBranding(brandFd);
        updatedSiteLogo = brandRes?.data?.site_logo || '';
        updateSiteLogo(updatedSiteLogo);
      }

      revokeBlobUrl('avatar');
      revokeBlobUrl('logo');
      setAvatarFile(null);
      setClearAvatar(false);
      setSiteLogoFile(null);
      setClearSiteLogo(false);
      setAvatarPreview(profileRes?.data?.avatar || '');
      setSiteLogoPreview(updatedSiteLogo || '');
      updateUser({ ...profileRes.data, site_logo: updatedSiteLogo || null });
      setProfileSuccess('Profile, role & website branding updated successfully.');
    } catch (err) {
      const d = err.response?.data;
      setProfileError(
        d?.avatar?.[0] ||
          d?.site_logo?.[0] ||
          d?.detail ||
          'Failed to update profile. Please try again.'
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setPwdSuccess('');
    setPwdError('');

    const nextPwd = resetData.new_password.trim();
    if (nextPwd.length < 6) {
      setPwdError('New password must be at least 6 characters long.');
      return;
    }
    if (nextPwd !== resetData.confirm_password.trim()) {
      setPwdError('New passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      const res = await adminApi.resetPassword({ new_password: nextPwd });
      const savedPwd = res?.data?.current_password || nextPwd;
      setCurrentPassword(savedPwd);
      setShowCurrentPassword(true);
      updateUser({ current_password: savedPwd });
      setPwdSuccess('Password reset successfully.');
      setResetData({ new_password: '', confirm_password: '' });
      setShowResetFields({ new_password: false, confirm_password: false });
    } catch (err) {
      const d = err.response?.data;
      setPwdError(d?.new_password?.[0] || d?.detail || 'Failed to reset password.');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <ShieldCheck size={28} color="#4f46e5" /> My Profile & Security
          </h1>
        </div>
        <NavbarProfileBadge />
      </div>

      <div className="details-grid">
        {/* Profile Info */}
        <div className="glass-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.85rem' }}>
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '9px',
                background: 'rgba(79, 70, 229, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#818cf8',
                flexShrink: 0,
              }}
            >
              <User size={17} />
            </div>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: '700', color: 'var(--text-primary)' }}>Personal Details</h3>
            </div>
          </div>

          {profileSuccess && (
            <div style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
              <CheckCircle2 size={16} /> {profileSuccess}
            </div>
          )}
          {profileError && (
            <div style={{ background: 'rgba(244, 63, 94, 0.15)', color: '#fb7185', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
              <AlertCircle size={16} /> {profileError}
            </div>
          )}

          <form onSubmit={handleUpdateProfile}>
            {/* Website Logo & Profile Photo Uploads */}
            <div className="form-row" style={{ marginBottom: '0.25rem' }}>
              <div className="form-group">
                <label className="form-label">Website Logo</label>
                <input
                  ref={siteLogoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleSiteLogoChange}
                  style={{ display: 'none' }}
                />
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.65rem',
                    padding: '0.55rem 0.7rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px dashed var(--border-color)',
                    background: 'var(--bg-card-subtle)',
                  }}
                >
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '10px',
                      background: siteLogoPreview ? '#ffffff' : 'rgba(108, 92, 231, 0.16)',
                      border: '1px solid var(--border-color)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                      flexShrink: 0,
                      padding: siteLogoPreview ? '2px' : 0,
                    }}
                  >
                    {siteLogoPreview ? (
                      <img
                        src={siteLogoPreview}
                        alt="Website logo preview"
                        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                      />
                    ) : (
                      <IdCard size={20} color="var(--primary)" />
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => siteLogoInputRef.current?.click()}
                      style={{ fontSize: '0.74rem', padding: '0.3rem 0.55rem', gap: '0.3rem' }}
                    >
                      <Upload size={13} /> {siteLogoPreview ? 'Change' : 'Upload Logo'}
                    </button>
                    {siteLogoPreview && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={handleRemoveSiteLogo}
                        style={{ fontSize: '0.74rem', padding: '0.3rem 0.5rem' }}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Profile Photo</label>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleAvatarChange}
                  style={{ display: 'none' }}
                />
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.65rem',
                    padding: '0.55rem 0.7rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px dashed var(--border-color)',
                    background: 'var(--bg-card-subtle)',
                  }}
                >
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, var(--primary), var(--accent-secondary, #00BFA6))',
                      border: '1px solid var(--border-color)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                      flexShrink: 0,
                      color: '#fff',
                      fontWeight: 800,
                    }}
                  >
                    {avatarPreview ? (
                      <img
                        src={avatarPreview}
                        alt="Profile preview"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      (profileData.first_name?.[0] || user?.username?.[0] || 'A').toUpperCase()
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => avatarInputRef.current?.click()}
                      style={{ fontSize: '0.74rem', padding: '0.3rem 0.55rem', gap: '0.3rem' }}
                    >
                      <ImageIcon size={13} /> {avatarPreview ? 'Change' : 'Upload Pic'}
                    </button>
                    {avatarPreview && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={handleRemoveAvatar}
                        style={{ fontSize: '0.74rem', padding: '0.3rem 0.5rem' }}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">First Name</label>
                <input
                  type="text"
                  className="form-control"
                  value={profileData.first_name}
                  onChange={(e) => setProfileData({ ...profileData, first_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input
                  type="text"
                  className="form-control"
                  value={profileData.last_name}
                  onChange={(e) => setProfileData({ ...profileData, last_name: e.target.value })}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Role</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Super Admin"
                  value={profileData.display_role}
                  onChange={(e) => setProfileData({ ...profileData, display_role: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Contact Phone</label>
                <input
                  type="text"
                  className="form-control"
                  value={profileData.phone}
                  onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input
                type="email"
                className="form-control"
                value={profileData.email}
                onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={savingProfile} style={{ marginTop: '0.5rem', width: '100%' }}>
              {savingProfile ? 'Saving...' : 'Save'}
            </button>
          </form>
        </div>

        {/* Current Password & Reset Password */}
        <div className="glass-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.85rem' }}>
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '9px',
                background: 'rgba(245, 158, 11, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fbbf24',
                flexShrink: 0,
              }}
            >
              <KeyRound size={17} />
            </div>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                Current Password &amp; Reset
              </h3>
            </div>
          </div>

          {/* Current Username & Current Password Read-Only Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))',
              gap: '0.65rem',
              marginBottom: '0.85rem',
            }}
          >
            {/* Current Username Box */}
            <div
              style={{
                padding: '0.65rem 0.78rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-card-subtle)',
                border: '1px solid var(--border-color)',
                minWidth: 0,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem', gap: '0.5rem' }}>
                <label className="form-label" style={{ margin: 0 }}>
                  Current Username
                </label>
                {currentUsername && (
                  <button
                    type="button"
                    onClick={() => handleCopyText(currentUsername, 'username')}
                    style={{
                      fontSize: '0.74rem',
                      color: copiedField === 'username' ? '#10b981' : 'var(--text-secondary)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                    }}
                    title="Copy current username"
                  >
                    {copiedField === 'username' ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copiedField === 'username' ? 'Copied' : 'Copy'}</span>
                  </button>
                )}
              </div>

              <input
                type="text"
                className="form-control"
                readOnly
                value={currentUsername}
                placeholder="No username set"
                style={{
                  fontFamily: 'monospace',
                  fontWeight: 600,
                  letterSpacing: '0.02em',
                }}
              />
            </div>

            {/* Current Password Box */}
            <div
              style={{
                padding: '0.65rem 0.78rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-card-subtle)',
                border: '1px solid var(--border-color)',
                minWidth: 0,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem', gap: '0.5rem' }}>
                <label className="form-label" style={{ margin: 0 }}>
                  Current Password
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  {currentPassword && (
                    <button
                      type="button"
                      onClick={() => handleCopyText(currentPassword, 'password')}
                      style={{
                        fontSize: '0.74rem',
                        color: copiedField === 'password' ? '#10b981' : 'var(--text-secondary)',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                      }}
                      title="Copy current password"
                    >
                      {copiedField === 'password' ? <Check size={13} /> : <Copy size={13} />}
                      <span>{copiedField === 'password' ? 'Copied' : 'Copy'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword((prev) => !prev)}
                    style={{
                      fontSize: '0.74rem',
                      color: '#818cf8',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                    }}
                  >
                    {showCurrentPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                    <span>{showCurrentPassword ? 'Hide' : 'Show'}</span>
                  </button>
                </div>
              </div>

              <input
                type={showCurrentPassword ? 'text' : 'password'}
                className="form-control"
                readOnly
                value={currentPassword}
                placeholder="Not saved for this session yet"
                style={{
                  fontFamily: 'monospace',
                  fontWeight: 600,
                  letterSpacing: showCurrentPassword ? '0.02em' : '0.12em',
                }}
              />
              {!currentPassword && (
                <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                  Use Reset Password below once (or log in again) to save &amp; display your current password here.
                </div>
              )}
            </div>
          </div>

          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '0.8rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.55rem' }}>
              <RotateCcw size={15} color="var(--primary)" />
              <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                Reset Password
              </h4>
            </div>

            {pwdSuccess && (
              <div style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', padding: '0.6rem 0.85rem', borderRadius: 'var(--radius-md)', marginBottom: '0.7rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem' }}>
                <CheckCircle2 size={15} /> {pwdSuccess}
              </div>
            )}
            {pwdError && (
              <div style={{ background: 'rgba(244, 63, 94, 0.15)', color: '#fb7185', padding: '0.6rem 0.85rem', borderRadius: 'var(--radius-md)', marginBottom: '0.7rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem' }}>
                <AlertCircle size={15} /> {pwdError}
              </div>
            )}

            <form onSubmit={handleResetPassword}>
              <div className="form-grid-2">
                {RESET_FIELDS.map(({ key, label, placeholder, autoComplete }) => {
                  const isVisible = showResetFields[key];
                  return (
                    <div className="form-group" key={key}>
                      <label className="form-label" htmlFor={`reset-${key}`}>{label}</label>
                      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', width: '100%' }}>
                        <input
                          id={`reset-${key}`}
                          type={isVisible ? 'text' : 'password'}
                          className="form-control"
                          style={{ paddingRight: '2.5rem' }}
                          placeholder={placeholder}
                          value={resetData[key]}
                          onChange={(e) => setResetData({ ...resetData, [key]: e.target.value })}
                          autoComplete={autoComplete}
                          minLength={6}
                          required
                        />
                        <button
                          type="button"
                          onClick={() => toggleResetVisibility(key)}
                          className="login-password-toggle"
                          title={isVisible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
                          aria-label={isVisible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
                        >
                          {isVisible ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button type="submit" className="btn btn-primary" disabled={savingPassword} style={{ marginTop: '0.25rem', width: '100%' }}>
                {savingPassword ? 'Resetting...' : 'Reset Password'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MyProfileSecurity;
