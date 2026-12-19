import React, { useState, useEffect, useRef, useCallback } from 'react';
import { adminApi } from '../../api/adminApi';
import { StatsCard } from '../../components/StatsCard';
import { Table } from '../../components/Table';
import {
  Building2,
  CreditCard,
  Plus,
  ArrowUpRight,
  LayoutGrid,
  List,
  MapPin,
  CheckCircle2,
  Bell,
  BellRing,
  Volume2,
  VolumeX,
  Check,
  GraduationCap,
  Users,
  Printer,
  Clock,
  Wallet,
  ShieldCheck,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const formatCurrency = (val) => {
  const num = Number(val) || 0;
  const rounded = Math.round(num * 100) / 100;
  return rounded.toLocaleString('en-IN', {
    minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
    maximumFractionDigits: 2,
  });
};

const DEFAULT_STUDENT_COUNTS = {
  pending: 0,
  approved: 0,
  printed: 0,
  delivered: 0,
  completed: 0,
};

const DEFAULT_TEACHER_COUNTS = {
  pending: 0,
  approved: 0,
  printed: 0,
  delivered: 0,
};

const PIPELINE_STAGES = [
  { key: 'pending', label: 'Pending', color: '#f59e0b' },
  { key: 'approved', label: 'Approved', color: '#00BFA6' },
  { key: 'printed', label: 'Printed', color: '#6C5CE7' },
  { key: 'delivered', label: 'Delivered', color: '#06b6d4' },
  { key: 'completed', label: 'Completed', color: '#10b981' },
];

const SOUND_PREF_KEY = 'techravisha_admin_notif_sound';
const ACK_MAP_KEY = 'techravisha_admin_approved_notif_ack';
const POLL_INTERVAL_MS = 15000;

const getApprovalSignature = (school) =>
  `${school.id}:${school.total_students || 0}:${school.approved_students_count || 0}`;

const loadAckMap = () => {
  try {
    const raw = localStorage.getItem(ACK_MAP_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const saveAckMap = (map) => {
  try {
    localStorage.setItem(ACK_MAP_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota issues
  }
};

/**
 * Play a gentle multi-note notification chime using Web Audio API.
 * Returns true if audio played immediately, false if browser suspended AudioContext.
 */
async function playApprovalChime(audioCtxRef) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
    }
    if (ctx.state !== 'running') {
      return false;
    }

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5 -> E5 -> G5
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.11;
      const stop = start + 0.34;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.14, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, stop);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(stop);
    });
    return true;
  } catch {
    return false;
  }
}

export const AdminDashboard = () => {
  const [stats, setStats] = useState({
    total_schools: 0,
    active_schools: 0,
    inactive_schools: 0,
    total_students: 0,
    total_teachers: 0,
    total_revenue: 0,
    regular_revenue: 0,
    advance_revenue: 0,
    total_billed: 0,
    pending_dues: 0,
    advance_credit: 0,
    pending_payments_amount: 0,
    pending_payments_count: 0,
    student_status_counts: DEFAULT_STUDENT_COUNTS,
    teacher_status_counts: DEFAULT_TEACHER_COUNTS,
    approved_schools: [],
  });
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('card'); // 'card' or 'table'
  const [soundEnabled, setSoundEnabled] = useState(() => {
    try {
      const saved = localStorage.getItem(SOUND_PREF_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [ackMap, setAckMap] = useState(loadAckMap);
  const [pendingSoundReplay, setPendingSoundReplay] = useState(false);

  const navigate = useNavigate();
  const audioCtxRef = useRef(null);
  const chimedSignaturesRef = useRef(new Set());
  const ackMapRef = useRef(ackMap);
  ackMapRef.current = ackMap;
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const triggerChimeIfAllowed = useCallback(async () => {
    if (!soundEnabledRef.current) return;
    const played = await playApprovalChime(audioCtxRef);
    setPendingSoundReplay(!played);
  }, []);

  const fetchStats = useCallback(
    async ({ silent = false } = {}) => {
      try {
        if (!silent) setLoading(true);
        const res = await adminApi.getStats();
        const data = res.data || {};
        const approvedList = Array.isArray(data.approved_schools)
          ? data.approved_schools
          : [];

        setStats({
          total_schools: data.total_schools || 0,
          active_schools: data.active_schools || 0,
          inactive_schools: data.inactive_schools || 0,
          total_students: data.total_students || 0,
          total_teachers: data.total_teachers || 0,
          total_revenue: data.total_revenue || 0,
          regular_revenue: data.regular_revenue || 0,
          advance_revenue: data.advance_revenue || 0,
          total_billed: data.total_billed || 0,
          pending_dues: data.pending_dues || 0,
          advance_credit: data.advance_credit || 0,
          pending_payments_amount: data.pending_payments_amount || 0,
          pending_payments_count: data.pending_payments_count || 0,
          student_status_counts: {
            ...DEFAULT_STUDENT_COUNTS,
            ...(data.student_status_counts || {}),
          },
          teacher_status_counts: {
            ...DEFAULT_TEACHER_COUNTS,
            ...(data.teacher_status_counts || {}),
          },
          approved_schools: approvedList,
        });

        // Detect unread approved schools that haven't been chimed in this visit yet
        const currentAck = ackMapRef.current;
        let shouldChime = false;
        approvedList.forEach((school) => {
          const sig = getApprovalSignature(school);
          const isRead = currentAck[String(school.id)] === sig;
          if (!isRead && !chimedSignaturesRef.current.has(sig)) {
            chimedSignaturesRef.current.add(sig);
            shouldChime = true;
          }
        });

        if (shouldChime) {
          triggerChimeIfAllowed();
        }
      } catch (err) {
        console.error('Failed to load admin stats:', err);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [triggerChimeIfAllowed]
  );

  useEffect(() => {
    fetchStats({ silent: false });
    const interval = setInterval(() => fetchStats({ silent: true }), POLL_INTERVAL_MS);
    const onFocus = () => fetchStats({ silent: true });
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [fetchStats]);

  // If browser blocked Web Audio autoplay on cold refresh, play as soon as user interacts
  useEffect(() => {
    if (!pendingSoundReplay || !soundEnabled) return undefined;
    const unlockAndPlay = async () => {
      const ok = await playApprovalChime(audioCtxRef);
      if (ok) {
        setPendingSoundReplay(false);
      }
    };
    window.addEventListener('pointerdown', unlockAndPlay, { once: true });
    window.addEventListener('keydown', unlockAndPlay, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockAndPlay);
      window.removeEventListener('keydown', unlockAndPlay);
    };
  }, [pendingSoundReplay, soundEnabled]);

  const handleToggleSound = async () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    try {
      localStorage.setItem(SOUND_PREF_KEY, String(next));
    } catch {
      // Ignore storage error
    }
    if (next) {
      const ok = await playApprovalChime(audioCtxRef);
      setPendingSoundReplay(!ok);
    } else {
      setPendingSoundReplay(false);
    }
  };

  const approvedSchools = stats.approved_schools || [];
  const unreadNotifications = approvedSchools.filter(
    (s) => ackMap[String(s.id)] !== getApprovalSignature(s)
  );

  const handleDismissNotification = (school) => {
    const sig = getApprovalSignature(school);
    const next = { ...ackMap, [String(school.id)]: sig };
    setAckMap(next);
    saveAckMap(next);
  };

  const handleMarkAllRead = () => {
    const next = { ...ackMap };
    approvedSchools.forEach((s) => {
      next[String(s.id)] = getApprovalSignature(s);
    });
    setAckMap(next);
    saveAckMap(next);
  };

  const schoolColumns = [
    {
      header: 'School Name',
      render: (row) => (
        <div>
          <div style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{row.name}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            Principal: {row.principal_name || 'Not assigned'}
          </div>
        </div>
      ),
    },
    {
      header: 'City & State',
      render: (row) => (row.city ? `${row.city}${row.state ? `, ${row.state}` : ''}` : 'N/A'),
    },
    {
      header: 'Students Card Status',
      render: (row) => (
        <span
          className="badge badge-printed"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
        >
          <CheckCircle2 size={12} /> {row.approved_students_count}/{row.total_students} Approved
        </span>
      ),
    },
    {
      header: 'Status',
      render: (row) => <span className={`badge badge-${row.status}`}>{row.status}</span>,
    },
    {
      header: 'Actions',
      render: (row) => (
        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => navigate(`/admin/schools/${row.id}/students`)}
          >
            <GraduationCap size={14} /> Students
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => navigate(`/admin/schools/${row.id}`)}
          >
            View Details <ArrowUpRight size={14} />
          </button>
        </div>
      ),
    },
  ];

  const stuCounts = stats.student_status_counts || DEFAULT_STUDENT_COUNTS;
  const tchCounts = stats.teacher_status_counts || DEFAULT_TEACHER_COUNTS;
  const totalReadyToPrint = (stuCounts.approved || 0) + (tchCounts.approved || 0);
  const totalAwaitingDelivery = (stuCounts.printed || 0) + (tchCounts.printed || 0);
  const totalCardsIssued =
    (stuCounts.printed || 0) +
    (stuCounts.delivered || 0) +
    (stuCounts.completed || 0) +
    (tchCounts.printed || 0) +
    (tchCounts.delivered || 0);

  const renderPipelineRow = (label, icon, total, countsObj, stages) => {
    const safeTotal = Math.max(total, 1);
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', fontWeight: '700', color: 'var(--text-primary)' }}>
            {icon}
            <span>{label}</span>
          </span>
          <span style={{ fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-secondary)' }}>
            {total.toLocaleString('en-IN')} Total
          </span>
        </div>
        <div className="admin-pipeline-track" title={`${label} status distribution`}>
          {stages.map((stage) => {
            const count = countsObj[stage.key] || 0;
            if (!count || !total) return null;
            const pct = (count / safeTotal) * 100;
            return (
              <div
                key={stage.key}
                style={{
                  width: `${pct}%`,
                  background: stage.color,
                  minWidth: '4px',
                  transition: 'width 0.35s ease',
                }}
                title={`${stage.label}: ${count}`}
              />
            );
          })}
        </div>
        <div className="admin-pipeline-pills">
          {stages.map((stage) => {
            const count = countsObj[stage.key] || 0;
            return (
              <span key={stage.key} className="admin-stage-pill">
                <span
                  style={{
                    width: '7px',
                    height: '7px',
                    borderRadius: '50%',
                    background: stage.color,
                    flexShrink: 0,
                  }}
                />
                <span style={{ color: 'var(--text-secondary)', fontWeight: '500' }}>{stage.label}:</span>
                <strong>{count.toLocaleString('en-IN')}</strong>
              </span>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <Building2 size={26} color="var(--primary, #6C5CE7)" /> Super Admin Overview
          </h1>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/admin/payments')}>
            <CreditCard size={14} /> Payments
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/admin/schools')}>
            <Building2 size={14} /> Schools
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => navigate('/admin/schools?add=true')}>
            <Plus size={15} /> Register School
          </button>
        </div>
      </div>

      {/* Primary KPI Cards */}
      <div className="stats-grid compact-stats-grid">
        <StatsCard
          title="Total Schools"
          value={stats.total_schools.toLocaleString('en-IN')}
          icon={Building2}
          color="#6C5CE7"
          trend={`${stats.active_schools} Active • ${stats.inactive_schools} Inactive`}
          onClick={() => navigate('/admin/schools')}
        />
        <StatsCard
          title="Revenue & Dues"
          value={`₹${formatCurrency(stats.total_revenue)}`}
          icon={Wallet}
          color="#10b981"
          trend={`Due: ₹${formatCurrency(stats.pending_dues)}`}
          onClick={() => navigate('/admin/payments')}
        />
      </div>

      {/* Dashboard Notification Center (With Sound Alert for 100% Approved Schools) */}
      <div
        className="glass-card"
        style={{
          marginTop: '0.75rem',
          padding: '0.7rem 0.95rem',
          borderLeft:
            unreadNotifications.length > 0
              ? '4px solid var(--secondary, #00BFA6)'
              : '4px solid var(--border-color)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.6rem',
            marginBottom: unreadNotifications.length > 0 ? '0.6rem' : 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '10px',
                background:
                  unreadNotifications.length > 0
                    ? 'rgba(0, 191, 166, 0.14)'
                    : 'rgba(108, 92, 231, 0.12)',
                color: unreadNotifications.length > 0 ? '#00BFA6' : 'var(--primary, #6C5CE7)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {unreadNotifications.length > 0 ? <BellRing size={17} /> : <Bell size={17} />}
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                  Approval Notifications
                </h3>
                {unreadNotifications.length > 0 && (
                  <span
                    className="badge badge-printed"
                    style={{ fontSize: '0.7rem', padding: '0.12rem 0.5rem' }}
                  >
                    {unreadNotifications.length} New
                  </span>
                )}
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                {unreadNotifications.length > 0
                  ? 'Schools below have 100% of their students approved and ready for printing.'
                  : 'All school approval notifications are caught up.'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleToggleSound}
              title={soundEnabled ? 'Mute notification sound' : 'Enable notification sound'}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.76rem',
                color: soundEnabled ? '#00BFA6' : 'var(--text-muted)',
              }}
            >
              {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
              <span>{soundEnabled ? 'Sound On' : 'Muted'}</span>
            </button>

            {unreadNotifications.length > 0 && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleMarkAllRead}
                style={{ fontSize: '0.76rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
              >
                <Check size={13} /> Mark All Read
              </button>
            )}
          </div>
        </div>

        {unreadNotifications.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
            {unreadNotifications.map((school) => (
              <div
                key={school.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '10px',
                  background: 'var(--bg-glass)',
                  border: '1px solid rgba(0, 191, 166, 0.28)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
                  <CheckCircle2 size={16} color="#00BFA6" style={{ flexShrink: 0 }} />
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-primary)' }}>
                    <strong>{school.name}</strong> — all{' '}
                    <strong>{school.total_students}</strong> students have{' '}
                    <span style={{ color: '#00BFA6', fontWeight: '700' }}>Approved</span> card status.
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      handleDismissNotification(school);
                      navigate(`/admin/schools/${school.id}`);
                    }}
                    style={{ fontSize: '0.75rem' }}
                  >
                    Open Profile <ArrowUpRight size={13} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleDismissNotification(school)}
                    title="Mark notification as read"
                    style={{ fontSize: '0.75rem' }}
                  >
                    <Check size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Platform ID Card Pipeline + Billing & Operations Snapshot */}
      <div className="admin-ops-grid">
        {/* Left: ID Card Production Pipeline */}
        <div className="glass-card" style={{ padding: '0.9rem 1rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Printer size={17} color="var(--primary, #6C5CE7)" />
              <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                ID Card Production Pipeline
              </h3>
            </div>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              <span className="badge badge-approved" style={{ fontSize: '0.7rem' }}>
                {totalReadyToPrint} Ready to Print
              </span>
              <span className="badge badge-printed" style={{ fontSize: '0.7rem' }}>
                {totalAwaitingDelivery} Awaiting Delivery
              </span>
            </div>
          </div>

          {renderPipelineRow(
            'Students ID Cards',
            <GraduationCap size={15} color="#00BFA6" />,
            stats.total_students,
            stuCounts,
            PIPELINE_STAGES
          )}

          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '0.75rem' }}>
            {renderPipelineRow(
              'Teachers ID Cards',
              <Users size={15} color="#06b6d4" />,
              stats.total_teachers,
              tchCounts,
              PIPELINE_STAGES.filter((s) => s.key !== 'completed')
            )}
          </div>
        </div>

        {/* Right: Billing & Operations Snapshot */}
        <div className="glass-card" style={{ padding: '0.9rem 1rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.8rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.65rem', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <CreditCard size={17} color="#00BFA6" />
                <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                  Billing &amp; Dispatch Summary
                </h3>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => navigate('/admin/payments')}
                style={{ fontSize: '0.72rem' }}
              >
                Ledger <ArrowUpRight size={12} />
              </button>
            </div>

            <div className="admin-billing-mini-grid">
              <div className="admin-billing-mini-box">
                <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Total Card Billed</div>
                <div style={{ fontSize: '1.05rem', fontWeight: '700', color: 'var(--text-primary)', marginTop: '0.12rem' }}>
                  ₹{formatCurrency(stats.total_billed)}
                </div>
                <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '0.12rem' }}>
                  {totalCardsIssued.toLocaleString('en-IN')} Cards Printed/Issued
                </div>
              </div>

              <div className="admin-billing-mini-box">
                <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Pending School Dues</div>
                <div
                  style={{
                    fontSize: '1.05rem',
                    fontWeight: '700',
                    color: stats.pending_dues > 0 ? '#f59e0b' : '#10b981',
                    marginTop: '0.12rem',
                  }}
                >
                  ₹{formatCurrency(stats.pending_dues)}
                </div>
                <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '0.12rem' }}>
                  {stats.advance_credit > 0
                    ? `Advance Credit: ₹${formatCurrency(stats.advance_credit)}`
                    : 'Across all schools'}
                </div>
              </div>

              <div className="admin-billing-mini-box">
                <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Regular Collected</div>
                <div style={{ fontSize: '0.98rem', fontWeight: '700', color: '#00BFA6', marginTop: '0.12rem' }}>
                  ₹{formatCurrency(stats.regular_revenue)}
                </div>
              </div>

              <div className="admin-billing-mini-box">
                <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Advance Collected</div>
                <div style={{ fontSize: '0.98rem', fontWeight: '700', color: '#818cf8', marginTop: '0.12rem' }}>
                  ₹{formatCurrency(stats.advance_revenue)}
                </div>
              </div>
            </div>
          </div>

          <div
            style={{
              borderTop: '1px solid var(--border-subtle)',
              paddingTop: '0.65rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '0.45rem',
            }}
          >
            <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <Clock size={13} color="#f59e0b" />
              <span>
                Pending Approval Txns: <strong>{stats.pending_payments_count}</strong>
                {stats.pending_payments_amount > 0 ? ` (₹${formatCurrency(stats.pending_payments_amount)})` : ''}
              </span>
            </div>
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => navigate('/admin/profile-security')}
                style={{ fontSize: '0.72rem' }}
              >
                <ShieldCheck size={13} /> Security
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Approved Student Schools Section (Only schools where total students are approved) */}
      <div style={{ marginTop: '1rem' }}>
        <div className="section-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0 }}>Approved Student Schools</h2>
            <span className="badge badge-printed" style={{ fontSize: '0.74rem' }}>
              {approvedSchools.length} Ready
            </span>
          </div>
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
              Loading approved schools...
            </div>
          ) : approvedSchools.length === 0 ? (
            <div className="glass-card" style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-secondary)' }}>
              No schools have all students&apos; ID cards approved yet.
            </div>
          ) : (
            <div className="items-grid">
              {approvedSchools.map((school) => (
                <div key={school.id} className="entity-card">
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      width: '32px',
                      height: '3px',
                      background: 'linear-gradient(90deg, transparent, rgba(0, 191, 166, 0.75), transparent)',
                      borderRadius: '0 0 3px 3px',
                    }}
                  />
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.45rem', gap: '0.45rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                        <div
                          style={{
                            width: '34px',
                            height: '36px',
                            borderRadius: '8px',
                            background: 'linear-gradient(135deg, rgba(108, 92, 231, 0.22), rgba(0, 191, 166, 0.2))',
                            color: '#818cf8',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            border: '1.5px solid rgba(108, 92, 231, 0.35)',
                            boxShadow: '0 2px 6px rgba(0, 0, 0, 0.15)',
                            overflow: 'hidden',
                          }}
                        >
                          {school.logo ? (
                            <img
                              src={school.logo}
                              alt={school.name}
                              style={{ width: '100%', height: '100%', objectFit: 'contain', background: '#fff' }}
                            />
                          ) : (
                            <Building2 size={17} />
                          )}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <h4 style={{ margin: 0, fontSize: '0.88rem', fontWeight: '700', color: 'var(--text-primary)', wordBreak: 'break-word', lineHeight: 1.2 }}>
                            {school.name}
                          </h4>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '3px', marginTop: '2px' }}>
                            <MapPin size={10} style={{ color: '#06b6d4' }} />
                            <span>{school.city ? `${school.city}${school.state ? `, ${school.state}` : ''}` : 'Location unlisted'}</span>
                          </div>
                        </div>
                      </div>
                      <span className={`badge badge-${school.status}`} style={{ textTransform: 'capitalize', flexShrink: 0, display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                        <span className={`pulse-dot ${school.status === 'active' ? 'active' : ''}`} style={{ width: '5px', height: '5px' }} />
                        <span>{school.status}</span>
                      </span>
                    </div>

                    <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                      Principal: <strong style={{ color: '#06b6d4' }}>{school.principal_name || 'Not assigned'}</strong>
                    </div>

                    <div style={{ marginBottom: '0.55rem' }}>
                      <span
                        className="badge badge-printed"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.7rem' }}
                      >
                        <CheckCircle2 size={11} />
                        <span>
                          {school.approved_students_count}/{school.total_students} Students Approved
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className="entity-card-actions" style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      className="btn btn-secondary btn-sm"
                      style={{ flex: 1, justifyContent: 'center' }}
                      onClick={() => navigate(`/admin/schools/${school.id}/students`)}
                    >
                      <GraduationCap size={14} /> Students
                    </button>
                    <button
                      className="btn btn-secondary btn-sm"
                      style={{ flex: 1, justifyContent: 'center' }}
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
            data={approvedSchools}
            loading={loading}
            emptyMessage="No schools have all students' ID cards approved yet."
          />
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
