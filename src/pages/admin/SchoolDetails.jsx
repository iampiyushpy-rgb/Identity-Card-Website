import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { adminApi } from '../../api/adminApi';
import { StatsCard } from '../../components/StatsCard';
import { Modal } from '../../components/Modal';
import { ResetSchoolPasswordModal } from '../../components/ResetSchoolPasswordModal';
import { NavbarProfileBadge } from '../../components/NavbarProfileBadge';
import {
  Building2,
  ArrowLeft,
  Users,
  UserCheck,
  CreditCard,
  Mail,
  Phone,
  MapPin,
  Upload,
  Image as ImageIcon,
  Edit,
  User,
  Eye,
  EyeOff,
  KeyRound,
  Wallet,
  QrCode,
  Banknote,
  Smartphone,
  CheckCircle2,
  AlertCircle,
  IndianRupee,
} from 'lucide-react';

export const SchoolDetails = () => {
  const formatPriceValue = (val) => {
    const num = Number(val);
    if (!Number.isFinite(num) || num === 0) return '0';
    return Number.isInteger(num) ? String(num) : String(parseFloat(num.toFixed(2)));
  };

  const formatPriceInput = (val) => {
    const num = Number(val);
    if (!Number.isFinite(num) || num === 0) return '';
    return Number.isInteger(num) ? String(num) : String(parseFloat(num.toFixed(2)));
  };

  const formatCurrency = (val) => {
    const num = Number(val) || 0;
    const rounded = Math.round(num * 100) / 100;
    return rounded.toLocaleString('en-IN', {
      minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
      maximumFractionDigits: 2,
    });
  };
  const { id } = useParams();
  const navigate = useNavigate();
  const [school, setSchool] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isResetPasswordModalOpen, setIsResetPasswordModalOpen] = useState(false);

  // Password visibility toggle for admin edit modal
  const [showModalPassword, setShowModalPassword] = useState(false);

  // Contact & Card Pricing Modal State
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [contactForm, setContactForm] = useState({
    code: '',
    principal_name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    postal_code: '',
    card_price: '',
    teacher_card_price: '',
  });
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreviewUrl, setLogoPreviewUrl] = useState('');
  const [clearLogo, setClearLogo] = useState(false);
  const logoInputRef = useRef(null);
  const logoBlobRef = useRef(null);
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactError, setContactError] = useState('');

  useEffect(() => {
    return () => {
      if (logoBlobRef.current && logoBlobRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(logoBlobRef.current);
      }
    };
  }, []);

  const revokeLogoBlob = () => {
    if (logoBlobRef.current && logoBlobRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(logoBlobRef.current);
      logoBlobRef.current = null;
    }
  };

  // Card Pricing Modal State (Student & Teacher)
  const [isPricingModalOpen, setIsPricingModalOpen] = useState(false);
  const [pricingForm, setPricingForm] = useState({
    card_price: '',
    teacher_card_price: '',
  });
  const [pricingSubmitting, setPricingSubmitting] = useState(false);
  const [pricingError, setPricingError] = useState('');

  // School Payment & Advance Modal State
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    payment_date: new Date().toISOString().split('T')[0],
    payment_mode: 'Cash',
    payment_type: 'regular',
    status: 'completed',
  });
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [paymentSuccess, setPaymentSuccess] = useState('');

  // Admin Account Modal State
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
      if (!school) setLoading(true);
      const res = await adminApi.getSchool(id);
      setSchool(res.data);
    } catch (err) {
      console.error('Failed to fetch school details:', err);
    } finally {
      setLoading(false);
    }
  };

  const prefetchStudentsRoster = () => {
    adminApi.getSchoolStudents(id).catch(() => {});
    adminApi.getSchoolClasses(id).catch(() => {});
    adminApi.getSchoolSections(id).catch(() => {});
    adminApi.getSchoolSessions(id).catch(() => {});
  };

  const prefetchTeachersRoster = () => {
    adminApi.getSchoolTeachers(id).catch(() => {});
  };

  const openContactModal = () => {
    revokeLogoBlob();
    setContactForm({
      code: school?.code || '1',
      principal_name: school?.principal_name || '',
      email: school?.email || '',
      phone: school?.phone || '',
      address: school?.address || '',
      city: school?.city || '',
      state: school?.state || '',
      postal_code: school?.postal_code || '',
      card_price: formatPriceInput(school?.card_price),
      teacher_card_price: formatPriceInput(school?.teacher_card_price),
    });
    setLogoFile(null);
    setClearLogo(false);
    setLogoPreviewUrl(school?.logo || '');
    setContactError('');
    setIsContactModalOpen(true);
  };

  const handleLogoFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    revokeLogoBlob();
    const previewUrl = URL.createObjectURL(file);
    logoBlobRef.current = previewUrl;
    setLogoFile(file);
    setLogoPreviewUrl(previewUrl);
    setClearLogo(false);
    e.target.value = '';
  };

  const handleRemoveLogoSelection = () => {
    revokeLogoBlob();
    setLogoFile(null);
    setLogoPreviewUrl('');
    setClearLogo(true);
  };

  const openPricingModal = () => {
    setPricingForm({
      card_price: formatPriceInput(school?.card_price),
      teacher_card_price: formatPriceInput(school?.teacher_card_price),
    });
    setPricingError('');
    setIsPricingModalOpen(true);
  };

  const handlePricingSubmit = async (e) => {
    e.preventDefault();
    setPricingSubmitting(true);
    setPricingError('');
    try {
      const stuPrice = pricingForm.card_price === '' ? 0 : parseFloat(pricingForm.card_price);
      const tchPrice = pricingForm.teacher_card_price === '' ? 0 : parseFloat(pricingForm.teacher_card_price);
      if (Number.isNaN(stuPrice) || stuPrice < 0 || Number.isNaN(tchPrice) || tchPrice < 0) {
        setPricingError('Please enter valid non-negative card prices.');
        setPricingSubmitting(false);
        return;
      }
      await adminApi.updateSchool(school.id, {
        card_price: stuPrice.toFixed(2),
        teacher_card_price: tchPrice.toFixed(2),
      });
      setIsPricingModalOpen(false);
      await fetchSchool();
    } catch (err) {
      const data = err.response?.data;
      const errMsg =
        data?.card_price ||
        data?.teacher_card_price ||
        data?.detail ||
        'Failed to update card prices.';
      setPricingError(Array.isArray(errMsg) ? errMsg.join(' ') : String(errMsg));
    } finally {
      setPricingSubmitting(false);
    }
  };

  const openPaymentModal = () => {
    const due = Number(school?.balance_due ?? 0);
    setPaymentForm({
      amount: due > 0 ? formatPriceValue(due) : '',
      payment_date: new Date().toISOString().split('T')[0],
      payment_mode: 'Cash',
      payment_type: 'regular',
      status: 'completed',
    });
    setPaymentError('');
    setPaymentSuccess('');
    setIsPaymentModalOpen(true);
  };

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    setPaymentError('');
    setPaymentSuccess('');
    const amt = parseFloat(paymentForm.amount);
    if (Number.isNaN(amt) || amt <= 0) {
      setPaymentError('Please enter a valid payment amount greater than 0.');
      return;
    }

    setPaymentSubmitting(true);
    try {
      await adminApi.createPayment({
        school: school.id,
        amount: amt.toFixed(2),
        payment_date: paymentForm.payment_date,
        payment_mode: paymentForm.payment_mode,
        payment_type: paymentForm.payment_type,
        status: paymentForm.status,
      });

      await fetchSchool();
      setPaymentSuccess(
        `${paymentForm.payment_type === 'advance' ? 'Advance' : 'Regular'} payment of ₹${amt.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} via ${paymentForm.payment_mode} recorded successfully.`
      );
      setPaymentForm((prev) => ({
        ...prev,
        amount: '',
      }));
    } catch (err) {
      const data = err.response?.data;
      const errMsg =
        data?.amount ||
        data?.payment_mode ||
        data?.payment_type ||
        data?.detail ||
        (data && typeof data === 'object' ? Object.values(data).flat().join(' ') : '') ||
        'Failed to record payment.';
      setPaymentError(Array.isArray(errMsg) ? errMsg.join(' ') : String(errMsg));
    } finally {
      setPaymentSubmitting(false);
    }
  };

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setContactSubmitting(true);
    setContactError('');
    try {
      const formData = new FormData();
      formData.append('code', (contactForm.code || '').trim());
      formData.append('principal_name', contactForm.principal_name || '');
      formData.append('email', contactForm.email || '');
      formData.append('phone', contactForm.phone || '');
      formData.append('address', contactForm.address || '');
      formData.append('city', contactForm.city || '');
      formData.append('state', contactForm.state || '');
      formData.append('postal_code', contactForm.postal_code || '');
      formData.append('card_price', String(parseFloat(contactForm.card_price) || 0));
      formData.append('teacher_card_price', String(parseFloat(contactForm.teacher_card_price) || 0));
      if (logoFile) {
        formData.append('logo', logoFile);
      } else if (clearLogo) {
        formData.append('clear_logo', 'true');
      }

      await adminApi.updateSchool(school.id, formData);
      revokeLogoBlob();
      setLogoFile(null);
      setClearLogo(false);
      setIsContactModalOpen(false);
      await fetchSchool();
    } catch (err) {
      const data = err.response?.data;
      const errMsg =
        data?.code ||
        data?.logo ||
        data?.card_price ||
        data?.email ||
        data?.phone ||
        data?.detail ||
        data?.error ||
        (data && typeof data === 'object' ? Object.values(data).flat().join(' ') : '') ||
        'Failed to update contact & pricing details.';
      setContactError(Array.isArray(errMsg) ? errMsg.join(' ') : String(errMsg));
    } finally {
      setContactSubmitting(false);
    }
  };

  const openAdminModal = () => {
    const currentPwd = school?.current_admin_password || '';
    setAdminForm({
      admin_username: school?.admin_user?.username || '',
      admin_email: school?.admin_user?.email || '',
      admin_password: currentPwd,
      admin_is_active: school?.admin_user?.is_active ?? true,
    });
    setAdminError('');
    setShowModalPassword(Boolean(currentPwd));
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
      const trimmedPwd = (adminForm.admin_password || '').trim();
      const existingPwd = (school?.current_admin_password || '').trim();
      if (trimmedPwd !== '' && trimmedPwd !== existingPwd) {
        if (trimmedPwd.length < 6) {
          setAdminError('Password must be at least 6 characters long.');
          setAdminSubmitting(false);
          return;
        }
        payload.admin_password = trimmedPwd;
      }
      await adminApi.updateSchool(school.id, payload);
      setIsAdminModalOpen(false);
      await fetchSchool();
    } catch (err) {
      const data = err.response?.data;
      const errMsg =
        data?.admin_username ||
        data?.admin_password ||
        data?.detail ||
        data?.error ||
        (data && typeof data === 'object' ? Object.values(data).flat().join(' ') : '') ||
        'Failed to update administrator account.';
      setAdminError(Array.isArray(errMsg) ? errMsg.join(' ') : String(errMsg));
    } finally {
      setAdminSubmitting(false);
    }
  };

  if (loading && !school) {
    return (
      <div>
        <div className="sticky-page-navbar">
          <div className="sticky-nav-back-row" style={{ marginBottom: 0 }}>
            <button className="btn btn-secondary btn-sm" onClick={() => navigate('/admin/schools')}>
              <ArrowLeft size={16} /> Back to Schools Directory
            </button>
            <NavbarProfileBadge />
          </div>
        </div>
        <div className="glass-card" style={{ padding: '1.75rem', opacity: 0.72 }}>
          <div style={{ width: '240px', height: '24px', borderRadius: '8px', background: 'var(--bg-card-subtle)', marginBottom: '0.75rem' }} />
          <div style={{ width: '180px', height: '14px', borderRadius: '6px', background: 'var(--bg-card-subtle)' }} />
        </div>
      </div>
    );
  }

  if (!school) {
    return <div style={{ padding: '2rem', color: 'var(--accent-rose)' }}>School not found.</div>;
  }

  return (
    <div>
      <div className="sticky-page-navbar">
        <div className="sticky-nav-back-row">
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/admin/schools')}>
            <ArrowLeft size={16} /> Back to Schools Directory
          </button>
          <NavbarProfileBadge />
        </div>

        <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
            {school.logo ? (
              <img
                src={school.logo}
                alt={`${school.name} logo`}
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  objectFit: 'contain',
                  background: '#ffffff',
                  padding: '3px',
                  border: '1px solid var(--border-color)',
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.14)',
                  flexShrink: 0,
                }}
              />
            ) : (
              <Building2 size={28} color="var(--primary, #6C5CE7)" />
            )}
            <span>{school.name}</span>
          </h1>
          <p className="page-subtitle">
            Principal: <strong style={{ color: 'var(--accent-secondary, #00BFA6)' }}>{school.principal_name || 'Not assigned'}</strong> • Status: {school.status?.toUpperCase()}
          </p>
        </div>
      </div>
      </div>

      {/* Stats Summary */}
      <div className="stats-grid">
        <StatsCard
          title="Total Students"
          value={school.total_students || 0}
          icon={Users}
          color="#06b6d4"
          onClick={() => navigate(`/admin/schools/${school.id}/students`)}
          onMouseEnter={prefetchStudentsRoster}
          onFocus={prefetchStudentsRoster}
        />
        <StatsCard
          title="Faculty Teachers"
          value={school.total_teachers || 0}
          icon={UserCheck}
          color="#10b981"
          onClick={() => navigate(`/admin/schools/${school.id}/teachers`)}
          onMouseEnter={prefetchTeachersRoster}
          onFocus={prefetchTeachersRoster}
        />
        <StatsCard
          title="Card Price"
          value={
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem', lineHeight: 1.2 }}>
              <div style={{ fontSize: '1.1rem', fontWeight: '800' }}>
                Stu: ₹{formatPriceValue(school.card_price)}
              </div>
              <div style={{ fontSize: '0.9rem', fontWeight: '700', opacity: 0.85 }}>
                Tch: ₹{formatPriceValue(school.teacher_card_price)}
              </div>
            </div>
          }
          icon={CreditCard}
          color="#f59e0b"
          onClick={openPricingModal}
        />
        <StatsCard
          title="Card Payment"
          value={`₹${formatCurrency(school.total_card_amount)}`}
          icon={Wallet}
          color="#6C5CE7"
          onClick={openPaymentModal}
        />
      </div>

      {/* Details Grid */}
      <div className="details-grid">
        {/* Contact & Location */}
        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.8rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: '700', color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <MapPin size={18} color="var(--primary, #6C5CE7)" /> Contact & Address
            </h3>
            <button
              className="btn btn-secondary btn-sm"
              onClick={openContactModal}
              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.28rem 0.6rem', fontSize: '0.76rem' }}
              title="Edit Contact & Pricing Details"
            >
              <Edit size={13} /> Edit
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.62rem', fontSize: '0.84rem' }}>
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
              <ImageIcon size={18} color="var(--text-secondary)" style={{ flexShrink: 0 }} />
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>School Logo</div>
                  {school.logo ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.25rem' }}>
                      <img
                        src={school.logo}
                        alt={`${school.name} logo`}
                        style={{
                          width: '36px',
                          height: '36px',
                          borderRadius: '8px',
                          objectFit: 'contain',
                          background: '#ffffff',
                          padding: '2px',
                          border: '1px solid var(--border-color)',
                        }}
                      />
                      <span style={{ fontSize: '0.82rem', color: '#10b981', fontWeight: 600 }}>Uploaded</span>
                    </div>
                  ) : (
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Not uploaded</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Assigned Admin Credentials */}
        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.8rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: '700', color: 'var(--text-primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <User size={18} color="#818cf8" /> School Administrator Account
            </h3>
            <button
              className="btn btn-secondary btn-sm"
              onClick={openAdminModal}
              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.28rem 0.6rem', fontSize: '0.76rem' }}
              title="Edit Admin Account"
            >
              <Edit size={13} /> {school.admin_user ? 'Edit' : 'Setup'}
            </button>
          </div>

          {school.admin_user ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.58rem', fontSize: '0.84rem' }}>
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
                      fontWeight: '600',
                      color: 'var(--text-secondary)',
                      marginLeft: '0.35rem',
                      fontSize: '0.85rem',
                    }}
                  >
                    Configured (Encrypted)
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setIsResetPasswordModalOpen(true)}
                  style={{ fontSize: '0.75rem', padding: '0.28rem 0.6rem', color: '#818cf8', borderColor: 'rgba(129, 140, 248, 0.35)' }}
                >
                  <KeyRound size={13} /> Reset Password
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
              <label className="form-label">School Code</label>
              <input
                type="text"
                className="form-control"
                placeholder="1"
                value={contactForm.code}
                onChange={(e) => setContactForm({ ...contactForm, code: e.target.value })}
              />
            </div>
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
                Student Card Price (₹)
              </label>
              <input
                type="number"
                step="any"
                min="0"
                className="form-control"
                placeholder="0"
                value={contactForm.card_price}
                onChange={(e) => setContactForm({ ...contactForm, card_price: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label" style={{ color: '#f59e0b', fontWeight: '700' }}>
                Teacher Card Price (₹)
              </label>
              <input
                type="number"
                step="any"
                min="0"
                className="form-control"
                placeholder="0"
                value={contactForm.teacher_card_price}
                onChange={(e) => setContactForm({ ...contactForm, teacher_card_price: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-control"
                placeholder="Enter school email (optional)"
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
            <label className="form-label">School Logo</label>
            <input
              ref={logoInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleLogoFileChange}
              style={{ display: 'none' }}
            />
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.85rem',
                padding: '0.75rem 0.9rem',
                borderRadius: 'var(--radius-md)',
                border: '1px dashed var(--border-color)',
                background: 'var(--bg-card-subtle)',
                flexWrap: 'wrap',
              }}
            >
              <div
                style={{
                  width: '54px',
                  height: '54px',
                  borderRadius: '12px',
                  border: '1px solid var(--border-color)',
                  background: logoPreviewUrl ? '#ffffff' : 'var(--bg-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  flexShrink: 0,
                  padding: logoPreviewUrl ? '4px' : 0,
                }}
              >
                {logoPreviewUrl ? (
                  <img
                    src={logoPreviewUrl}
                    alt="School logo preview"
                    style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                  />
                ) : (
                  <Building2 size={22} color="var(--text-muted)" />
                )}
              </div>

              <div style={{ flex: 1, minWidth: '160px' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {logoFile ? logoFile.name : logoPreviewUrl ? 'Current school logo' : 'No school logo uploaded'}
                </div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                  PNG, JPG or WEBP • Visible when School Admin & Teachers log in
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => logoInputRef.current?.click()}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                >
                  <Upload size={14} /> {logoPreviewUrl ? 'Change Logo' : 'Upload Logo'}
                </button>
                {logoPreviewUrl && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={handleRemoveLogoSelection}
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="modal-footer" style={{ background: 'transparent' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsContactModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={contactSubmitting}>
              {contactSubmitting ? 'Saving...' : 'Save'}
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
              <label className="form-label">Administrator Username *</label>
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
              <label className="form-label">Administrator Email</label>
              <input
                type="email"
                className="form-control"
                placeholder="Enter admin email (optional)"
                value={adminForm.admin_email}
                onChange={(e) => setAdminForm({ ...adminForm, admin_email: e.target.value })}
              />
            </div>

            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem', gap: '0.4rem' }}>
                <label className="form-label" style={{ margin: 0 }}>
                  {school.admin_user ? 'Current Password' : 'Admin Password *'}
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
                placeholder={school.admin_user ? 'Enter or update password' : 'Enter login password'}
                value={adminForm.admin_password}
                onChange={(e) => setAdminForm({ ...adminForm, admin_password: e.target.value })}
                required={!school.admin_user}
                minLength={school.admin_user ? 0 : 6}
              />
              {school.admin_user && (
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                  {school.current_admin_password
                    ? 'Current login password is shown above. Edit and save to update.'
                    : 'Current password is not saved for this older account yet. Enter and save once to display it here.'}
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
              {adminSubmitting ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>

      <ResetSchoolPasswordModal
        isOpen={isResetPasswordModalOpen}
        onClose={() => setIsResetPasswordModalOpen(false)}
        initialSchool={school}
        onResetComplete={fetchSchool}
      />

      {/* Modal 3: Set Student & Teacher Card Prices */}
      <Modal
        isOpen={isPricingModalOpen}
        onClose={() => setIsPricingModalOpen(false)}
        title={`Set Card Prices - ${school.name}`}
        maxWidth="500px"
      >
        <form onSubmit={handlePricingSubmit}>
          {pricingError && (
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
              <AlertCircle size={16} />
              <span>{pricingError}</span>
            </div>
          )}

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label" style={{ color: '#06b6d4', fontWeight: '700' }}>
                Student Card Price (₹)
              </label>
              <input
                type="number"
                step="any"
                min="0"
                className="form-control"
                placeholder="0"
                value={pricingForm.card_price}
                onChange={(e) => setPricingForm({ ...pricingForm, card_price: e.target.value })}
              />
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>
                {school.total_students || 0} students × ₹{formatPriceValue(pricingForm.card_price || 0)} ={' '}
                <strong>
                  ₹{formatCurrency((school.total_students || 0) * (parseFloat(pricingForm.card_price) || 0))}
                </strong>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" style={{ color: '#10b981', fontWeight: '700' }}>
                Teacher Card Price (₹)
              </label>
              <input
                type="number"
                step="any"
                min="0"
                className="form-control"
                placeholder="0"
                value={pricingForm.teacher_card_price}
                onChange={(e) => setPricingForm({ ...pricingForm, teacher_card_price: e.target.value })}
              />
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '0.3rem' }}>
                {school.total_teachers || 0} teachers × ₹{formatPriceValue(pricingForm.teacher_card_price || 0)} ={' '}
                <strong>
                  ₹{formatCurrency((school.total_teachers || 0) * (parseFloat(pricingForm.teacher_card_price) || 0))}
                </strong>
              </div>
            </div>
          </div>

          <div
            style={{
              padding: '0.85rem 1rem',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(99, 102, 241, 0.1)',
              border: '1px solid rgba(99, 102, 241, 0.25)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1rem',
            }}
          >
            <span style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>
              Total Card Amount (Students + Teachers)
            </span>
            <span style={{ fontSize: '1.15rem', fontWeight: '800', color: '#6366f1' }}>
              ₹{formatCurrency(
                (school.total_students || 0) * (parseFloat(pricingForm.card_price) || 0) +
                (school.total_teachers || 0) * (parseFloat(pricingForm.teacher_card_price) || 0)
              )}
            </span>
          </div>

          <div className="modal-footer" style={{ background: 'transparent' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsPricingModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={pricingSubmitting}>
              {pricingSubmitting ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal 4: School Payment & Advance Billing */}
      <Modal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        title={`School Payment & Billing - ${school.name}`}
        maxWidth="620px"
      >
        <form onSubmit={handlePaymentSubmit}>
          {/* Live Billing Breakdown */}
          <div
            style={{
              padding: '0.95rem 1rem',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-glass)',
              border: '1px solid var(--border-color)',
              marginBottom: '1rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.45rem',
              fontSize: '0.84rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
              <span>Students ({school.total_students || 0} × ₹{formatPriceValue(school.card_price)})</span>
              <strong>₹{formatCurrency(school.student_card_total)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
              <span>Teachers ({school.total_teachers || 0} × ₹{formatPriceValue(school.teacher_card_price)})</span>
              <strong>₹{formatCurrency(school.teacher_card_total)}</strong>
            </div>
            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '0.45rem', display: 'flex', justifyContent: 'space-between', fontSize: '0.92rem' }}>
              <span style={{ fontWeight: '700', color: 'var(--text-primary)' }}>Total Card Price</span>
              <strong style={{ color: '#6366f1' }}>₹{formatCurrency(school.total_card_amount)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#10b981' }}>
              <span>Advance Paid</span>
              <strong>- ₹{formatCurrency(school.advance_paid)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#06b6d4' }}>
              <span>Regular Paid</span>
              <strong>- ₹{formatCurrency(school.regular_paid)}</strong>
            </div>
            <div style={{ borderTop: '1px dashed var(--border-color)', paddingTop: '0.45rem', display: 'flex', justifyContent: 'space-between', fontSize: '0.98rem' }}>
              <span style={{ fontWeight: '800', color: 'var(--text-primary)' }}>
                {Number(school.advance_credit ?? 0) > 0 ? 'Advance Credit Available' : 'Remaining Balance Due'}
              </span>
              <strong style={{ color: Number(school.advance_credit ?? 0) > 0 ? '#10b981' : '#f59e0b' }}>
                ₹{formatCurrency(
                  Number(school.advance_credit ?? 0) > 0
                    ? school.advance_credit
                    : school.balance_due
                )}
              </strong>
            </div>
          </div>

          {paymentSuccess && (
            <div
              style={{
                marginBottom: '1rem',
                padding: '0.75rem 0.9rem',
                background: 'rgba(16, 185, 129, 0.14)',
                border: '1px solid rgba(16, 185, 129, 0.35)',
                color: '#10b981',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.84rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
              <span>{paymentSuccess}</span>
            </div>
          )}

          {paymentError && (
            <div
              style={{
                marginBottom: '1rem',
                padding: '0.75rem 0.9rem',
                background: 'rgba(239, 68, 68, 0.15)',
                color: '#f87171',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.84rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{paymentError}</span>
            </div>
          )}

          {/* Separate Advance vs Regular Payment Option */}
          <div className="form-group">
            <label className="form-label">Payment Type *</label>
            <div className="form-grid-2">
              <button
                type="button"
                onClick={() => setPaymentForm({ ...paymentForm, payment_type: 'regular' })}
                style={{
                  padding: '0.65rem 0.85rem',
                  borderRadius: 'var(--radius-md)',
                  border: `1.5px solid ${paymentForm.payment_type === 'regular' ? '#4f46e5' : 'var(--border-color)'}`,
                  background: paymentForm.payment_type === 'regular' ? 'rgba(79, 70, 229, 0.14)' : 'var(--bg-secondary)',
                  color: 'var(--text-primary)',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <div style={{ fontWeight: '700', fontSize: '0.86rem' }}>Regular Payment</div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentForm({ ...paymentForm, payment_type: 'advance' })}
                style={{
                  padding: '0.65rem 0.85rem',
                  borderRadius: 'var(--radius-md)',
                  border: `1.5px solid ${paymentForm.payment_type === 'advance' ? '#10b981' : 'var(--border-color)'}`,
                  background: paymentForm.payment_type === 'advance' ? 'rgba(16, 185, 129, 0.14)' : 'var(--bg-secondary)',
                  color: 'var(--text-primary)',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <div style={{ fontWeight: '700', fontSize: '0.86rem', color: '#10b981' }}>Advance Payment</div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>Deducts from total &amp; updates balance</div>
              </button>
            </div>
          </div>

          {/* Payment Mode: Cash, UPI, QR, Card */}
          <div className="form-group">
            <label className="form-label">Payment Mode *</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '0.5rem' }}>
              {[
                { value: 'Cash', label: 'Cash', Icon: Banknote },
                { value: 'UPI', label: 'UPI', Icon: Smartphone },
                { value: 'QR', label: 'QR', Icon: QrCode },
                { value: 'Card', label: 'Card', Icon: CreditCard },
              ].map(({ value, label, Icon }) => {
                const active = paymentForm.payment_mode === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setPaymentForm({ ...paymentForm, payment_mode: value })}
                    style={{
                      padding: '0.6rem 0.4rem',
                      borderRadius: 'var(--radius-md)',
                      border: `1.5px solid ${active ? '#06b6d4' : 'var(--border-color)'}`,
                      background: active ? 'rgba(6, 182, 212, 0.15)' : 'var(--bg-secondary)',
                      color: active ? '#06b6d4' : 'var(--text-primary)',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '0.25rem',
                      fontWeight: '700',
                      fontSize: '0.82rem',
                    }}
                  >
                    <Icon size={17} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                <label className="form-label" style={{ margin: 0 }}>Amount (₹) *</label>
                {Number(school.balance_due || 0) > 0 && (
                  <button
                    type="button"
                    onClick={() => setPaymentForm({ ...paymentForm, amount: Number(school.balance_due).toFixed(2) })}
                    style={{ background: 'none', border: 'none', color: '#06b6d4', fontSize: '0.73rem', fontWeight: '600', cursor: 'pointer' }}
                  >
                    Fill Due (₹{Number(school.balance_due).toLocaleString('en-IN')})
                  </button>
                )}
              </div>
              <input
                type="number"
                step="0.01"
                min="0.01"
                className="form-control"
                placeholder="Enter amount"
                value={paymentForm.amount}
                onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                required
              />
              {parseFloat(paymentForm.amount) > 0 && (
                <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                  {(() => {
                    const entered = parseFloat(paymentForm.amount) || 0;
                    const newPaid = Number(school.total_paid || 0) + entered;
                    const totalBill = Number(school.total_card_amount || 0);
                    const diff = totalBill - newPaid;
                    return diff >= 0
                      ? `Updated Due after payment: ₹${formatCurrency(diff)}`
                      : `Due settled! Advance Credit: ₹${formatCurrency(Math.abs(diff))}`;
                  })()}
                </div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Payment Date *</label>
              <input
                type="date"
                className="form-control"
                value={paymentForm.payment_date}
                onChange={(e) => setPaymentForm({ ...paymentForm, payment_date: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="modal-footer" style={{ background: 'transparent', justifyContent: 'space-between' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setIsPaymentModalOpen(false);
                navigate('/admin/payments');
              }}
            >
              View Payment History →
            </button>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setIsPaymentModalOpen(false)}>
                Close
              </button>
              <button type="submit" className="btn btn-primary" disabled={paymentSubmitting}>
                <IndianRupee size={15} />
                <span>{paymentSubmitting ? 'Saving...' : 'Record Payment'}</span>
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default SchoolDetails;
