import React, { useState, useEffect, useRef, useCallback } from 'react';
import { adminApi } from '../../api/adminApi';
import { StatsCard } from '../../components/StatsCard';
import { Table } from '../../components/Table';
import { NavbarProfileBadge } from '../../components/NavbarProfileBadge';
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
  BarChart3,
  CalendarDays,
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

const DEFAULT_PRINT_REPORT = {
  today: { total: 0, students: 0, teachers: 0, label: 'Today' },
  yesterday: { total: 0, students: 0, teachers: 0, label: 'Yesterday' },
  week: { total: 0, students: 0, teachers: 0, label: 'Last 7 Days' },
  month: { total: 0, students: 0, teachers: 0, label: 'This Month' },
  daily_breakdown: [],
  monthly_breakdown: [],
  school_breakdown: [],
};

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
    print_report: DEFAULT_PRINT_REPORT,
    approved_schools: [],
  });
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('card'); // 'card' or 'table'
  const [reportTab, setReportTab] = useState('daily'); // 'daily' | 'monthly' | 'schools'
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
  const printReport = stats.print_report || DEFAULT_PRINT_REPORT;
  const dailyBreakdown = printReport.daily_breakdown || [];
  const monthlyBreakdown = printReport.monthly_breakdown || [];
  const schoolBreakdown = printReport.school_breakdown || [];
  const maxDailyTotal = Math.max(1, ...dailyBreakdown.map((d) => d.total || 0));
  const maxMonthlyTotal = Math.max(1, ...monthlyBreakdown.map((m) => m.total || 0));
  const totalCardsIssued =
    (stuCounts.printed || 0) +
    (stuCounts.delivered || 0) +
    (stuCounts.completed || 0) +
    (tchCounts.printed || 0) +
    (tchCounts.delivered || 0);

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
          <NavbarProfileBadge />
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

      {/* ID Card Print Report + Billing & Operations Snapshot */}
      <div className="admin-ops-grid">
        {/* Left: Daily / Weekly / Monthly ID Card Print Report */}
        <div className="glass-card" style={{ padding: '0.9rem 1rem', display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <BarChart3 size={17} color="var(--primary, #6C5CE7)" />
              <div>
                <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                  ID Card Print Report
                </h3>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                  Daily, weekly &amp; monthly card print volume
                </div>
              </div>
            </div>

            <div className="admin-print-tabs" role="tablist" aria-label="Print report breakdown view">
              <button
                type="button"
                role="tab"
                aria-selected={reportTab === 'daily'}
                className={`admin-print-tab-btn ${reportTab === 'daily' ? 'active' : ''}`}
                onClick={() => setReportTab('daily')}
              >
                Daily (7D)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={reportTab === 'monthly'}
                className={`admin-print-tab-btn ${reportTab === 'monthly' ? 'active' : ''}`}
                onClick={() => setReportTab('monthly')}
              >
                Month Wise
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={reportTab === 'schools'}
                className={`admin-print-tab-btn ${reportTab === 'schools' ? 'active' : ''}`}
                onClick={() => setReportTab('schools')}
              >
                Schools
              </button>
            </div>
          </div>

          {/* 4 Summary Tiles: Today, Yesterday, Week, Month */}
          <div className="admin-print-kpis">
            {[
              { key: 'today', title: 'Today', data: printReport.today, accent: '#00BFA6', tab: 'daily' },
              { key: 'yesterday', title: 'Yesterday', data: printReport.yesterday, accent: '#06b6d4', tab: 'daily' },
              { key: 'week', title: 'Last 7 Days', data: printReport.week, accent: '#6C5CE7', tab: 'daily' },
              { key: 'month', title: 'This Month', data: printReport.month, accent: '#f59e0b', tab: 'monthly' },
            ].map((item) => {
              const info = item.data || { total: 0, students: 0, teachers: 0, label: '' };
              return (
                <button
                  key={item.key}
                  type="button"
                  className="admin-print-kpi-card"
                  onClick={() => setReportTab(item.tab)}
                  style={{ '--kpi-accent': item.accent }}
                >
                  <div className="admin-print-kpi-top">
                    <span className="admin-print-kpi-title">{item.title}</span>
                    <span className="admin-print-kpi-dot" />
                  </div>
                  <div className="admin-print-kpi-val">
                    {(info.total || 0).toLocaleString('en-IN')}
                  </div>
                  <div className="admin-print-kpi-sub">
                    Stu: {info.students || 0} • Tch: {info.teachers || 0}
                  </div>
                  <div className="admin-print-kpi-date">{info.label}</div>
                </button>
              );
            })}
          </div>

          {/* Detailed Breakdown List */}
          {reportTab === 'daily' && (
            <div className="admin-print-breakdown">
              <div className="admin-print-breakdown-head">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <CalendarDays size={13} color="var(--primary, #6C5CE7)" />
                  Last 7 Days Print Activity
                </span>
                <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                  <span style={{ color: '#00BFA6', fontWeight: 700 }}>■</span> Students{' '}
                  <span style={{ color: '#6C5CE7', fontWeight: 700, marginLeft: '0.35rem' }}>■</span> Teachers
                </span>
              </div>
              <div className="admin-print-bars">
                {dailyBreakdown.map((day) => {
                  const stuPct = ((day.students || 0) / maxDailyTotal) * 100;
                  const tchPct = ((day.teachers || 0) / maxDailyTotal) * 100;
                  return (
                    <div key={day.date} className={`admin-print-bar-row ${day.is_today ? 'is-highlight' : ''}`}>
                      <div className="admin-print-bar-label">
                        <strong>{day.day_label}</strong>
                        <span>{day.label}</span>
                      </div>
                      <div className="admin-print-bar-track" title={`Students: ${day.students}, Teachers: ${day.teachers}`}>
                        {day.students > 0 && (
                          <div className="admin-print-bar-fill-stu" style={{ width: `${stuPct}%` }} />
                        )}
                        {day.teachers > 0 && (
                          <div className="admin-print-bar-fill-tch" style={{ width: `${tchPct}%` }} />
                        )}
                      </div>
                      <div className="admin-print-bar-nums">
                        <strong>{(day.total || 0).toLocaleString('en-IN')}</strong>
                        <span>
                          {day.students || 0}S / {day.teachers || 0}T
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {reportTab === 'monthly' && (
            <div className="admin-print-breakdown">
              <div className="admin-print-breakdown-head">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <CalendarDays size={13} color="#f59e0b" />
                  Monthly Print Volume (Last 6 Months)
                </span>
                <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                  <span style={{ color: '#00BFA6', fontWeight: 700 }}>■</span> Students{' '}
                  <span style={{ color: '#6C5CE7', fontWeight: 700, marginLeft: '0.35rem' }}>■</span> Teachers
                </span>
              </div>
              <div className="admin-print-bars">
                {monthlyBreakdown.map((m) => {
                  const stuPct = ((m.students || 0) / maxMonthlyTotal) * 100;
                  const tchPct = ((m.teachers || 0) / maxMonthlyTotal) * 100;
                  return (
                    <div key={m.month} className={`admin-print-bar-row ${m.is_current ? 'is-highlight' : ''}`}>
                      <div className="admin-print-bar-label">
                        <strong>{m.label}</strong>
                        <span>{m.is_current ? 'Current' : 'Month'}</span>
                      </div>
                      <div className="admin-print-bar-track" title={`Students: ${m.students}, Teachers: ${m.teachers}`}>
                        {m.students > 0 && (
                          <div className="admin-print-bar-fill-stu" style={{ width: `${stuPct}%` }} />
                        )}
                        {m.teachers > 0 && (
                          <div className="admin-print-bar-fill-tch" style={{ width: `${tchPct}%` }} />
                        )}
                      </div>
                      <div className="admin-print-bar-nums">
                        <strong>{(m.total || 0).toLocaleString('en-IN')}</strong>
                        <span>
                          {m.students || 0}S / {m.teachers || 0}T
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {reportTab === 'schools' && (
            <div className="admin-print-breakdown">
              <div className="admin-print-breakdown-head">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <Printer size={13} color="#00BFA6" />
                  School Wise Print Summary
                </span>
                <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                  Today / 7D / Month
                </span>
              </div>
              {schoolBreakdown.length === 0 ? (
                <div style={{ padding: '1rem 0.5rem', textAlign: 'center', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  No school print activity recorded yet.
                </div>
              ) : (
                <div className="admin-print-schools-list">
                  {schoolBreakdown.map((sch) => (
                    <button
                      key={sch.id}
                      type="button"
                      className="admin-print-school-row"
                      onClick={() => navigate(`/admin/schools/${sch.id}`)}
                    >
                      <span className="admin-print-school-name" title={sch.name}>
                        {sch.name}
                      </span>
                      <span className="admin-print-school-metrics">
                        <span className="badge badge-approved" style={{ fontSize: '0.66rem', padding: '0.1rem 0.4rem' }}>
                          Today: {sch.today}
                        </span>
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                          7D: {sch.week}
                        </span>
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-primary)', fontWeight: 700 }}>
                          Mo: {sch.month}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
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
