import React, { useState, useEffect } from 'react';
import { schoolApi } from '../../api/schoolApi';
import { useAuth } from '../../context/AuthContext';
import { StatsCard } from '../../components/StatsCard';
import { Table } from '../../components/Table';
import { IDCardPreviewModal } from '../../components/IDCardPreviewModal';
import {
  GraduationCap,
  Layers,
  UserCheck,
  IdCard,
  Eye,
  CheckCircle,
  LayoutGrid,
  List,
  ArrowRight,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const SchoolDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [previewStudent, setPreviewStudent] = useState(null);
  const [viewMode, setViewMode] = useState('card'); // 'card' or 'table'

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [stuRes, clsRes, tchRes] = await Promise.all([
        schoolApi.getStudents(),
        schoolApi.getClasses(),
        schoolApi.getTeachers(),
      ]);
      setStudents(stuRes.data.results || stuRes.data);
      setClasses(clsRes.data.results || clsRes.data);
      setTeachers(tchRes.data.results || tchRes.data);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  const totalStudents = students.length;
  const pendingCards = students.filter((s) => s.id_card_status === 'pending').length;
  const printedCards = students.filter((s) => s.id_card_status === 'printed' || s.id_card_status === 'delivered').length;

  const studentColumns = [
    {
      header: 'Student',
      render: (row) => (
        <div>
          <div style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{row.full_name}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Adm: {row.admission_number}</div>
        </div>
      ),
    },
    {
      header: 'Class & Section',
      render: (row) => `${row.class_name || 'N/A'} - ${row.section_name || ''}`,
    },
    {
      header: 'Roll No',
      accessor: 'roll_number',
    },
    {
      header: 'Card Status',
      render: (row) => <span className={`badge badge-${row.id_card_status}`}>{row.id_card_status}</span>,
    },
    {
      header: 'Card Action',
      render: (row) => (
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => setPreviewStudent(row)}
        >
          <Eye size={14} /> Preview Card
        </button>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <GraduationCap size={28} color="#4f46e5" /> School Portal: {user?.school_name || 'Academic Console'}
          </h1>
          <p className="page-subtitle">Manage admissions, ID card generation, classes, and teaching staff</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <StatsCard
          title="Total Students"
          value={totalStudents}
          icon={GraduationCap}
          color="#4f46e5"
          trend="Active enrolled students"
        />
        <StatsCard
          title="Pending ID Cards"
          value={pendingCards}
          icon={IdCard}
          color="#f59e0b"
          trend="Awaiting generation / print"
        />
        <StatsCard
          title="Printed / Delivered"
          value={printedCards}
          icon={CheckCircle}
          color="#10b981"
          trend="Cards successfully printed"
        />
        <StatsCard
          title="Teaching Staff"
          value={teachers.length}
          icon={UserCheck}
          color="#06b6d4"
          trend={`${classes.length} Academic classes`}
        />
      </div>

      {/* Recent Enrolled Students */}
      <div style={{ marginTop: '2rem' }}>
        <div className="section-header">
          <h2>Recent Student Admissions</h2>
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
            <button className="btn btn-secondary btn-sm" onClick={() => navigate('/school/students')}>
              All Students <ArrowRight size={13} />
            </button>
          </div>
        </div>

        {viewMode === 'card' ? (
          loading ? (
            <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-secondary)' }}>
              Loading students...
            </div>
          ) : students.length === 0 ? (
            <div className="glass-card" style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-secondary)' }}>
              No students enrolled yet.
            </div>
          ) : (
            <div className="items-grid">
              {students.slice(0, 6).map((student) => (
                <div key={student.id} className="entity-card">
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
                        {student.photo ? (
                          <img
                            src={student.photo}
                            alt=""
                            style={{
                              width: '42px',
                              height: '48px',
                              borderRadius: '8px',
                              objectFit: 'cover',
                              border: '2px solid rgba(79, 70, 229, 0.4)',
                              boxShadow: '0 2px 6px rgba(0, 0, 0, 0.25)',
                              flexShrink: 0,
                            }}
                          />
                        ) : (
                          <div
                            style={{
                              width: '42px',
                              height: '48px',
                              borderRadius: '8px',
                              background: 'linear-gradient(135deg, rgba(79, 70, 229, 0.25), rgba(6, 182, 212, 0.2))',
                              border: '1.5px solid rgba(79, 70, 229, 0.3)',
                              color: '#818cf8',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: '800',
                              fontSize: '1.1rem',
                              flexShrink: 0,
                            }}
                          >
                            {student.first_name?.[0]?.toUpperCase() || 'S'}
                          </div>
                        )}
                        <div style={{ minWidth: 0 }}>
                          <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: '700', color: 'var(--text-primary)', wordBreak: 'break-word', lineHeight: 1.2 }}>
                            {student.full_name}
                          </h4>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            <span>Adm:</span>
                            <span style={{ fontFamily: 'monospace', fontSize: '0.7rem', background: 'rgba(6, 182, 212, 0.1)', color: '#06b6d4', padding: '1px 5px', borderRadius: '4px', border: '1px solid rgba(6, 182, 212, 0.25)', fontWeight: '700' }}>
                              {student.admission_number}
                            </span>
                          </div>
                        </div>
                      </div>
                      <span className={`badge badge-${student.id_card_status}`} style={{ textTransform: 'capitalize', flexShrink: 0 }}>
                        <span className={`pulse-dot ${student.id_card_status === 'printed' || student.id_card_status === 'delivered' ? 'active' : ''}`} style={{ width: '5px', height: '5px' }} />
                        <span>{student.id_card_status}</span>
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '0.5rem' }}>
                      <span style={{ fontSize: '0.72rem', background: 'var(--bg-card-subtle)', padding: '0.2rem 0.5rem', borderRadius: '4px', border: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                        {student.class_name || 'Class'} - {student.section_name || 'Sec'}
                      </span>
                      {student.roll_number && (
                        <span style={{ fontSize: '0.72rem', background: 'var(--bg-card-subtle)', padding: '0.2rem 0.5rem', borderRadius: '4px', border: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                          Roll #{student.roll_number}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="entity-card-actions">
                    <button
                      className="btn btn-secondary btn-sm"
                      style={{ width: '100%', justifyContent: 'center' }}
                      onClick={() => setPreviewStudent(student)}
                    >
                      <Eye size={13} /> Preview Card
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          <Table
            columns={studentColumns}
            data={students.slice(0, 5)}
            loading={loading}
            emptyMessage="No students enrolled yet."
          />
        )}
      </div>

      {/* ID Card Preview Modal */}
      <IDCardPreviewModal
        isOpen={!!previewStudent}
        onClose={() => setPreviewStudent(null)}
        student={previewStudent}
      />
    </div>
  );
};

export default SchoolDashboard;
