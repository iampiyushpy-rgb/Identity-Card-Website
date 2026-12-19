import React, { useState, useEffect, useMemo } from 'react';
import { Modal } from './Modal';
import { adminApi } from '../api/adminApi';
import {
  KeyRound,
  Eye,
  EyeOff,
  Copy,
  Check,
  AlertCircle,
  CheckCircle2,
  Building2,
  Lock,
} from 'lucide-react';

const EMPTY_SCHOOLS = [];

export const ResetSchoolPasswordModal = ({
  isOpen,
  onClose,
  schools = EMPTY_SCHOOLS,
  initialSchool = null,
  onResetComplete,
}) => {
  const isSingleMode = Boolean(initialSchool);
  const [selectedIds, setSelectedIds] = useState([]);
  const [schoolSearch, setSchoolSearch] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [adminUsername, setAdminUsername] = useState('');
  const [showPassword, setShowPassword] = useState(true);
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const availableSchools = useMemo(() => {
    if (initialSchool) return [initialSchool];
    return Array.isArray(schools) ? schools : [];
  }, [initialSchool, schools]);

  const configuredSchools = useMemo(
    () => availableSchools.filter((s) => Boolean(s.admin_user?.username)),
    [availableSchools]
  );

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setResult(null);
    setNewPassword('');
    setSchoolSearch('');
    setShowPassword(true);
    setCopied(false);

    if (initialSchool) {
      setSelectedIds([initialSchool.id]);
      setAdminUsername(initialSchool.admin_user?.username || '');
    } else {
      setSelectedIds(configuredSchools.map((s) => s.id));
      setAdminUsername('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialSchool?.id]);

  const filteredSchools = useMemo(() => {
    const q = schoolSearch.trim().toLowerCase();
    if (!q) return availableSchools;
    return availableSchools.filter(
      (s) =>
        s.name?.toLowerCase().includes(q) ||
        s.code?.toLowerCase().includes(q) ||
        s.admin_user?.username?.toLowerCase().includes(q)
    );
  }, [availableSchools, schoolSearch]);

  const toggleSchoolSelection = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllConfigured = () => {
    setSelectedIds(configuredSchools.map((s) => s.id));
  };

  const handleClearSelection = () => {
    setSelectedIds([]);
  };

  const handleCopyText = async (text) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedPwd = newPassword.trim();
    if (trimmedPwd.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (isSingleMode && !initialSchool?.admin_user) {
      const trimmedUser = adminUsername.trim();
      if (!trimmedUser) {
        setError('Please enter an Administrator Username to create the school login account.');
        return;
      }
      setSubmitting(true);
      try {
        await adminApi.updateSchool(initialSchool.id, {
          admin_username: trimmedUser,
          admin_password: trimmedPwd,
        });
        setResult({
          assignedPassword: trimmedPwd,
          updated_count: 1,
          skipped_count: 0,
          updated_schools: [
            { id: initialSchool.id, name: initialSchool.name, username: trimmedUser },
          ],
          skipped_schools: [],
        });
        if (onResetComplete) await onResetComplete();
      } catch (err) {
        const data = err.response?.data;
        const msg =
          data?.admin_username ||
          data?.admin_password ||
          data?.detail ||
          'Failed to assign school password.';
        setError(Array.isArray(msg) ? msg.join(' ') : String(msg));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (selectedIds.length === 0) {
      setError('Please select at least one school.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await adminApi.bulkResetSchoolPasswords({
        school_ids: selectedIds,
        new_password: trimmedPwd,
      });
      setResult({
        ...res.data,
        assignedPassword: trimmedPwd,
      });
      if (onResetComplete) await onResetComplete();
    } catch (err) {
      const data = err.response?.data;
      const msg =
        data?.new_password ||
        data?.school_ids ||
        data?.detail ||
        data?.error ||
        'Failed to reset school password(s).';
      setError(Array.isArray(msg) ? msg.join(' ') : String(msg));
    } finally {
      setSubmitting(false);
    }
  };

  const modalTitle = isSingleMode
    ? `Reset Password - ${initialSchool?.name}`
    : 'Reset School Passwords';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={modalTitle} maxWidth="600px">
      {result ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div
            style={{
              padding: '1rem',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(16, 185, 129, 0.12)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              color: '#10b981',
              display: 'flex',
              alignItems: 'center',
              gap: '0.65rem',
            }}
          >
            <CheckCircle2 size={20} style={{ flexShrink: 0 }} />
            <div>
              <div style={{ fontWeight: '700', fontSize: '0.95rem' }}>
                Password Updated for {result.updated_count} School(s)
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                New Password: <strong style={{ color: 'var(--text-primary)' }}>{result.assignedPassword}</strong>
              </div>
            </div>
          </div>

          <div
            style={{
              maxHeight: '220px',
              overflowY: 'auto',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
              padding: '0.65rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.45rem',
            }}
          >
            {(result.updated_schools || []).map((s) => (
              <div
                key={s.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontSize: '0.82rem',
                  padding: '0.4rem 0.55rem',
                  borderRadius: '6px',
                  background: 'var(--bg-glass)',
                }}
              >
                <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{s.name}</span>
                <span style={{ color: '#818cf8', fontWeight: '600' }}>@{s.username}</span>
              </div>
            ))}
            {(result.skipped_schools || []).map((s) => (
              <div
                key={`skip-${s.id}`}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontSize: '0.8rem',
                  padding: '0.4rem 0.55rem',
                  borderRadius: '6px',
                  background: 'rgba(245, 158, 11, 0.1)',
                  color: '#d97706',
                }}
              >
                <span>{s.name}</span>
                <span>{s.reason}</span>
              </div>
            ))}
          </div>

          <div className="modal-footer" style={{ background: 'transparent', paddingBottom: 0 }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                const lines = (result.updated_schools || []).map(
                  (s) => `${s.name} | Username: ${s.username} | Password: ${result.assignedPassword}`
                );
                handleCopyText(lines.join('\n'));
              }}
            >
              {copied ? <Check size={15} /> : <Copy size={15} />}
              <span>{copied ? 'Copied!' : 'Copy Credentials'}</span>
            </button>
            <button type="button" className="btn btn-primary" onClick={onClose}>
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div
            style={{
              marginBottom: '1rem',
              padding: '0.7rem 0.85rem',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(79, 70, 229, 0.08)',
              border: '1px solid rgba(79, 70, 229, 0.22)',
              fontSize: '0.8rem',
              color: 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.5rem',
            }}
          >
            <Lock size={15} style={{ color: '#818cf8', flexShrink: 0, marginTop: '2px' }} />
            <span>
              Current passwords are stored as one-way encrypted hashes for security and cannot be retrieved. Assign a new password below to reset access immediately.
            </span>
          </div>

          {error && (
            <div
              style={{
                marginBottom: '1rem',
                padding: '0.75rem',
                background: 'rgba(239, 68, 68, 0.15)',
                color: '#f87171',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.85rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          {isSingleMode ? (
            <div className="form-group">
              <label className="form-label">Administrator Username</label>
              {initialSchool?.admin_user ? (
                <input
                  type="text"
                  className="form-control"
                  value={initialSchool.admin_user.username}
                  disabled
                />
              ) : (
                <input
                  type="text"
                  className="form-control"
                  placeholder="Enter admin username (e.g. school_01)"
                  value={adminUsername}
                  onChange={(e) => setAdminUsername(e.target.value)}
                  required
                />
              )}
            </div>
          ) : (
            <div className="form-group">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.4rem',
                  marginBottom: '0.4rem',
                }}
              >
                <label className="form-label" style={{ margin: 0 }}>
                  Select Schools ({selectedIds.length} of {configuredSchools.length} configured)
                </label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={handleSelectAllConfigured}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#818cf8',
                      fontSize: '0.75rem',
                      fontWeight: '600',
                      cursor: 'pointer',
                    }}
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    onClick={handleClearSelection}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-muted)',
                      fontSize: '0.75rem',
                      fontWeight: '600',
                      cursor: 'pointer',
                    }}
                  >
                    Clear
                  </button>
                </div>
              </div>

              <input
                type="text"
                className="form-control"
                placeholder="Search schools by name or username..."
                value={schoolSearch}
                onChange={(e) => setSchoolSearch(e.target.value)}
                style={{ marginBottom: '0.5rem', fontSize: '0.82rem', padding: '0.45rem 0.75rem' }}
              />

              <div
                style={{
                  maxHeight: '190px',
                  overflowY: 'auto',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  padding: '0.4rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.3rem',
                }}
              >
                {filteredSchools.length === 0 ? (
                  <div style={{ padding: '0.75rem', textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    No matching schools found.
                  </div>
                ) : (
                  filteredSchools.map((s) => {
                    const hasAdmin = Boolean(s.admin_user?.username);
                    const checked = selectedIds.includes(s.id);
                    return (
                      <label
                        key={s.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '0.5rem',
                          padding: '0.45rem 0.55rem',
                          borderRadius: '6px',
                          background: checked ? 'rgba(79, 70, 229, 0.1)' : 'transparent',
                          cursor: hasAdmin ? 'pointer' : 'not-allowed',
                          opacity: hasAdmin ? 1 : 0.6,
                          fontSize: '0.82rem',
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={!hasAdmin}
                            onChange={() => toggleSchoolSelection(s.id)}
                          />
                          <Building2 size={14} color="#818cf8" style={{ flexShrink: 0 }} />
                          <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{s.name}</span>
                        </span>
                        <span style={{ fontSize: '0.75rem', color: hasAdmin ? '#06b6d4' : '#f59e0b', flexShrink: 0 }}>
                          {hasAdmin ? `@${s.admin_user.username}` : 'No admin account'}
                        </span>
                      </label>
                    );
                  })
                )}
              </div>
            </div>
          )}

          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem', flexWrap: 'wrap', gap: '0.4rem' }}>
              <label className="form-label" style={{ margin: 0 }}>
                New Password *
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                {newPassword && (
                  <button
                    type="button"
                    onClick={() => handleCopyText(newPassword)}
                    style={{
                      fontSize: '0.75rem',
                      color: '#06b6d4',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                      fontWeight: '600',
                    }}
                  >
                    {copied ? <Check size={12} /> : <Copy size={12} />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  style={{
                    fontSize: '0.75rem',
                    color: '#818cf8',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    fontWeight: '600',
                  }}
                >
                  {showPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                  <span>{showPassword ? 'Hide' : 'Show'}</span>
                </button>
              </div>
            </div>

            <input
              type={showPassword ? 'text' : 'password'}
              className="form-control"
              placeholder="Enter new password (min 6 characters)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={6}
              required
            />
          </div>

          <div className="modal-footer" style={{ background: 'transparent' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <KeyRound size={15} />
              <span>
                {submitting
                  ? 'Resetting...'
                  : isSingleMode
                  ? 'Reset Password'
                  : `Assign to ${selectedIds.length} School(s)`}
              </span>
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
};

export default ResetSchoolPasswordModal;
