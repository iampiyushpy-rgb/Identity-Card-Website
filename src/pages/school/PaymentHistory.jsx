import React, { useState, useEffect } from 'react';
import { schoolApi } from '../../api/schoolApi';
import { useAuth } from '../../context/AuthContext';
import { Table } from '../../components/Table';
import { StatsCard } from '../../components/StatsCard';
import { CreditCard, Receipt, LayoutGrid, List, Wallet, CheckCircle2, Clock } from 'lucide-react';

export const SchoolPaymentHistory = () => {
  const { user } = useAuth();
  const [payments, setPayments] = useState([]);
  const [schoolBilling, setSchoolBilling] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'regular' | 'advance'
  const [viewMode, setViewMode] = useState('card'); // 'card' or 'table'

  useEffect(() => {
    fetchPayments();
  }, []);

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const schoolId = user?.school_id || user?.school;
      const [payRes, schRes] = await Promise.all([
        schoolApi.getPayments(),
        schoolId ? schoolApi.getSchool(schoolId).catch(() => ({ data: null })) : Promise.resolve({ data: null }),
      ]);
      setPayments(payRes.data.results || payRes.data);
      if (schRes?.data) setSchoolBilling(schRes.data);
    } catch (err) {
      console.error('Failed to load payments:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredPayments = payments.filter((p) => {
    if (typeFilter !== 'all' && (p.payment_type || 'regular') !== typeFilter) {
      return false;
    }
    const q = search.toLowerCase();
    return (
      p.receipt_number?.toLowerCase().includes(q) ||
      p.payment_mode?.toLowerCase().includes(q)
    );
  });

  const columns = [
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
          ₹{Number(row.amount).toLocaleString('en-IN')}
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
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <CreditCard size={28} color="#4f46e5" /> Invoices & Payment Receipts
          </h1>
          <p className="page-subtitle">View official payment transaction receipts and ID card order history</p>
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
        </div>
      </div>

      {schoolBilling && (
        <div className="stats-grid compact-stats-grid" style={{ marginBottom: '1rem' }}>
          <StatsCard
            title="Total Card Price"
            value={`₹${Number(schoolBilling.total_card_amount || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`}
            icon={Wallet}
            color="#6366f1"
            trend={`${schoolBilling.total_students || 0} Stu (₹${parseFloat(schoolBilling.card_price ?? 0)}) + ${schoolBilling.total_teachers || 0} Tch (₹${parseFloat(schoolBilling.teacher_card_price ?? 0)})`}
          />
          <StatsCard
            title="Advance Paid"
            value={`₹${Number(schoolBilling.advance_paid || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`}
            icon={CheckCircle2}
            color="#10b981"
            trend={`Total Paid: ₹${Number(schoolBilling.total_paid || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`}
          />
          <StatsCard
            title={Number(schoolBilling.advance_credit || 0) > 0 ? 'Advance Credit' : 'Balance Due'}
            value={`₹${(Number(schoolBilling.advance_credit || 0) > 0
              ? Number(schoolBilling.advance_credit)
              : Number(schoolBilling.balance_due || 0)
            ).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`}
            icon={Clock}
            color={Number(schoolBilling.advance_credit || 0) > 0 ? '#10b981' : '#f59e0b'}
            trend={Number(schoolBilling.advance_credit || 0) > 0 ? 'Available advance balance' : 'After deducting advance & payments'}
          />
        </div>
      )}

      {/* Filter / Search Bar */}
      <div className="glass-card filter-bar" style={{ padding: '0.65rem 0.85rem', marginBottom: '1rem' }}>
        <input
          type="text"
          className="filter-control"
          placeholder="Search receipts by number or mode..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ minWidth: '240px', flex: 1 }}
        />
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
        {(search || typeFilter !== 'all') && (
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

      {/* Conditional Rendering: Card Format vs Table Format */}
      {viewMode === 'card' ? (
        loading ? (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-secondary)' }}>
            Loading receipts...
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="glass-card" style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-secondary)' }}>
            No payments or receipts recorded for your school yet.
          </div>
        ) : (
          <div className="items-grid compact-items-grid">
            {filteredPayments.map((payment) => (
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
                    <span className={`badge badge-${payment.status}`} style={{ textTransform: 'capitalize', fontSize: '0.68rem', padding: '0.18rem 0.45rem' }}>
                      {payment.status}
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.35rem 0.55rem', background: 'var(--bg-card-subtle)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
                      <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>Amount Paid:</span>
                      <span style={{ fontWeight: '700', fontSize: '0.96rem', color: '#10b981' }}>
                        ₹{Number(payment.amount).toLocaleString('en-IN')}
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
          columns={columns}
          data={filteredPayments}
          loading={loading}
          emptyMessage="No payments or receipts recorded for your school yet."
        />
      )}
    </div>
  );
};
export default SchoolPaymentHistory;
