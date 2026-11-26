import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { adminApi } from '../../api/adminApi';
import { StatsCard } from '../../components/StatsCard';
import { Modal } from '../../components/Modal';
import { BulkStudentImportModal } from '../../components/BulkStudentImportModal';
import { BulkPhotoImportModal } from '../../components/BulkPhotoImportModal';
import {
  Building2,
  ArrowLeft,
  Users,
  UserCheck,
  CreditCard,
  Mail,
  Phone,
  MapPin,
  Globe,
  Edit,
  User,
  Eye,
  EyeOff,
  GraduationCap,
  FileSpreadsheet,
  Images,
} from 'lucide-react';

export const SchoolDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [school, setSchool] = useState(null);
  const [loading, setLoading] = useState(true);

  // Password visibility toggles
  const [showPassword, setShowPassword] = useState(false);
  const [showModalPassword, setShowModalPassword] = useState(false);

  // Contact & Card Pricing Modal State
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [contactForm, setContactForm] = useState({
    principal_name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    postal_code: '',
    website: '',
    card_price: '',
  });
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactError, setContactError] = useState('');

  // Admin Account Modal State
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isPhotoImportModalOpen, setIsPhotoImportModalOpen] = useState(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [adminForm, setAdminForm] = useState({
    admin_username: '',
    admin_email: '',
    admin_password: '',
    admin_is_active: true,
  });
  const [adminSubmitting, setAdminSubmitting] = useState(false);
  const [adminError, setAdminError] = useState('');

  useEffect(() => {
    fetchSchool();
  }, [id]);

  const fetchSchool = async () => {
    try {
      setLoading(true);
      const res = await adminApi.getSchool(id);
      setSchool(res.data);
    } catch (err) {
      console.error('Failed to fetch school details:', err);
    } finally {
      setLoading(false);
    }
  };

  const openContactModal = () => {
    setContactForm({
      principal_name: school?.principal_name || '',
      email: school?.email || '',
      phone: school?.phone || '',
      address: school?.address || '',
      city: school?.city || '',
      state: school?.state || '',
      postal_code: school?.postal_code || '',
      website: school?.website || '',
      card_price: school?.card_price !== undefined ? school.card_price : '50.00',
    });
    setContactError('');
    setIsContactModalOpen(true);
  };

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setContactSubmitting(true);
    setContactError('');
    try {
      await adminApi.updateSchool(school.id, {
        principal_name: contactForm.principal_name,
        email: contactForm.email,
        phone: contactForm.phone,
        address: contactForm.address,
        city: contactForm.city,
        state: contactForm.state,
        postal_code: contactForm.postal_code,
        website: contactForm.website,
        card_price: parseFloat(contactForm.card_price) || 0,
      });
      setIsContactModalOpen(false);
      await fetchSchool();
    } catch (err) {
      const errMsg =
        err.response?.data?.card_price ||
        err.response?.data?.detail ||
        err.response?.data?.error ||
        'Failed to update contact & pricing details.';
      setContactError(Array.isArray(errMsg) ? errMsg.join(' ') : String(errMsg));
    } finally {
      setContactSubmitting(false);
    }
  };

  const openAdminModal = () => {
    setAdminForm({
      admin_username: school?.admin_user?.username || '',
      admin_email: school?.admin_user?.email || school?.email || '',
      admin_password: school?.admin_user?.raw_password || '',
      admin_is_active: school?.admin_user?.is_active ?? true,
    });
    setAdminError('');
    setShowModalPassword(false);
    setIsAdminModalOpen(true);
  };

  const handleAdminSubmit = async (e) => {
    e.preventDefault();
    setAdminSubmitting(true);
    setAdminError('');
    try {
      const payload = {
        admin_username: adminForm.admin_username,
        admin_email: adminForm.admin_email,
        admin_is_active: adminForm.admin_is_active,
      };
      if (adminForm.admin_password && adminForm.admin_password.trim() !== '') {
        payload.admin_password = adminForm.admin_password.trim();
      }
      await adminApi.updateSchool(school.id, payload);
      setIsAdminModalOpen(false);
      await fetchSchool();
    } catch (err) {
      const errMsg =
        err.response?.data?.admin_username ||
        err.response?.data?.admin_password ||
        err.response?.data?.detail ||
        err.response?.data?.error ||
        'Failed to update administrator account.';
      setAdminError(Array.isArray(errMsg) ? errMsg.join(' ') : String(errMsg));
    } finally {
      setAdminSubmitting(false);
    }
  };

  if (loading) {
    return <div style={{ padding: '2rem', color: 'var(--text-secondary)' }}>Loading institution details...</div>;
  }

  if (!school) {
    return <div style={{ padding: '2rem', color: 'var(--accent-rose)' }}>School not found.</div>;
  }

  return (
    <div>
      <div style={{ marginBottom: '1.5rem' }}>
        <button className="btn btn-secondary btn-sm" onClick={() => navigate('/admin/schools')}>
          <ArrowLeft size={16} /> Back to Schools Directory
        </button>
      </div>

      <div className="page-header">
        <div>
          <h1 className="page-title">
            <Building2 size={28} color="#4f46e5" /> {school.name}
          </h1>
          <p className="page-subtitle">
            Principal: <strong style={{ color: '#06b6d4' }}>{school.principal_name || 'Not assigned'}</strong> • Status: {school.status?.toUpperCase()}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
          <button
            className="btn btn-secondary"
            onClick={() => setIsImportModalOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              borderColor: 'rgba(79, 70, 229, 0.35)',
              background: 'linear-gradient(135deg, rgba(79, 70, 229, 0.08) 0%, rgba(6, 182, 212, 0.08) 100%)',
              color: '#4f46e5',
              fontWeight: '600',
            }}
          >
            <FileSpreadsheet size={18} />
            <span>Import Students (Excel)</span>
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => setIsPhotoImportModalOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              borderColor: 'rgba(16, 185, 129, 0.4)',
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.08) 0%, rgba(6, 182, 212, 0.08) 100%)',
              color: '#10b981',
              fontWeight: '600',
            }}
          >
            <Images size={18} />
            <span>Import Photos</span>
          </button>
          <button
            className="btn btn-primary"
            onClick={() => navigate(`/admin/schools/${school.id}/students`)}
            style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}
          >
            <GraduationCap size={18} />
            <span>View Students Roster</span>
          </button>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="stats-grid">
        <StatsCard
          title="Total Students"
          value={school.total_students || 0}
          icon={Users}
          color="#06b6d4"
          trend="Registered in system (Click to view)"
          onClick={() => navigate(`/admin/schools/${school.id}/students`)}
        />
        <StatsCard
          title="Faculty Teachers"
          value={school.total_teachers || 0}
          icon={UserCheck}
          color="#10b981"
          trend="Active teaching staff"
        />
        <StatsCard
          title="Card Price"
          value={`₹${parseFloat(school.card_price || 50).toFixed(2)}`}
          icon={CreditCard}
          color="#f59e0b"
          trend="Per printed card"
        />
      </div>

      {/* Details Grid */}
      <div className="details-grid">
        {/* Contact & Location */}
        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: '700', color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <MapPin size={20} color="#4f46e5" /> Contact & Address
            </h3>
            <button
              className="btn btn-secondary btn-sm"
              onClick={openContactModal}
              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.3rem 0.65rem', fontSize: '0.8rem' }}
              title="Edit Contact & Pricing Details"
            >
              <Edit size={13} /> Edit
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', fontSize: '0.9rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Mail size={18} color="var(--text-secondary)" style={{ flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Email</div>
                <div style={{ color: 'var(--text-primary)', wordBreak: 'break-all' }}>{school.email || 'Not provided'}</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Phone size={18} color="var(--text-secondary)" style={{ flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Phone</div>
                <div style={{ color: 'var(--text-primary)' }}>{school.phone || 'Not provided'}</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <MapPin size={18} color="var(--text-secondary)" style={{ flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Address</div>
                <div style={{ color: 'var(--text-primary)' }}>
                  {school.address || 'N/A'}, {school.city || ''} {school.state || ''} {school.postal_code || ''}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <Globe size={18} color="var(--text-secondary)" style={{ flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Website</div>
                <div style={{ color: '#06b6d4', wordBreak: 'break-all' }}>{school.website || 'Not provided'}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Assigned Admin Credentials */}
        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: '700', color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <User size={20} color="#818cf8" /> School Administrator Account
            </h3>
            <button
              className="btn btn-secondary btn-sm"
              onClick={openAdminModal}
              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.3rem 0.65rem', fontSize: '0.8rem' }}
              title="Edit Admin Account"
            >
              <Edit size={13} /> {school.admin_user ? 'Edit' : 'Setup'}
            </button>
          </div>

          {school.admin_user ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', fontSize: '0.9rem' }}>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Username: </span>
                <strong style={{ color: '#818cf8', wordBreak: 'break-word' }}>{school.admin_user.username}</strong>
              </div>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Admin Email: </span>
                <span style={{ color: 'var(--text-primary)', wordBreak: 'break-word' }}>{school.admin_user.email || 'Not set'}</span>
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.5rem 0.75rem',
                  background: 'var(--bg-glass)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-color)',
                  flexWrap: 'wrap',
                  gap: '0.4rem',
                }}
              >
                <div>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Password: </span>
                  <span
                    style={{
                      fontFamily: 'monospace',
                      fontWeight: '700',
                      color: showPassword ? '#10b981' : 'var(--text-secondary)',
                      letterSpacing: showPassword ? 'normal' : '0.15em',
                      marginLeft: '0.35rem',
                      fontSize: '0.95rem',
                    }}
                  >
                    {showPassword ? (school.admin_user.raw_password || 'school123') : '••••••••'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    fontSize: '0.75rem',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                    background: 'none',
                    border: 'none',
                    padding: '0.2rem 0.5rem',
                    borderRadius: 'var(--radius-sm)',
                  }}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  <span>{showPassword ? 'Hide' : 'Show'}</span>
                </button>
              </div>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Active Status: </span>
                <span className={`badge badge-${school.admin_user.is_active ? 'active' : 'inactive'}`}>
                  {school.admin_user.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
          ) : (
            <div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                No dedicated administrator account currently linked to this school.
              </p>
              <button
                className="btn btn-primary btn-sm"
                style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                onClick={openAdminModal}
              >
                <User size={14} /> Provision Admin Account
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Modal 1: Edit Contact & Card Pricing */}
      <Modal
        isOpen={isContactModalOpen}
        onClose={() => setIsContactModalOpen(false)}
        title={`Edit Contact & Pricing - ${school.name}`}
        maxWidth="560px"
      >
        <form onSubmit={handleContactSubmit}>
          {contactError && (
            <div
              style={{
                marginBottom: '1rem',
                padding: '0.75rem',
                background: 'rgba(239, 68, 68, 0.15)',
                color: '#f87171',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.85rem',
              }}
            >
              {contactError}
            </div>
          )}

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Principal Name</label>
              <input
                type="text"
                className="form-control"
                placeholder="Dr. Robert Vance"
                value={contactForm.principal_name}
                onChange={(e) => setContactForm({ ...contactForm, principal_name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label" style={{ color: '#f59e0b', fontWeight: '700' }}>
                Manual Card Price (₹) *
              </label>
              <input
                type="number"
                step="0.50"
                min="0"
                className="form-control"
                placeholder="50.00"
                value={contactForm.card_price}
                onChange={(e) => setContactForm({ ...contactForm, card_price: e.target.value })}
                required
              />
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                Manual price per printed student ID card
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-control"
                placeholder="admin@school.com"
                value={contactForm.email}
                onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input
                type="text"
                className="form-control"
                placeholder="+91 98765 43210"
                value={contactForm.phone}
                onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
              />
            </div>
            <div className="form-group form-grid-full">
              <label className="form-label">Address</label>
              <input
                type="text"
                className="form-control"
                placeholder="Plot 45, Knowledge Park III"
                value={contactForm.address}
                onChange={(e) => setContactForm({ ...contactForm, address: e.target.value })}
              />
            </div>
          </div>

          <div className="form-grid-3">
            <div className="form-group">
              <label className="form-label">City</label>
              <input
                type="text"
                className="form-control"
                placeholder="New Delhi"
                value={contactForm.city}
                onChange={(e) => setContactForm({ ...contactForm, city: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">State</label>
              <input
                type="text"
                className="form-control"
                placeholder="Delhi NCR"
                value={contactForm.state}
                onChange={(e) => setContactForm({ ...contactForm, state: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Postal Code</label>
              <input
                type="text"
                className="form-control"
                placeholder="110001"
                value={contactForm.postal_code}
                onChange={(e) => setContactForm({ ...contactForm, postal_code: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Website</label>
            <input
              type="text"
              className="form-control"
              placeholder="https://stxaviers.edu"
              value={contactForm.website}
              onChange={(e) => setContactForm({ ...contactForm, website: e.target.value })}
            />
          </div>

          <div className="modal-footer" style={{ background: 'transparent' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsContactModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={contactSubmitting}>
              {contactSubmitting ? 'Saving...' : 'Save Details'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal 2: Edit School Administrator Account */}
      <Modal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
        title={school.admin_user ? `Edit Administrator - ${school.name}` : `Provision Administrator - ${school.name}`}
        maxWidth="480px"
      >
        <form onSubmit={handleAdminSubmit}>
          {adminError && (
            <div
              style={{
                marginBottom: '1rem',
                padding: '0.75rem',
                background: 'rgba(239, 68, 68, 0.15)',
                color: '#f87171',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.85rem',
              }}
            >
              {adminError}
            </div>
          )}

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Admin Username *</label>
              <input
                type="text"
                className="form-control"
                placeholder="school_sch001"
                value={adminForm.admin_username}
                onChange={(e) => setAdminForm({ ...adminForm, admin_username: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Admin Email</label>
              <input
                type="email"
                className="form-control"
                placeholder="admin@stxaviers.edu"
                value={adminForm.admin_email}
                onChange={(e) => setAdminForm({ ...adminForm, admin_email: e.target.value })}
              />
            </div>

            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                <label className="form-label" style={{ margin: 0 }}>
                  {school.admin_user ? 'Set Password' : 'Admin Password *'}
                </label>
                <button
                  type="button"
                  onClick={() => setShowModalPassword((prev) => !prev)}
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
                  {showModalPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                  <span>{showModalPassword ? 'Hide' : 'Show'}</span>
                </button>
              </div>
              <input
                type={showModalPassword ? 'text' : 'password'}
                className="form-control"
                placeholder={school.admin_user ? 'Enter new password' : 'Enter login password'}
                value={adminForm.admin_password}
                onChange={(e) => setAdminForm({ ...adminForm, admin_password: e.target.value })}
                required={!school.admin_user}
                minLength={school.admin_user ? 0 : 6}
              />
              {school.admin_user && (
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                  Current password is pre-filled.
                </div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Account Status</label>
              <select
                className="form-control"
                value={adminForm.admin_is_active ? 'true' : 'false'}
                onChange={(e) => setAdminForm({ ...adminForm, admin_is_active: e.target.value === 'true' })}
              >
                <option value="true">Active (Can log in)</option>
                <option value="false">Inactive (Login disabled)</option>
              </select>
            </div>
          </div>

          <div className="modal-footer" style={{ background: 'transparent' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsAdminModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={adminSubmitting}>
              {adminSubmitting ? 'Saving...' : 'Save Account'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Bulk Excel Student Import Modal */}
      <BulkStudentImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        school={school}
        onImportComplete={fetchSchool}
        onNavigateToStudents={() => {
          setIsImportModalOpen(false);
          navigate(`/admin/schools/${school.id}/students`);
        }}
      />

      {/* Bulk Student Photo Import Modal (Match Photo No.) */}
      <BulkPhotoImportModal
        isOpen={isPhotoImportModalOpen}
        onClose={() => setIsPhotoImportModalOpen(false)}
        school={school}
        onImportComplete={fetchSchool}
        onNavigateToStudents={() => {
          setIsPhotoImportModalOpen(false);
          navigate(`/admin/schools/${school.id}/students`);
        }}
      />
    </div>
  );
};

export default SchoolDetails;
