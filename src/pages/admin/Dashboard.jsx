import React, { useState, useEffect } from 'react';
import { adminApi } from '../../api/adminApi';
import { StatsCard } from '../../components/StatsCard';
import { Table } from '../../components/Table';
import { Building2, CreditCard, Plus, ArrowUpRight, LayoutGrid, List, MapPin } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const AdminDashboard = () => {
  const [stats, setStats] = useState({
    total_schools: 0,
    active_schools: 0,
    total_students: 0,
    total_teachers: 0,
    total_revenue: 0,
    recent_schools: [],
  });
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('card'); // 'card' or 'table'
  const navigate = useNavigate();

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await adminApi.getStats();
      setStats(res.data);
    } catch (err) {
      console.error('Failed to load admin stats:', err);
    } finally {
      setLoading(false);
    }
  };

  const schoolColumns = [
    {
      header: 'School Name',
      render: (row) => (
        <div>
          <div style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{row.name}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Principal: {row.principal_name || 'Not assigned'}</div>
        </div>
      ),
    },
    {
      header: 'City & State',
      render: (row) => `${row.city || 'N/A'}, ${row.state || ''}`,
    },
    {
      header: 'Status',
      render: (row) => (
        <span className={`badge badge-${row.status}`}>
          {row.status}
        </span>
      ),
    },
    {
      header: 'Actions',
      render: (row) => (
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => navigate(`/admin/schools/${row.id}`)}
        >
          View Details <ArrowUpRight size={14} />
        </button>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <Building2 size={28} color="#4f46e5" /> Super Admin Overview
          </h1>
          <p className="page-subtitle">Platform-wide statistics, active tenant schools, and revenue</p>
        </div>
        <div>
          <button className="btn btn-primary" onClick={() => navigate('/admin/schools?add=true')}>
            <Plus size={16} /> Register School
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <StatsCard
          title="Total Schools"
          value={stats.total_schools}
          icon={Building2}
          color="#4f46e5"
          trend={`${stats.active_schools} Active Institutions`}
        />
        <StatsCard
          title="Platform Revenue"
          value={`₹${stats.total_revenue.toLocaleString('en-IN')}`}
          icon={CreditCard}
          color="#10b981"
          trend="Completed payments"
        />
      </div>

      {/* Recent Schools Section */}
      <div style={{ marginTop: '2rem' }}>
        <div className="section-header">
          <h2>Recently Registered Schools</h2>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <div className="view-toggle">
              <button
                type="button"
                className={`view-toggle-btn ${viewMode === 'card' ? 'active' : ''}`}
                onClick={() => setViewMode('card')}
                title="Card Grid View"
              >
                <LayoutGrid size={14} /> Cards
              </button>
              <button
                type="button"
                className={`view-toggle-btn ${viewMode === 'table' ? 'active' : ''}`}
                onClick={() => setViewMode('table')}
                title="Table View"
              >
                <List size={14} /> Table
              </button>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={() => navigate('/admin/schools')}>
              All Schools <ArrowUpRight size={13} />
            </button>
          </div>
        </div>

        {viewMode === 'card' ? (
          loading ? (
            <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-secondary)' }}>
              Loading schools...
            </div>
          ) : (stats.recent_schools || []).length === 0 ? (
            <div className="glass-card" style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-secondary)' }}>
              No schools registered yet.
            </div>
          ) : (
            <div className="items-grid">
              {(stats.recent_schools || []).map((school) => (
                <div key={school.id} className="entity-card">
                  {/* ID Card Top Clip Accent */}
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      width: '32px',
                      height: '3px',
                      background: 'linear-gradient(90deg, transparent, rgba(79, 70, 229, 0.6), transparent)',
                      borderRadius: '0 0 3px 3px',
                    }}
                  />
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.65rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                        <div
                          style={{
                            width: '42px',
                            height: '48px',
                            borderRadius: '8px',
                            background: 'linear-gradient(135deg, rgba(79, 70, 229, 0.25), rgba(6, 182, 212, 0.2))',
                            color: '#818cf8',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            border: '1.5px solid rgba(79, 70, 229, 0.35)',
                            boxShadow: '0 2px 6px rgba(0, 0, 0, 0.2)',
                          }}
                        >
                          <Building2 size={22} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-primary)', wordBreak: 'break-word', lineHeight: 1.2 }}>
                            {school.name}
                          </h4>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '3px', marginTop: '3px' }}>
                            <MapPin size={10} style={{ color: '#06b6d4' }} />
                            <span>{school.city ? `${school.city}, ${school.state || ''}` : 'Location unlisted'}</span>
                          </div>
                        </div>
                      </div>
                      <span className={`badge badge-${school.status}`} style={{ textTransform: 'capitalize', flexShrink: 0, display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <span className={`pulse-dot ${school.status === 'active' ? 'active' : ''}`} style={{ width: '5px', height: '5px' }} />
                        <span>{school.status}</span>
                      </span>
                    </div>

                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.65rem' }}>
                      Principal: <strong style={{ color: '#06b6d4' }}>{school.principal_name || 'Not assigned'}</strong>
                    </div>
                  </div>

                  <div className="entity-card-actions">
                    <button
                      className="btn btn-secondary btn-sm"
                      style={{ width: '100%', justifyContent: 'center' }}
                      onClick={() => navigate(`/admin/schools/${school.id}`)}
                    >
                      View Details <ArrowUpRight size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          <Table
            columns={schoolColumns}
            data={stats.recent_schools || []}
            loading={loading}
            emptyMessage="No schools registered yet."
          />
        )}
      </div>
    </div>
  );
};
export default AdminDashboard;
