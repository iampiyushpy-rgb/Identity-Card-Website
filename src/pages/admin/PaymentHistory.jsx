import React, { useState, useEffect, useMemo } from 'react';
import { adminApi } from '../../api/adminApi';
import { Table } from '../../components/Table';
import { Modal } from '../../components/Modal';
import { StatsCard } from '../../components/StatsCard';
import { NavbarProfileBadge } from '../../components/NavbarProfileBadge';
import {
  CreditCard,
  Plus,
  Receipt,
  LayoutGrid,
  List,
  Building2,
  ArrowLeft,
  ArrowRight,
  Wallet,
  CheckCircle2,
  Clock,
  Edit2,
} from 'lucide-react';

const formatCurrency = (val) => {
  const num = Number(val) || 0;
  const rounded = Math.round(num * 100) / 100;
  return rounded.toLocaleString('en-IN', {
    minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
    maximumFractionDigits: 2,
  });
};

export const PaymentHistory = () => {
  const [payments, setPayments] = useState([]);
  const [schools, setSchools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSchoolId, setSelectedSchoolId] = useState(null);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'regular' | 'advance'
  const [viewMode, setViewMode] = useState('card'); // 'card' or 'table'
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState(null);

  const [formData, setFormData] = useState({
    school: '',
    amount: '',
    payment_date: new Date().toISOString().split('T')[0],
    payment_mode: 'Cash',
    payment_type: 'regular',
    status: 'completed',
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [payRes, schRes] = await Promise.all([
        adminApi.getPayments(),
        adminApi.getSchools(),
      ]);
      setPayments(payRes.data.results || payRes.data);
      setSchools(schRes.data.results || schRes.data);
    } catch (err) {
      console.error('Failed to load payments:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenRecordModal = () => {
    setEditingPayment(null);
    setFormData({
      school: selectedSchoolId ? String(selectedSchoolId) : '',
      amount: '',
      payment_date: new Date().toISOString().split('T')[0],
      payment_mode: 'Cash',
      payment_type: 'regular',
      status: 'completed',
    });
    setFormError('');
    setIsRecordModalOpen(true);
  };

  const handleOpenEditModal = (payment) => {
    setEditingPayment(payment);
    setFormData({
      school: payment.school ? String(payment.school) : selectedSchoolId ? String(selectedSchoolId) : '',
      amount: payment.amount !== undefined && payment.amount !== null ? String(payment.amount) : '',
      payment_date: payment.payment_date || new Date().toISOString().split('T')[0],
      payment_mode: payment.payment_mode || 'Cash',
      payment_type: payment.payment_type || 'regular',
      status: payment.status || 'completed',
    });
    setFormError('');
    setIsRecordModalOpen(true);
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!formData.school || !formData.amount) return;
    setSubmitting(true);
    setFormError('');
    try {
      if (editingPayment) {
        await adminApi.updatePayment(editingPayment.id, formData);
      } else {
        await adminApi.createPayment(formData);
      }
      setIsRecordModalOpen(false);
      setEditingPayment(null);
      setFormData({
        school: selectedSchoolId ? String(selectedSchoolId) : '',
        amount: '',
        payment_date: new Date().toISOString().split('T')[0],
        payment_mode: 'Cash',
        payment_type: 'regular',
        status: 'completed',
      });
      await fetchData();
    } catch (err) {
      const data = err.response?.data;
      const errMsg =
        data?.detail ||
        data?.error ||
        (data && typeof data === 'object' ? Object.values(data).flat().join(' ') : '') ||
        'Failed to save payment. Please check your inputs.';
      setFormError(errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  // Group all payments by school
  const schoolGroups = useMemo(() => {
    const paymentsBySchool = new Map();
    payments.forEach((p) => {
      const sid = p.school;
      if (!paymentsBySchool.has(sid)) paymentsBySchool.set(sid, []);
      paymentsBySchool.get(sid).push(p);
    });

    const groups = schools.map((s) => ({
      ...s,
      schoolPayments: paymentsBySchool.get(s.id) || [],
    }));

    const knownIds = new Set(schools.map((s) => s.id));
    paymentsBySchool.forEach((list, sid) => {
      if (!knownIds.has(sid)) {
        const first = list[0];
        groups.push({
          id: sid,
          name: first?.school_name || `School #${sid}`,
          code: first?.school_code || '',
          total_card_amount: 0,
          total_paid: list.filter((p) => p.status === 'completed').reduce((acc, p) => acc + Number(p.amount || 0), 0),
          regular_paid: list.filter((p) => p.status === 'completed' && (p.payment_type || 'regular') !== 'advance').reduce((acc, p) => acc + Number(p.amount || 0), 0),
          advance_paid: list.filter((p) => p.status === 'completed' && p.payment_type === 'advance').reduce((acc, p) => acc + Number(p.amount || 0), 0),
          balance_due: 0,
          advance_credit: 0,
          schoolPayments: list,
        });
      }
    });

    // Show schools with payments or active billing first, then alphabetically
    return groups.sort((a, b) => {
      const aHas = a.schoolPayments.length > 0 ? 1 : 0;
      const bHas = b.schoolPayments.length > 0 ? 1 : 0;
      if (aHas !== bHas) return bHas - aHas;
      return (a.name || '').localeCompare(b.name || '');
    });
  }, [schools, payments]);

  const selectedSchool = useMemo(
    () => schoolGroups.find((g) => String(g.id) === String(selectedSchoolId)) || null,
    [schoolGroups, selectedSchoolId]
  );

  const filteredSchoolGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return schoolGroups;
    return schoolGroups.filter(
      (s) =>
        s.name?.toLowerCase().includes(q) ||
        s.code?.toLowerCase().includes(q) ||
        s.city?.toLowerCase().includes(q)
    );
  }, [schoolGroups, search]);

  const filteredSchoolPayments = useMemo(() => {
    if (!selectedSchool) return [];
    const q = search.trim().toLowerCase();
    return selectedSchool.schoolPayments.filter((p) => {
      if (typeFilter !== 'all' && (p.payment_type || 'regular') !== typeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.receipt_number?.toLowerCase().includes(q) ||
        p.payment_mode?.toLowerCase().includes(q)
      );
    });
  }, [selectedSchool, search, typeFilter]);

  const selectedModalSchool = schools.find((s) => String(s.id) === String(formData.school));

  const schoolListColumns = [
    {
      header: 'School',
      render: (row) => (
        <div
          onClick={() => {
            setSelectedSchoolId(row.id);
            setSearch('');
            setTypeFilter('all');
          }}
          style={{ cursor: 'pointer' }}
        >
          <div style={{ fontWeight: '700', color: 'var(--text-primary)' }}>{row.name}</div>
          {row.city && (
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              {row.city}
            </div>
          )}
        </div>
      ),
    },
    {
      header: 'Total Card Bill',
      render: (row) => (
        <strong style={{ color: '#6366f1' }}>₹{formatCurrency(row.total_card_amount)}</strong>
      ),
    },
    {
      header: 'Paid / Advance',
      render: (row) => (
        <div>
          <strong style={{ color: '#10b981' }}>₹{formatCurrency(row.total_paid)}</strong>
          {Number(row.advance_paid || 0) > 0 && (
            <div style={{ fontSize: '0.72rem', color: '#06b6d4' }}>
              Adv: ₹{formatCurrency(row.advance_paid)}
            </div>
          )}
        </div>
      ),
    },
    {
      header: 'Balance Due',
      render: (row) =>
        Number(row.advance_credit || 0) > 0 ? (
          <span style={{ fontWeight: '700', color: '#10b981' }}>
            Adv Credit ₹{formatCurrency(row.advance_credit)}
          </span>
        ) : (
          <span style={{ fontWeight: '700', color: Number(row.balance_due || 0) > 0 ? '#f59e0b' : 'var(--text-secondary)' }}>
            ₹{formatCurrency(row.balance_due)}
          </span>
        ),
    },
    {
      header: 'Transactions',
      render: (row) => (
        <span className="badge badge-role">{row.schoolPayments.length} Payment(s)</span>
      ),
    },
    {
      header: 'Action',
      render: (row) => (
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => {
            setSelectedSchoolId(row.id);
            setSearch('');
            setTypeFilter('all');
          }}
        >
          View History <ArrowRight size={13} />
        </button>
      ),
    },
  ];

  const paymentColumns = [
    {
      header: 'Receipt No',
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Receipt size={16} color="#06b6d4" />
          <strong style={{ color: 'var(--text-primary)' }}>{row.receipt_number}</strong>
        </div>
      ),
    },
    {
      header: 'Amount',
      render: (row) => (
        <span style={{ fontWeight: '700', fontSize: '1rem', color: '#10b981' }}>
          ₹{formatCurrency(row.amount)}
        </span>
      ),
    },
    {
      header: 'Date',
      accessor: 'payment_date',
    },
    {
      header: 'Mode & Type',
      render: (row) => (
        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="badge badge-role">{row.payment_mode}</span>
          <span
            className="badge"
            style={{
              background: row.payment_type === 'advance' ? 'rgba(16, 185, 129, 0.14)' : 'rgba(79, 70, 229, 0.12)',
              color: row.payment_type === 'advance' ? '#10b981' : '#818cf8',
              border: `1px solid ${row.payment_type === 'advance' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(79, 70, 229, 0.25)'}`,
              textTransform: 'capitalize',
            }}
          >
            {row.payment_type === 'advance' ? 'Advance' : 'Regular'}
          </span>
        </div>
      ),
    },
    {
      header: 'Status',
      render: (row) => <span className={`badge badge-${row.status}`}>{row.status}</span>,
    },
    {
      header: 'Action',
      render: (row) => (
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => handleOpenEditModal(row)}
          style={{ padding: '0.28rem 0.55rem', fontSize: '0.74rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
          title={`Edit ${row.receipt_number}`}
        >
          <Edit2 size={12} /> Edit
        </button>
      ),
    },
  ];

  const headerBarContent = (
    <div className="page-header">
      <div>
        <h1 className="page-title">
          <CreditCard size={28} color="#4f46e5" />{' '}
          {selectedSchool ? selectedSchool.name : 'Platform Payment History'}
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

        <button className="btn btn-primary" onClick={handleOpenRecordModal}>
          <Plus size={16} /> Record Payment
        </button>
        {!selectedSchool && <NavbarProfileBadge />}
      </div>
    </div>
  );

  return (
    <div>
      {selectedSchool ? (
        <div className="sticky-page-navbar">
          <div className="sticky-nav-back-row">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setSelectedSchoolId(null);
                setSearch('');
                setTypeFilter('all');
              }}
            >
              <ArrowLeft size={15} /> Back to Schools
            </button>
            <NavbarProfileBadge />
          </div>
          {headerBarContent}
        </div>
      ) : (
        headerBarContent
      )}

      {selectedSchool && (
        <div className="stats-grid compact-stats-grid" style={{ marginBottom: '1rem' }}>
          <StatsCard
            title="Total Card Price"
            value={`₹${formatCurrency(selectedSchool.total_card_amount)}`}
            icon={Wallet}
            color="#6366f1"
            trend={`${selectedSchool.total_students || 0} Stu + ${selectedSchool.total_teachers || 0} Tch`}
          />
          <StatsCard
            title="Advance Paid"
            value={`₹${formatCurrency(selectedSchool.advance_paid)}`}
            icon={CheckCircle2}
            color="#10b981"
            trend="Deducted from total bill"
          />
          <StatsCard
            title="Regular Paid"
            value={`₹${formatCurrency(
              selectedSchool.regular_paid ??
                Math.max(0, Number(selectedSchool.total_paid || 0) - Number(selectedSchool.advance_paid || 0))
            )}`}
            icon={Receipt}
            color="#06b6d4"
            trend={`${selectedSchool.schoolPayments.filter((p) => (p.payment_type || 'regular') !== 'advance').length} regular payment(s)`}
          />
          <StatsCard
            title={Number(selectedSchool.advance_credit || 0) > 0 ? 'Advance Credit' : 'Balance Due'}
            value={`₹${formatCurrency(
              Number(selectedSchool.advance_credit || 0) > 0
                ? selectedSchool.advance_credit
                : selectedSchool.balance_due
            )}`}
            icon={Clock}
            color={Number(selectedSchool.advance_credit || 0) > 0 ? '#10b981' : '#f59e0b'}
            trend={Number(selectedSchool.advance_credit || 0) > 0 ? 'Available advance balance' : 'Remaining payable'}
          />
        </div>
      )}

      {/* Filter / Search Bar */}
      <div className="glass-card filter-bar" style={{ padding: '0.65rem 0.85rem', marginBottom: '1rem' }}>
        <input
          type="text"
          className="filter-control"
          placeholder={
            selectedSchool
              ? 'Search receipts by number or mode...'
              : 'Search school by name, code, or city...'
          }
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ minWidth: '240px', flex: 1 }}
        />
        {selectedSchool && (
          <select
            className="filter-control"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            style={{ minWidth: '160px' }}
          >
            <option value="all">All Payment Types</option>
            <option value="regular">Regular Payments</option>
            <option value="advance">Advance Payments</option>
          </select>
        )}
        {(search || (selectedSchool && typeFilter !== 'all')) && (
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setSearch('');
              setTypeFilter('all');
            }}
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* Level 1: School-Wise Summary OR Level 2: Selected School's Payment History */}
      {!selectedSchool ? (
        viewMode === 'card' ? (
          loading ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-secondary)' }}>
              Loading schools payment summary...
            </div>
          ) : filteredSchoolGroups.length === 0 ? (
            <div className="glass-card" style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-secondary)' }}>
              No schools found matching your search.
            </div>
          ) : (
            <div className="items-grid compact-items-grid">
              {filteredSchoolGroups.map((schoolItem) => (
                <div
                  key={schoolItem.id}
                  className="entity-card"
                  style={{ cursor: 'pointer' }}
                  onClick={() => {
                    setSelectedSchoolId(schoolItem.id);
                    setSearch('');
                    setTypeFilter('all');
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem', gap: '0.45rem', flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', minWidth: 0 }}>
                        <div
                          style={{
                            width: '30px',
                            height: '30px',
                            borderRadius: '8px',
                            background: 'rgba(79, 70, 229, 0.14)',
                            color: '#818cf8',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            border: '1px solid rgba(79, 70, 229, 0.28)',
                          }}
                        >
                          <Building2 size={15} />
                        </div>
                        {schoolItem.city && (
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: '500', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {schoolItem.city}
                          </div>
                        )}
                      </div>
                      <span className="badge badge-role" style={{ flexShrink: 0, fontSize: '0.68rem', padding: '0.18rem 0.5rem' }}>
                        {schoolItem.schoolPayments.length} {schoolItem.schoolPayments.length === 1 ? 'Payment' : 'Payments'}
                      </span>
                    </div>

                    <div
                      style={{
                        fontWeight: '700',
                        color: 'var(--text-primary)',
                        fontSize: '0.88rem',
                        lineHeight: 1.3,
                        marginBottom: '0.55rem',
                        wordBreak: 'break-word',
                      }}
                    >
                      {schoolItem.name}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', fontSize: '0.76rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', padding: '0.35rem 0.55rem', background: 'var(--bg-card-subtle)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>Total Card Bill</span>
                        <strong style={{ color: '#6366f1', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>₹{formatCurrency(schoolItem.total_card_amount)}</strong>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          <Table
            columns={schoolListColumns}
            data={filteredSchoolGroups}
            loading={loading}
            emptyMessage="No schools found."
          />
        )
      ) : viewMode === 'card' ? (
        loading ? (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-secondary)' }}>
            Loading payments...
          </div>
        ) : filteredSchoolPayments.length === 0 ? (
          <div className="glass-card" style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-secondary)' }}>
            No payment records found for {selectedSchool.name}.
          </div>
        ) : (
          <div className="items-grid compact-items-grid">
            {filteredSchoolPayments.map((payment) => (
              <div key={payment.id} className="entity-card">
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem', gap: '0.4rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                      <div
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: 'var(--radius-sm)',
                          background: 'rgba(6, 182, 212, 0.15)',
                          color: '#06b6d4',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          border: '1px solid rgba(6, 182, 212, 0.3)',
                        }}
                      >
                        <Receipt size={16} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Receipt No</div>
                        <strong style={{ color: 'var(--text-primary)', fontSize: '0.84rem' }}>{payment.receipt_number}</strong>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexShrink: 0 }}>
                      <span className={`badge badge-${payment.status}`} style={{ textTransform: 'capitalize', fontSize: '0.68rem', padding: '0.18rem 0.45rem' }}>
                        {payment.status}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(payment)}
                        title={`Edit ${payment.receipt_number}`}
                        aria-label={`Edit ${payment.receipt_number}`}
                        style={{
                          width: '24px',
                          height: '24px',
                          borderRadius: '6px',
                          border: '1px solid var(--border-color)',
                          background: 'var(--bg-card-subtle)',
                          color: 'var(--primary, #6C5CE7)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                        }}
                      >
                        <Edit2 size={12} />
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.35rem 0.55rem', background: 'var(--bg-card-subtle)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                      <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>Amount Paid:</span>
                      <span style={{ fontWeight: '700', fontSize: '0.96rem', color: '#10b981' }}>
                        ₹{formatCurrency(payment.amount)}
                      </span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-secondary)', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                      <span>Date: <strong>{payment.payment_date}</strong></span>
                      <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
                        <span
                          className="badge"
                          style={{
                            fontSize: '0.66rem',
                            padding: '0.14rem 0.4rem',
                            background: payment.payment_type === 'advance' ? 'rgba(16, 185, 129, 0.14)' : 'rgba(79, 70, 229, 0.12)',
                            color: payment.payment_type === 'advance' ? '#10b981' : '#818cf8',
                            border: `1px solid ${payment.payment_type === 'advance' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(79, 70, 229, 0.25)'}`,
                          }}
                        >
                          {payment.payment_type === 'advance' ? 'Advance' : 'Regular'}
                        </span>
                        <span className="badge badge-role" style={{ fontSize: '0.66rem', padding: '0.14rem 0.4rem' }}>{payment.payment_mode}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <Table
          columns={paymentColumns}
          data={filteredSchoolPayments}
          loading={loading}
          emptyMessage={`No payment records found for ${selectedSchool.name}.`}
        />
      )}

      {/* Record / Edit Payment Modal */}
      <Modal
        isOpen={isRecordModalOpen}
        onClose={() => {
          setIsRecordModalOpen(false);
          setEditingPayment(null);
          setFormError('');
        }}
        title={editingPayment ? `Edit Receipt — ${editingPayment.receipt_number}` : 'Record New Payment / Receipt'}
        maxWidth="540px"
      >
        <form onSubmit={handleRecordPayment}>
          {formError && (
            <div className="badge-inactive" style={{ padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem', fontSize: '0.85rem' }}>
              {formError}
            </div>
          )}
          <div className="form-group">
            <label className="form-label">School *</label>
            <select
              className="form-control"
              value={formData.school}
              onChange={(e) => setFormData({ ...formData, school: e.target.value })}
              required
            >
              <option value="">Select Institution...</option>
              {schools.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          {selectedModalSchool && (
            <div
              style={{
                padding: '0.65rem 0.85rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-glass)',
                border: '1px solid var(--border-color)',
                marginBottom: '1rem',
                fontSize: '0.78rem',
                display: 'flex',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.5rem',
              }}
            >
              <span>Total Card Bill: <strong>₹{Number(selectedModalSchool.total_card_amount || 0).toLocaleString('en-IN')}</strong></span>
              <span style={{ color: '#10b981' }}>Advance: <strong>₹{Number(selectedModalSchool.advance_paid || 0).toLocaleString('en-IN')}</strong></span>
              <span style={{ color: '#f59e0b' }}>Due: <strong>₹{Number(selectedModalSchool.balance_due || 0).toLocaleString('en-IN')}</strong></span>
            </div>
          )}

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Payment Type *</label>
              <select
                className="form-control"
                value={formData.payment_type}
                onChange={(e) => setFormData({ ...formData, payment_type: e.target.value })}
              >
                <option value="regular">Regular Payment</option>
                <option value="advance">Advance Payment (Deducts from total)</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Amount (₹) *</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                className="form-control"
                placeholder="e.g. 15000"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Payment Date *</label>
              <input
                type="date"
                className="form-control"
                value={formData.payment_date}
                onChange={(e) => setFormData({ ...formData, payment_date: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Payment Mode</label>
              <select
                className="form-control"
                value={formData.payment_mode}
                onChange={(e) => setFormData({ ...formData, payment_mode: e.target.value })}
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="QR">QR</option>
                <option value="Card">Card (Debit/Credit)</option>
                <option value="Bank Transfer">Bank Transfer (NEFT/IMPS/RTGS)</option>
                <option value="Cheque">Demand Draft / Cheque</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Payment Status</label>
            <select
              className="form-control"
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            >
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
            </select>
          </div>

          <div className="modal-footer" style={{ background: 'transparent' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setIsRecordModalOpen(false);
                setEditingPayment(null);
              }}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting
                ? 'Saving...'
                : editingPayment
                ? 'Update Payment'
                : 'Save'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default PaymentHistory;
