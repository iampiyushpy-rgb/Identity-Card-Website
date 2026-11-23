import React, { useState, useEffect } from 'react';
import { teacherApi } from '../../api/teacherApi';
import { Table } from '../../components/Table';
import { IDCardPreviewModal } from '../../components/IDCardPreviewModal';
import {
  Users,
  Eye,
  Plus,
  Filter,
  CheckCircle,
  LayoutGrid,
  List,
  Search,
  Phone,
  User,
  IdCard,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const TeacherStudentsList = () => {
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('card'); // 'card' or 'table'
  const [search, setSearch] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [previewStudent, setPreviewStudent] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [stuRes, clsRes, secRes] = await Promise.all([
        teacherApi.getStudents(),
        teacherApi.getClasses(),
        teacherApi.getSections(),
      ]);
      setStudents(stuRes.data.results || stuRes.data);
      setClasses(clsRes.data.results || clsRes.data);
      setSections(secRes.data.results || secRes.data);
    } catch (err) {
      console.error('Failed to load students for teacher:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkPrinted = async (studentId) => {
    try {
      await teacherApi.bulkStatusUpdate({
        student_ids: [studentId],
        status: 'printed',
      });
      fetchData();
    } catch (err) {
      alert('Failed to update card status');
    }
  };

  const filtered = students.filter((s) => {
    const matchesSearch =
      search === '' ||
      s.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      s.admission_number?.toLowerCase().includes(search.toLowerCase()) ||
      s.roll_number?.toLowerCase().includes(search.toLowerCase());

    const matchesClass = !selectedClass || String(s.current_class) === String(selectedClass);
    const matchesSection = !selectedSection || String(s.current_section) === String(selectedSection);

    return matchesSearch && matchesClass && matchesSection;
  });

  const columns = [
    {
      header: 'Student Name',
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {row.photo ? (
            <img src={row.photo} alt="" style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
          ) : (
            <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(79, 70, 229, 0.2)', color: '#818cf8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700', flexShrink: 0 }}>
              {row.first_name[0]}
            </div>
          )}
          <div>
            <div style={{ fontWeight: '600', color: 'var(--text-primary)', wordBreak: 'break-word' }}>{row.full_name}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              Adm: {row.admission_number}
            </div>
          </div>
        </div>
      ),
    },
    {
      header: 'Roll No',
      accessor: 'roll_number',
    },
    {
      header: 'Class & Section',
      render: (row) => `${row.class_name || ''} - ${row.section_name || ''}`,
    },
    {
      header: 'Blood Group',
      render: (row) => <span style={{ color: '#fb7185', fontWeight: '700' }}>{row.blood_group || 'O+'}</span>,
    },
    {
      header: 'Card Status',
      render: (row) => <span className={`badge badge-${row.id_card_status}`}>{row.id_card_status}</span>,
    },
    {
      header: 'Actions',
      render: (row) => (
        <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => setPreviewStudent(row)}>
            <Eye size={14} /> ID Card
          </button>
          {row.id_card_status === 'pending' && (
            <button className="btn btn-success btn-sm" onClick={() => handleMarkPrinted(row.id)}>
              <CheckCircle size={14} /> Mark Printed
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <Users size={28} color="#4f46e5" /> Class Student Roster
          </h1>
          <p className="page-subtitle">View student details, verify information, and generate ID cards</p>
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

          <button className="btn btn-primary" onClick={() => navigate('/teacher/add-student')}>
            <Plus size={16} /> Enroll New Student
          </button>
        </div>
      </div>

      {/* Filter Row with Responsive Layout */}
      <div className="glass-card filter-bar" style={{ padding: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
          <Filter size={16} /> Filters:
        </div>

        <input
          type="text"
          className="filter-control"
          placeholder="Search students..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ minWidth: '180px' }}
        />

        <select
          className="filter-control"
          value={selectedClass}
          onChange={(e) => setSelectedClass(e.target.value)}
        >
          <option value="">All Classes</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          className="filter-control"
          value={selectedSection}
          onChange={(e) => setSelectedSection(e.target.value)}
        >
          <option value="">All Sections</option>
          {sections.map((s) => (
            <option key={s.id} value={s.id}>
              {s.class_name} - {s.name}
            </option>
          ))}
        </select>

        {(selectedClass || selectedSection || search) && (
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setSearch('');
              setSelectedClass('');
              setSelectedSection('');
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
            Loading students...
          </div>
        ) : filtered.length === 0 ? (
          <div className="glass-card" style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-secondary)' }}>
            No students found matching current filters.
          </div>
        ) : (
          <div className="items-grid">
            {filtered.map((student) => (
              <div key={student.id} className="entity-card">
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      {student.photo ? (
                        <img
                          src={student.photo}
                          alt=""
                          style={{ width: '44px', height: '44px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--border-color)', flexShrink: 0 }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '44px',
                            height: '44px',
                            borderRadius: '50%',
                            background: 'rgba(79, 70, 229, 0.2)',
                            color: '#818cf8',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: '700',
                            fontSize: '1.1rem',
                            flexShrink: 0,
                          }}
                        >
                          {student.first_name?.[0] || 'S'}
                        </div>
                      )}
                      <div style={{ minWidth: 0 }}>
                        <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: '600', color: 'var(--text-primary)', wordBreak: 'break-word' }}>
                          {student.full_name}
                        </h4>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '2px' }}>
                          <span>Adm: <strong>{student.admission_number}</strong></span>
                          <span>Roll: <strong>#{student.roll_number || 'N/A'}</strong></span>
                        </div>
                      </div>
                    </div>
                    <span className={`badge badge-${student.id_card_status}`} style={{ textTransform: 'capitalize', flexShrink: 0 }}>
                      {student.id_card_status}
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '0.75rem' }}>
                    <span style={{ fontSize: '0.72rem', background: 'var(--bg-card-subtle)', padding: '0.2rem 0.5rem', borderRadius: '4px', border: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                      {student.class_name || 'Class'} - {student.section_name || 'Sec'}
                    </span>
                    {student.blood_group && (
                      <span style={{ fontSize: '0.72rem', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '0.2rem 0.5rem', borderRadius: '4px', fontWeight: '600' }}>
                        {student.blood_group}
                      </span>
                    )}
                    {student.emergency_contact && (
                      <span style={{ fontSize: '0.72rem', background: 'var(--bg-card-subtle)', padding: '0.2rem 0.5rem', borderRadius: '4px', border: '1px solid var(--border-color)', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Phone size={10} /> {student.emergency_contact}
                      </span>
                    )}
                  </div>
                </div>

                <div className="entity-card-actions">
                  <button
                    className="btn btn-secondary btn-sm"
                    style={{ flex: 1, justifyContent: 'center' }}
                    onClick={() => setPreviewStudent(student)}
                  >
                    <Eye size={14} /> ID Card
                  </button>
                  {student.id_card_status === 'pending' && (
                    <button
                      className="btn btn-success btn-sm"
                      style={{ flex: 1, justifyContent: 'center' }}
                      onClick={() => handleMarkPrinted(student.id)}
                    >
                      <CheckCircle size={14} /> Mark Printed
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <Table
          columns={columns}
          data={filtered}
          loading={loading}
          searchQuery={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by student name, roll number, admission..."
          emptyMessage="No students found."
        />
      )}

      {/* ID Card Live Preview Modal */}
      <IDCardPreviewModal
        isOpen={!!previewStudent}
        onClose={() => setPreviewStudent(null)}
        student={previewStudent}
      />
    </div>
  );
};

export default TeacherStudentsList;
