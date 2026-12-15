import React, { useState, useEffect } from 'react';
import { schoolApi } from '../../api/schoolApi';
import { Table } from '../../components/Table';
import { Modal } from '../../components/Modal';
import {
  UserCheck,
  Plus,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Edit2,
  Trash2,
  LayoutGrid,
  List,
  Search,
  Phone,
  GraduationCap,
  Briefcase,
  User,
  ShieldCheck,
  Eye,
  EyeOff,
  Copy,
  Check,
  RotateCcw,
} from 'lucide-react';

export const TeacherProfiles = () => {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('card'); // 'card' or 'table'
  const [pageError, setPageError] = useState('');

  // Add Teacher Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    designation: 'Faculty Teacher',
    qualification: '',
    phone: '',
    password: '',
  });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Edit Teacher Modal
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [editFormData, setEditFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    designation: '',
    qualification: '',
    phone: '',
    is_active: true,
  });
  const [editFormError, setEditFormError] = useState('');
  const [updating, setUpdating] = useState(false);

  // Credentials (Username & Password) Modal
  const [resetTeacher, setResetTeacher] = useState(null);
  const [credForm, setCredForm] = useState({ username: '', new_password: '', confirm_password: '' });
  const [showCurrentPassword, setShowCurrentPassword] = useState(true);
  const [copiedPwd, setCopiedPwd] = useState(false);
  const [isResetExpanded, setIsResetExpanded] = useState(false);
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetSubmitting, setResetSubmitting] = useState(false);
  const [resetMessage, setResetMessage] = useState('');
  const [updatedUsername, setUpdatedUsername] = useState('');

  useEffect(() => {
    fetchTeachers();
  }, []);

  const fetchTeachers = async () => {
    try {
      setLoading(true);
      const res = await schoolApi.getTeachers();
      setTeachers(res.data.results || res.data);
    } catch (err) {
      console.error('Failed to load teachers:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTeacher = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        password: formData.password.trim() || 'teacher123',
      };
      await schoolApi.createTeacher(payload);
      setIsAddModalOpen(false);
      setFormData({
        first_name: '',
        last_name: '',
        email: '',
        designation: 'Faculty Teacher',
        qualification: '',
        phone: '',
        password: '',
      });
      fetchTeachers();
    } catch (err) {
      const errData = err.response?.data || {};
      const msg =
        errData.first_name?.[0] ||
        errData.email?.[0] ||
        errData.password?.[0] ||
        errData.phone?.[0] ||
        errData.detail ||
        errData.error ||
        (typeof errData === 'object' ? Object.values(errData).flat().join(' ') : '') ||
        'Error creating teacher profile.';
      setFormError(String(msg));
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenEditModal = (teacher) => {
    setEditingTeacher(teacher);
    setEditFormData({
      first_name: teacher.first_name || '',
      last_name: teacher.last_name || '',
      email: teacher.email || '',
      designation: teacher.designation || 'Faculty Teacher',
      qualification: teacher.qualification || '',
      phone: teacher.phone || '',
      is_active: teacher.is_active !== false,
    });
    setEditFormError('');
  };

  const handleUpdateTeacher = async (e) => {
    e.preventDefault();
    if (!editingTeacher) return;
    setEditFormError('');
    setUpdating(true);
    try {
      await schoolApi.updateTeacher(editingTeacher.id, editFormData);
      setEditingTeacher(null);
      fetchTeachers();
    } catch (err) {
      const errData = err.response?.data || {};
      const msg =
        errData.first_name?.[0] ||
        errData.email?.[0] ||
        errData.phone?.[0] ||
        errData.detail ||
        errData.error ||
        (typeof errData === 'object' ? Object.values(errData).flat().join(' ') : '') ||
        'Error updating teacher profile.';
      setEditFormError(String(msg));
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteTeacher = async (teacher) => {
    const fullName = `${teacher.first_name || ''} ${teacher.last_name || ''}`.trim() || teacher.username;
    if (!window.confirm(`Delete faculty profile "${fullName}" and revoke their login account?`)) {
      return;
    }
    setPageError('');
    try {
      await schoolApi.deleteTeacher(teacher.id);
      setTeachers((prev) => prev.filter((t) => t.id !== teacher.id));
    } catch (err) {
      setPageError(err.response?.data?.detail || 'Failed to delete teacher profile.');
    }
  };

  const handleOpenCredentialsModal = (teacher) => {
    setResetTeacher(teacher);
    setCredForm({
      username: teacher.username || '',
      new_password: '',
      confirm_password: '',
    });
    setShowCurrentPassword(true);
    setCopiedPwd(false);
    setIsResetExpanded(false);
    setShowResetPassword(false);
    setResetError('');
    setResetMessage('');
    setUpdatedUsername('');
  };

  const handleCopyCurrentPassword = async () => {
    const pwd = resetTeacher?.current_password || '';
    if (!pwd) return;
    try {
      await navigator.clipboard.writeText(pwd);
      setCopiedPwd(true);
      setTimeout(() => setCopiedPwd(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetTeacher) return;

    const trimmedUsername = credForm.username.trim();
    const trimmedPassword = isResetExpanded ? credForm.new_password.trim() : '';
    const trimmedConfirm = isResetExpanded ? credForm.confirm_password.trim() : '';

    if (!trimmedUsername) {
      setResetError('Username is required.');
      return;
    }
    if (/\s/.test(trimmedUsername)) {
      setResetError('Username cannot contain spaces.');
      return;
    }
    if (trimmedPassword && trimmedPassword.length < 6) {
      setResetError('Password must be at least 6 characters.');
      return;
    }
    if (trimmedPassword && trimmedConfirm !== trimmedPassword) {
      setResetError('New password and confirm password do not match.');
      return;
    }

    const usernameChanged = trimmedUsername !== (resetTeacher.username || '');
    if (!usernameChanged && !trimmedPassword) {
      setResetError(isResetExpanded ? 'Enter a new password (minimum 6 characters) or update username.' : 'Update the username or click Reset Password to change password.');
      return;
    }

    setResetError('');
    setResetSubmitting(true);
    try {
      const payload = { username: trimmedUsername };
      if (trimmedPassword) {
        payload.new_password = trimmedPassword;
      }
      const res = await schoolApi.resetTeacherPassword(resetTeacher.id, payload);
      const nextCurrentPwd = res.data.current_password ?? resetTeacher.current_password ?? '';
      setResetTeacher((prev) =>
        prev ? { ...prev, username: res.data.username || trimmedUsername, current_password: nextCurrentPwd } : prev
      );
      setUpdatedUsername(res.data.username || trimmedUsername);
      setResetMessage(res.data.message || 'Login credentials updated successfully.');
      fetchTeachers();
    } catch (err) {
      const errData = err.response?.data || {};
      const msg =
        errData.username?.[0] ||
        errData.new_password?.[0] ||
        errData.detail ||
        errData.error ||
        'Failed to update login credentials.';
      setResetError(Array.isArray(msg) ? msg.join(' ') : String(msg));
    } finally {
      setResetSubmitting(false);
    }
  };

  const filteredTeachers = teachers.filter((t) => {
    const q = search.toLowerCase();
    return (
      t.first_name?.toLowerCase().includes(q) ||
      t.last_name?.toLowerCase().includes(q) ||
      t.username?.toLowerCase().includes(q) ||
      t.designation?.toLowerCase().includes(q) ||
      t.phone?.toLowerCase().includes(q)
    );
  });

  const columns = [
    {
      header: 'Faculty Name',
      render: (row) => (
        <div>
          <div style={{ fontWeight: '600', color: 'var(--text-primary)' }}>
            {row.first_name} {row.last_name}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            User: <strong style={{ color: '#06b6d4' }}>{row.username}</strong>
          </div>
        </div>
      ),
    },
    {
      header: 'Designation & Qualification',
      render: (row) => (
        <div>
          <div>{row.designation || 'Faculty Teacher'}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{row.qualification || 'N/A'}</div>
        </div>
      ),
    },
    {
      header: 'Contact Phone',
      render: (row) => (
        <div style={{ fontSize: '0.85rem' }}>
          <div>{row.phone || <span style={{ color: 'var(--text-muted)' }}>No phone</span>}</div>
        </div>
      ),
    },
    {
      header: 'Assigned Sections',
      render: (row) => (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
          {row.assigned_sections?.length > 0 ? (
            row.assigned_sections.map((s) => (
              <span key={s.id} className="badge badge-role">
                {s.class_name} - {s.name}
              </span>
            ))
          ) : (
            <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>None</span>
          )}
        </div>
      ),
    },
    {
      header: 'Status',
      render: (row) => (
        <span className={`badge ${row.is_active === false ? 'badge-inactive' : 'badge-active'}`}>
          {row.is_active === false ? 'Inactive' : 'Active'}
        </span>
      ),
    },
    {
      header: 'Actions',
      render: (row) => (
        <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => handleOpenEditModal(row)}
            title="Edit Teacher Profile"
          >
            <Edit2 size={14} /> Edit
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => handleOpenCredentialsModal(row)}
            title="Set Username & Password"
          >
            <KeyRound size={14} /> Password
          </button>
          <button
            className="btn btn-danger btn-sm"
            onClick={() => handleDeleteTeacher(row)}
            title="Delete Teacher Profile"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <UserCheck size={28} color="#4f46e5" /> Faculty & Teacher Profiles
          </h1>
          
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          {/* View Toggle */}
          <div className="view-toggle">
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === 'card' ? 'active' : ''}`}
              onClick={() => setViewMode('card')}
              title="Card Grid View"
            >
              <LayoutGrid size={15} /> Card View
            </button>
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === 'table' ? 'active' : ''}`}
              onClick={() => setViewMode('table')}
              title="Table View"
            >
              <List size={15} /> Table View
            </button>
          </div>

          <button className="btn btn-primary" onClick={() => setIsAddModalOpen(true)}>
            <Plus size={16} /> Add New Teacher
          </button>
        </div>
      </div>

      {pageError && (
        <div
          className="badge-inactive"
          style={{
            padding: '0.75rem 1rem',
            borderRadius: 'var(--radius-md)',
            marginBottom: '1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.875rem',
          }}
        >
          <AlertCircle size={16} />
          <span>{pageError}</span>
        </div>
      )}

      {/* Filter / Search Bar */}
      <div className="glass-card filter-bar" style={{ padding: '1rem', marginBottom: '1.5rem' }}>
        <input
          type="text"
          className="filter-control"
          placeholder="Search by teacher name, username, or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ minWidth: '240px', flex: 1 }}
        />
        {search && (
          <button className="btn btn-secondary btn-sm" onClick={() => setSearch('')}>
            Clear Search
          </button>
        )}
      </div>

      {/* Conditional Rendering: Card Format vs Table Format */}
      {viewMode === 'card' ? (
        loading ? (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-secondary)' }}>
            Loading faculty profiles...
          </div>
        ) : filteredTeachers.length === 0 ? (
          <div className="glass-card" style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-secondary)' }}>
            No teachers found matching current search.
          </div>
        ) : (
          <div className="items-grid">
            {filteredTeachers.map((teacher) => (
              <div key={teacher.id} className="entity-card">
                {/* ID Card Top Clip Accent */}
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: '34px',
                    height: '3px',
                    background: 'linear-gradient(90deg, transparent, rgba(6, 182, 212, 0.6), transparent)',
                    borderRadius: '0 0 3px 3px',
                  }}
                />
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div
                        style={{
                          width: '46px',
                          height: '52px',
                          borderRadius: '8px',
                          background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.25), rgba(79, 70, 229, 0.2))',
                          color: '#06b6d4',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: '800',
                          fontSize: '1.2rem',
                          flexShrink: 0,
                          border: '1.5px solid rgba(6, 182, 212, 0.35)',
                          boxShadow: '0 2px 6px rgba(0, 0, 0, 0.2)',
                        }}
                      >
                        {teacher.first_name?.[0]?.toUpperCase() || 'T'}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: '700', color: 'var(--text-primary)', wordBreak: 'break-word', lineHeight: 1.2 }}>
                          {teacher.first_name} {teacher.last_name}
                        </h4>
                        <div style={{ fontSize: '0.75rem', color: '#06b6d4', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <span style={{ fontFamily: 'monospace', fontSize: '0.72rem', background: 'rgba(6, 182, 212, 0.1)', color: '#06b6d4', padding: '1px 6px', borderRadius: '4px', border: '1px solid rgba(6, 182, 212, 0.25)', fontWeight: '700' }}>
                            @{teacher.username}
                          </span>
                        </div>
                      </div>
                    </div>
                    <span
                      className={`badge ${teacher.is_active === false ? 'badge-inactive' : 'badge-role'}`}
                      style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                    >
                      <span
                        className={`pulse-dot ${teacher.is_active === false ? '' : 'active'}`}
                        style={{
                          width: '5px',
                          height: '5px',
                          background: teacher.is_active === false ? '#f43f5e' : '#06b6d4',
                          boxShadow: teacher.is_active === false ? 'none' : '0 0 6px #06b6d4',
                        }}
                      />
                      <span>{teacher.is_active === false ? 'Inactive' : 'Faculty'}</span>
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.85rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Briefcase size={13} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                      <span style={{ color: 'var(--text-primary)', fontWeight: '500' }}>{teacher.designation || 'Faculty Teacher'}</span>
                      {teacher.qualification && (
                        <span style={{ color: 'var(--text-muted)' }}>• {teacher.qualification}</span>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Phone size={13} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                      <span>{teacher.phone || 'No phone recorded'}</span>
                    </div>

                    <div style={{ marginTop: '0.2rem' }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Assigned Sections:</div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                        {teacher.assigned_sections?.length > 0 ? (
                          teacher.assigned_sections.map((s) => (
                            <span key={s.id} style={{ fontSize: '0.7rem', background: 'var(--bg-card-subtle)', padding: '0.15rem 0.45rem', borderRadius: '4px', border: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                              {s.class_name} - {s.name}
                            </span>
                          ))
                        ) : (
                          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>None assigned</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="entity-card-actions">
                  <button
                    className="btn btn-secondary btn-sm"
                    style={{ flex: 1, justifyContent: 'center' }}
                    onClick={() => handleOpenEditModal(teacher)}
                  >
                    <Edit2 size={13} /> Edit
                  </button>
                  <button
                    className="btn btn-secondary btn-sm"
                    style={{ flex: 1, justifyContent: 'center' }}
                    onClick={() => handleOpenCredentialsModal(teacher)}
                  >
                    <KeyRound size={13} /> Password
                  </button>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDeleteTeacher(teacher)}
                    title="Delete Teacher Profile"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <Table
          columns={columns}
          data={filteredTeachers}
          loading={loading}
          emptyMessage="No teachers added yet."
        />
      )}

      {/* Add Teacher Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add Faculty Teacher"
        maxWidth="560px"
      >
        {formError && (
          <div
            style={{
              background: 'rgba(244, 63, 94, 0.12)',
              border: '1px solid rgba(244, 63, 94, 0.3)',
              color: '#fb7185',
              padding: '0.75rem 1rem',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              marginBottom: '1rem',
            }}
          >
            <AlertCircle size={16} />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleCreateTeacher}>
          <div className="form-card-section" style={{ marginBottom: '1rem' }}>
            <div className="form-card-header">
              <div className="form-card-header-left">
                <User size={16} />
                <h4 className="form-card-title">Personal Information</h4>
              </div>
            </div>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Sarah"
                  value={formData.first_name}
                  onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Jenkins"
                  value={formData.last_name}
                  onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                />
              </div>
              <div className="form-group form-grid-full">
                <label className="form-label">Email Address</label>
                <input
                  type="email"
                  className="form-control"
                  placeholder="e.g. sarah@school.edu"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="form-card-section" style={{ marginBottom: '1rem' }}>
            <div className="form-card-header">
              <div className="form-card-header-left">
                <Briefcase size={16} />
                <h4 className="form-card-title">Role &amp; Credentials</h4>
              </div>
            </div>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">Designation</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Senior Faculty"
                  value={formData.designation}
                  onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Qualification / Subject</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. M.Sc Mathematics"
                  value={formData.qualification}
                  onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Contact Phone</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="+91 98765 43210"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Initial Password</label>
                <input
                  type="password"
                  className="form-control"
                  placeholder="Default: teacher123"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="modal-footer" style={{ background: 'transparent' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create Teacher'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Teacher Modal */}
      <Modal
        isOpen={!!editingTeacher}
        onClose={() => setEditingTeacher(null)}
        title={`Edit Faculty: ${editingTeacher?.first_name || ''} ${editingTeacher?.last_name || ''}`}
        maxWidth="560px"
      >
        {editFormError && (
          <div
            style={{
              background: 'rgba(244, 63, 94, 0.12)',
              border: '1px solid rgba(244, 63, 94, 0.3)',
              color: '#fb7185',
              padding: '0.75rem 1rem',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              marginBottom: '1rem',
            }}
          >
            <AlertCircle size={16} />
            <span>{editFormError}</span>
          </div>
        )}

        <form onSubmit={handleUpdateTeacher}>
          <div className="form-card-section" style={{ marginBottom: '1rem' }}>
            <div className="form-card-header">
              <div className="form-card-header-left">
                <User size={16} />
                <h4 className="form-card-title">Personal Information</h4>
              </div>
            </div>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input
                  type="text"
                  className="form-control"
                  value={editFormData.first_name}
                  onChange={(e) => setEditFormData({ ...editFormData, first_name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input
                  type="text"
                  className="form-control"
                  value={editFormData.last_name}
                  onChange={(e) => setEditFormData({ ...editFormData, last_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input
                  type="email"
                  className="form-control"
                  value={editFormData.email}
                  onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Account Status</label>
                <select
                  className="form-control"
                  value={editFormData.is_active ? 'true' : 'false'}
                  onChange={(e) =>
                    setEditFormData({ ...editFormData, is_active: e.target.value === 'true' })
                  }
                >
                  <option value="true">Active (Can Log In)</option>
                  <option value="false">Inactive (Blocked)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="form-card-section" style={{ marginBottom: '1rem' }}>
            <div className="form-card-header">
              <div className="form-card-header-left">
                <Briefcase size={16} />
                <h4 className="form-card-title">Professional Details</h4>
              </div>
            </div>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">Designation</label>
                <input
                  type="text"
                  className="form-control"
                  value={editFormData.designation}
                  onChange={(e) => setEditFormData({ ...editFormData, designation: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Qualification / Subject</label>
                <input
                  type="text"
                  className="form-control"
                  value={editFormData.qualification}
                  onChange={(e) => setEditFormData({ ...editFormData, qualification: e.target.value })}
                />
              </div>
              <div className="form-group form-grid-full">
                <label className="form-label">Contact Phone</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="+91 98765 43210"
                  value={editFormData.phone}
                  onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="modal-footer" style={{ background: 'transparent' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setEditingTeacher(null)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={updating}>
              {updating ? 'Saving Changes...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Teacher Login Credentials (Username & Password) Modal */}
      <Modal
        isOpen={!!resetTeacher}
        onClose={() => setResetTeacher(null)}
        title={`Login Credentials - ${resetTeacher?.first_name || ''} ${resetTeacher?.last_name || ''}`}
        maxWidth="460px"
      >
        {resetMessage ? (
          <div>
            <div style={{ padding: '1rem', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: 'var(--radius-md)', color: '#34d399', display: 'flex', alignItems: 'flex-start', gap: '0.6rem' }}>
              <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <div style={{ fontWeight: '600' }}>Credentials Updated!</div>
                <div style={{ fontSize: '0.85rem', marginTop: '0.2rem' }}>{resetMessage}</div>
                {updatedUsername && (
                  <div style={{ fontSize: '0.8rem', marginTop: '0.45rem', color: 'var(--text-primary)' }}>
                    Login Username: <code style={{ color: '#06b6d4', fontWeight: '700' }}>{updatedUsername}</code>
                  </div>
                )}
              </div>
            </div>
            <div className="modal-footer" style={{ background: 'transparent', marginTop: '1rem' }}>
              <button type="button" className="btn btn-primary" onClick={() => setResetTeacher(null)}>
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleResetPassword}>
            {resetError && (
              <div
                style={{
                  background: 'rgba(244, 63, 94, 0.12)',
                  border: '1px solid rgba(244, 63, 94, 0.3)',
                  color: '#fb7185',
                  padding: '0.75rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  marginBottom: '1rem',
                }}
              >
                <AlertCircle size={16} style={{ flexShrink: 0 }} />
                <span>{resetError}</span>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Teacher Username *</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. teacher_alan"
                value={credForm.username}
                onChange={(e) => {
                  setCredForm({ ...credForm, username: e.target.value });
                  if (resetError) setResetError('');
                }}
                autoComplete="off"
                required
              />
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                Set a unique username for this teacher to sign in on the login page.
              </div>
            </div>

            {/* Current Password Box */}
            <div
              className="form-group"
              style={{
                padding: '0.85rem 0.95rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-card-subtle)',
                border: '1px solid var(--border-color)',
                marginBottom: '0.85rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem', gap: '0.5rem' }}>
                <label className="form-label" style={{ margin: 0 }}>
                  Current Password
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  {resetTeacher?.current_password && (
                    <button
                      type="button"
                      onClick={handleCopyCurrentPassword}
                      style={{
                        fontSize: '0.74rem',
                        color: copiedPwd ? '#10b981' : 'var(--text-secondary)',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                      }}
                      title="Copy current password"
                    >
                      {copiedPwd ? <Check size={13} /> : <Copy size={13} />}
                      <span>{copiedPwd ? 'Copied' : 'Copy'}</span>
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
                value={resetTeacher?.current_password || ''}
                placeholder="Not saved for this account yet"
                style={{
                  fontFamily: 'monospace',
                  fontWeight: 600,
                  letterSpacing: showCurrentPassword ? '0.02em' : '0.12em',
                }}
              />
              {!resetTeacher?.current_password && (
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>
                  Use Reset Password below to set &amp; display the current password here.
                </div>
              )}
            </div>

            {/* Reset Password Option & Form */}
            <div style={{ marginBottom: '0.75rem' }}>
              <button
                type="button"
                className={`btn btn-sm ${isResetExpanded ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => {
                  setIsResetExpanded((prev) => !prev);
                  setResetError('');
                }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
              >
                <RotateCcw size={14} />
                <span>{isResetExpanded ? 'Cancel Password Reset' : 'Reset Password'}</span>
              </button>
            </div>

            {isResetExpanded && (
              <div
                style={{
                  padding: '0.85rem 0.95rem',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-glass)',
                  border: '1px solid var(--border-color)',
                  marginBottom: '1rem',
                }}
              >
                <div className="form-group">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                    <label className="form-label" style={{ margin: 0 }}>
                      New Password *
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowResetPassword((prev) => !prev)}
                      style={{
                        fontSize: '0.75rem',
                        color: '#818cf8',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                      }}
                    >
                      {showResetPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                      <span>{showResetPassword ? 'Hide' : 'Show'}</span>
                    </button>
                  </div>
                  <input
                    type={showResetPassword ? 'text' : 'password'}
                    className="form-control"
                    placeholder="Minimum 6 characters"
                    value={credForm.new_password}
                    onChange={(e) => {
                      setCredForm({ ...credForm, new_password: e.target.value });
                      if (resetError) setResetError('');
                    }}
                    autoComplete="new-password"
                    minLength={6}
                    required
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Confirm New Password *</label>
                  <input
                    type={showResetPassword ? 'text' : 'password'}
                    className="form-control"
                    placeholder="Repeat new password"
                    value={credForm.confirm_password}
                    onChange={(e) => {
                      setCredForm({ ...credForm, confirm_password: e.target.value });
                      if (resetError) setResetError('');
                    }}
                    autoComplete="new-password"
                    minLength={6}
                    required
                  />
                </div>
              </div>
            )}

            <div className="modal-footer" style={{ background: 'transparent' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setResetTeacher(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={resetSubmitting}>
                {resetSubmitting ? 'Saving...' : 'Save Credentials'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default TeacherProfiles;
