import React, { useState, useEffect } from 'react';
import { adminApi } from '../../api/adminApi';
import { Table } from '../../components/Table';
import { Modal } from '../../components/Modal';
import { DeleteSchoolModal } from '../../components/DeleteSchoolModal';
import {
  Building2,
  Plus,
  ArrowUpRight,
  ToggleLeft,
  ToggleRight,
  AlertCircle,
  LayoutGrid,
  List,
  MapPin,
  Mail,
  Phone,
  Shield,
  Trash2,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';

export const SchoolsList = () => {
  const getNextSchoolCode = (list = []) => {
    const used = new Set();
    let maxNum = 0;
    (list || []).forEach((s) => {
      const c = String(s?.code || '').trim();
      if (!c) return;
      used.add(c);
      if (/^\d+$/.test(c)) {
        const n = parseInt(c, 10);
        if (n > maxNum) maxNum = n;
      }
    });
    let next = maxNum + 1;
    while (used.has(String(next))) {
      next += 1;
    }
    return String(next);
  };

  const [schools, setSchools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('card'); // 'card' or 'table'
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [codeManuallyEdited, setCodeManuallyEdited] = useState(false);
  const [schoolToDelete, setSchoolToDelete] = useState(null);
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // New School Form State
  const [formData, setFormData] = useState({
    name: '',
    code: '1',
    email: '',
    phone: '',
    principal_name: '',
    city: '',
    state: '',
    card_price: 0,
    admin_username: '',
    admin_password: '',
  });
  const [formError, setFormError] = useState('');
  const [pageError, setPageError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const openAddModal = (list = schools) => {
    setCodeManuallyEdited(false);
    setFormError('');
    setFormData((prev) => ({
      ...prev,
      code: getNextSchoolCode(list),
    }));
    setIsAddModalOpen(true);
  };

  useEffect(() => {
    fetchSchools();
    if (searchParams.get('add') === 'true') {
      openAddModal();
    }
  }, [searchParams]);

  useEffect(() => {
    if (!isAddModalOpen || codeManuallyEdited) return;
    const nextCode = getNextSchoolCode(schools);
    setFormData((prev) => (prev.code === nextCode ? prev : { ...prev, code: nextCode }));
  }, [isAddModalOpen, schools, codeManuallyEdited]);

  const prefetchSchool = (schoolId, includeStudents = false) => {
    adminApi.getSchool(schoolId).catch(() => {});
    if (includeStudents) {
      adminApi.getSchoolStudents(schoolId).catch(() => {});
      adminApi.getSchoolClasses(schoolId).catch(() => {});
      adminApi.getSchoolSections(schoolId).catch(() => {});
      adminApi.getSchoolSessions(schoolId).catch(() => {});
    }
  };

  const fetchSchools = async () => {
    try {
      setLoading(true);
      const res = await adminApi.getSchools();
      setSchools(res.data.results || res.data);
    } catch (err) {
      console.error('Failed to load schools:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (id) => {
    setPageError('');
    try {
      await adminApi.toggleSchoolStatus(id);
      fetchSchools();
    } catch (err) {
      setPageError(err.response?.data?.detail || 'Failed to update school status.');
    }
  };

  const handleDeleteSchool = async (targetSchool) => {
    setPageError('');
    await adminApi.deleteSchool(targetSchool.id);
    setSchools((prev) => prev.filter((s) => s.id !== targetSchool.id));
    setSchoolToDelete(null);
  };

  const handleCreateSchool = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      await adminApi.createSchool(formData);
      setIsAddModalOpen(false);
      setCodeManuallyEdited(false);
      setFormData({
        name: '',
        code: getNextSchoolCode(schools),
        email: '',
        phone: '',
        principal_name: '',
        city: '',
        state: '',
        card_price: 0,
        admin_username: '',
        admin_password: '',
      });
      fetchSchools();
    } catch (err) {
      const data = err.response?.data;
      const errMsg =
        data?.code ||
        data?.admin_username ||
        data?.admin_password ||
        data?.name ||
        data?.email ||
        data?.detail ||
        data?.error ||
        (data && typeof data === 'object' ? Object.values(data).flat().join(' ') : '') ||
        'Error creating school. Please verify inputs.';
      setFormError(Array.isArray(errMsg) ? errMsg.join(' ') : String(errMsg));
    } finally {
      setSubmitting(false);
    }
  };

  const filteredSchools = schools.filter((s) => {
    const q = search.toLowerCase();
    return (
      s.name?.toLowerCase().includes(q) ||
      s.city?.toLowerCase().includes(q) ||
      s.principal_name?.toLowerCase().includes(q)
    );
  });

  const columns = [
    {
      header: 'Institution',
      render: (row) => (
        <div>
          <div style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{row.name}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            Principal: <strong style={{ color: '#06b6d4' }}>{row.principal_name || 'Not assigned'}</strong>
          </div>
        </div>
      ),
    },
    {
      header: 'Location & Contact',
      render: (row) => (
        <div style={{ fontSize: '0.85rem' }}>
          <div>{row.city ? `${row.city}, ${row.state || ''}` : 'N/A'}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{row.email || row.phone || ''}</div>
        </div>
      ),
    },
    {
      header: 'Students & Teachers',
      render: (row) => (
        <div>
          <span
            onClick={() => navigate(`/admin/schools/${row.id}/students`)}
            style={{ fontWeight: '700', color: '#06b6d4', cursor: 'pointer', textDecoration: 'underline' }}
            title="Click to view class-wise student roster & ID card status"
          >
            {row.total_students || 0} students →
          </span>
          <span style={{ color: 'var(--text-muted)' }}> • </span>
          <span style={{ fontWeight: '600', color: 'var(--text-secondary)' }}>{row.total_teachers || 0} teachers</span>
        </div>
      ),
    },
    {
      header: 'Status',
      render: (row) => (
        <button
          onClick={() => handleToggleStatus(row.id)}
          style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
          title="Click to toggle status"
        >
          <span className={`badge badge-${row.status}`}>{row.status}</span>
          {row.status === 'active' ? (
            <ToggleRight size={20} color="#10b981" />
          ) : (
            <ToggleLeft size={20} color="#f43f5e" />
          )}
        </button>
      ),
    },
    {
      header: 'Actions',
      render: (row) => (
        <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => navigate(`/admin/schools/${row.id}`)}
            onMouseEnter={() => prefetchSchool(row.id, false)}
            onFocus={() => prefetchSchool(row.id, false)}
            style={{ padding: '0.35rem 0.6rem' }}
          >
            Details <ArrowUpRight size={13} />
          </button>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => setSchoolToDelete(row)}
            title="Delete School & All Related Data"
            aria-label={`Delete ${row.name}`}
            style={{ padding: '0.35rem 0.55rem' }}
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
            <Building2 size={28} color="#4f46e5" /> Schools Directory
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

          <button className="btn btn-primary" onClick={() => openAddModal()}>
            <Plus size={16} /> Register New School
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
          placeholder="Search by school name, city, or principal..."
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
            Loading school institutions...
          </div>
        ) : filteredSchools.length === 0 ? (
          <div className="glass-card" style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-secondary)' }}>
            No schools found matching your search.
          </div>
        ) : (
          <div className="items-grid">
            {filteredSchools.map((school) => (
              <div key={school.id} className="entity-card">
                {/* ID Card Top Clip Accent */}
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: '34px',
                    height: '3px',
                    background: 'linear-gradient(90deg, transparent, rgba(79, 70, 229, 0.6), transparent)',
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
                          background: school.logo
                            ? '#ffffff'
                            : 'linear-gradient(135deg, rgba(79, 70, 229, 0.25), rgba(6, 182, 212, 0.2))',
                          color: '#818cf8',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          border: '1.5px solid rgba(79, 70, 229, 0.35)',
                          boxShadow: '0 2px 6px rgba(0, 0, 0, 0.2)',
                          overflow: 'hidden',
                          padding: school.logo ? '3px' : 0,
                        }}
                      >
                        {school.logo ? (
                          <img
                            src={school.logo}
                            alt={`${school.name} logo`}
                            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                          />
                        ) : (
                          <Building2 size={24} />
                        )}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: '700', color: 'var(--text-primary)', wordBreak: 'break-word', lineHeight: 1.2 }}>
                          {school.name}
                        </h4>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '3px' }}>
                          <MapPin size={11} style={{ flexShrink: 0, color: '#06b6d4' }} />
                          <span>{school.city ? `${school.city}, ${school.state || ''}` : 'Location unlisted'}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleToggleStatus(school.id)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.35rem', padding: 0 }}
                      title="Click to toggle status"
                    >
                      <span className={`badge badge-${school.status}`}>{school.status}</span>
                      {school.status === 'active' ? (
                        <ToggleRight size={22} color="#10b981" />
                      ) : (
                        <ToggleLeft size={22} color="#f43f5e" />
                      )}
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.85rem' }}>
                    <div style={{ fontSize: '0.78rem' }}>
                      Principal: <strong style={{ color: '#06b6d4' }}>{school.principal_name || 'Not assigned'}</strong>
                    </div>

                    {(school.email || school.phone) && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {school.email && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                            <Mail size={11} /> {school.email}
                          </span>
                        )}
                        {school.phone && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
                            <Phone size={11} /> {school.phone}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="entity-card-actions" style={{ display: 'flex', gap: '0.45rem' }}>
                  <button
                    className="btn btn-secondary btn-sm"
                    style={{ flex: 1, justifyContent: 'center', fontSize: '0.78rem' }}
                    onClick={() => navigate(`/admin/schools/${school.id}`)}
                    onMouseEnter={() => prefetchSchool(school.id, false)}
                    onFocus={() => prefetchSchool(school.id, false)}
                  >
                    Details <ArrowUpRight size={13} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => setSchoolToDelete(school)}
                    title="Delete School & All Related Data"
                    aria-label={`Delete ${school.name}`}
                    style={{ padding: '0.4rem 0.6rem', flexShrink: 0 }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <Table
          columns={columns}
          data={filteredSchools}
          loading={loading}
          emptyMessage="No schools found matching your search."
        />
      )}

      {/* Add School Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Register New School Institution"
        maxWidth="680px"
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

        <form onSubmit={handleCreateSchool}>
          <div className="form-card-section" style={{ marginBottom: '1rem' }}>
            <div className="form-card-header">
              <div className="form-card-header-left">
                <Building2 size={16} />
                <h4 className="form-card-title">Institution Profile</h4>
              </div>
            </div>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">School Name *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. DPS International"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">School Code</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="1"
                  value={formData.code}
                  onChange={(e) => {
                    setCodeManuallyEdited(true);
                    setFormData({ ...formData, code: e.target.value });
                  }}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Principal / Head Name</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Dr. John Doe"
                  value={formData.principal_name}
                  onChange={(e) => setFormData({ ...formData, principal_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-control"
                  placeholder="Enter school email (optional)"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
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
                <label className="form-label">City</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Mumbai"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">State</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Maharashtra"
                  value={formData.state}
                  onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="form-card-section" style={{ marginBottom: '1rem' }}>
            <div className="form-card-header">
              <div className="form-card-header-left">
                <Shield size={16} />
                <h4 className="form-card-title">School Administrator Credentials</h4>
              </div>
            </div>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">Admin Username</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. school_dps002"
                  value={formData.admin_username}
                  onChange={(e) => setFormData({ ...formData, admin_username: e.target.value })}
                />
              </div>
              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                  <label className="form-label" style={{ margin: 0 }}>Admin Password</label>
                  <button
                    type="button"
                    onClick={() => setShowCreatePassword((prev) => !prev)}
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
                    {showCreatePassword ? <EyeOff size={13} /> : <Eye size={13} />}
                    <span>{showCreatePassword ? 'Hide' : 'Show'}</span>
                  </button>
                </div>
                <input
                  type={showCreatePassword ? 'text' : 'password'}
                  className="form-control"
                  placeholder="••••••••"
                  value={formData.admin_password}
                  onChange={(e) => setFormData({ ...formData, admin_password: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="modal-footer" style={{ background: 'transparent' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Registering...' : 'Register School'}
            </button>
          </div>
        </form>
      </Modal>

      <DeleteSchoolModal
        isOpen={Boolean(schoolToDelete)}
        school={schoolToDelete}
        onClose={() => setSchoolToDelete(null)}
        onConfirmDelete={handleDeleteSchool}
      />
    </div>
  );
};

export default SchoolsList;
