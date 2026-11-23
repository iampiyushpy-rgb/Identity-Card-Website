import React, { useState, useEffect } from 'react';
import { teacherApi } from '../../api/teacherApi';
import { useAuth } from '../../context/AuthContext';
import { StatsCard } from '../../components/StatsCard';
import { Table } from '../../components/Table';
import { IDCardPreviewModal } from '../../components/IDCardPreviewModal';
import {
  Users,
  BookOpen,
  UserPlus,
  IdCard,
  Eye,
  Layers,
  LayoutGrid,
  List,
  ArrowRight,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const TeacherDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [previewStudent, setPreviewStudent] = useState(null);
  const [viewMode, setViewMode] = useState('card'); // 'card' or 'table'

  useEffect(() => {
    fetchTeacherData();
  }, []);

  const fetchTeacherData = async () => {
    try {
      setLoading(true);
      const [profRes, stuRes] = await Promise.all([
        teacherApi.getProfile(),
        teacherApi.getStudents(),
      ]);
      setProfile(profRes.data);
      setStudents(stuRes.data.results || stuRes.data);
    } catch (err) {
      console.error('Failed to load teacher dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  const mySections = profile?.assigned_sections || [];
  const totalStudents = students.length;
  const pendingCards = students.filter((s) => s.id_card_status === 'pending').length;

  const columns = [
    {
      header: 'Student Name',
      render: (row) => (
        <div>
          <div style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{row.full_name}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Roll No: {row.roll_number || 'N/A'}</div>
        </div>
      ),
    },
    {
      header: 'Admission No',
      accessor: 'admission_number',
    },
    {
      header: 'Class & Section',
      render: (row) => `${row.class_name || ''} - ${row.section_name || ''}`,
    },
    {
      header: 'Card Status',
      render: (row) => <span className={`badge badge-${row.id_card_status}`}>{row.id_card_status}</span>,
    },
    {
      header: 'Action',
      render: (row) => (
        <button className="btn btn-secondary btn-sm" onClick={() => setPreviewStudent(row)}>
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
            <BookOpen size={28} color="#4f46e5" /> Faculty Portal: {user?.first_name ? `${user.first_name} ${user.last_name || ''}` : user?.username}
          </h1>
          <p className="page-subtitle">
            {profile?.designation || 'Teacher'} • {user?.school_name || 'School Faculty'}
          </p>
        </div>
        <div>
          <button className="btn btn-primary" onClick={() => navigate('/teacher/add-student')}>
            <UserPlus size={16} /> Enroll Student
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <StatsCard
          title="Assigned Sections"
          value={mySections.length}
          icon={Layers}
          color="#4f46e5"
          trend={mySections.map((s) => `${s.class_name}-${s.name}`).join(', ') || 'No sections assigned'}
        />
        <StatsCard
          title="Students in Care"
          value={totalStudents}
          icon={Users}
          color="#06b6d4"
          trend="Enrolled students"
        />
        <StatsCard
          title="Pending ID Cards"
          value={pendingCards}
          icon={IdCard}
          color="#f59e0b"
          trend="Cards to be printed"
        />
        <StatsCard
          title="Academic Session"
          value="2025-2026"
          icon={BookOpen}
          color="#10b981"
          trend="Current Active Term"
        />
      </div>

      {/* Recent Students */}
      <div style={{ marginTop: '2rem' }}>
        <div className="section-header">
          <h2>Class Students Overview</h2>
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
            <button className="btn btn-secondary btn-sm" onClick={() => navigate('/teacher/students')}>
              Full Roster <ArrowRight size={13} />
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
              No students assigned to your classes yet.
            </div>
          ) : (
            <div className="items-grid">
              {students.slice(0, 6).map((student) => (
                <div key={student.id} className="entity-card">
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.65rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                        {student.photo ? (
                          <img
                            src={student.photo}
                            alt=""
                            style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--border-color)', flexShrink: 0 }}
                          />
                        ) : (
                          <div
                            style={{
                              width: '40px',
                              height: '40px',
                              borderRadius: '50%',
                              background: 'rgba(79, 70, 229, 0.2)',
                              color: '#818cf8',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: '700',
                              fontSize: '1rem',
                              flexShrink: 0,
                            }}
                          >
                            {student.first_name?.[0] || 'S'}
                          </div>
                        )}
                        <div style={{ minWidth: 0 }}>
                          <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: '600', color: 'var(--text-primary)', wordBreak: 'break-word' }}>
                            {student.full_name}
                          </h4>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                            Adm: <strong>{student.admission_number}</strong>
                          </div>
                        </div>
                      </div>
                      <span className={`badge badge-${student.id_card_status}`} style={{ textTransform: 'capitalize', flexShrink: 0 }}>
                        {student.id_card_status}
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
            columns={columns}
            data={students.slice(0, 6)}
            loading={loading}
            emptyMessage="No students assigned to your classes yet."
          />
        )}
      </div>

      {/* Preview Modal */}
      <IDCardPreviewModal
        isOpen={!!previewStudent}
        onClose={() => setPreviewStudent(null)}
        student={previewStudent}
      />
    </div>
  );
};

export default TeacherDashboard;
