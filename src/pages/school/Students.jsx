import React, { useState, useEffect, useMemo, useRef } from 'react';
import { schoolApi } from '../../api/schoolApi';
import { Table } from '../../components/Table';
import { IDCardPreviewModal } from '../../components/IDCardPreviewModal';
import { Pagination } from '../../components/Pagination';
import {
  GraduationCap,
  Eye,
  Trash2,
  Filter,
  LayoutGrid,
  List,
} from 'lucide-react';

export const Students = () => {
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('card'); // 'card' or 'table'

  // Filters
  const [search, setSearch] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 20;
  const listTopRef = useRef(null);

  // Preview Modal
  const [previewStudent, setPreviewStudent] = useState(null);

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [stuRes, clsRes, secRes] = await Promise.all([
        schoolApi.getStudents(),
        schoolApi.getClasses(),
        schoolApi.getSections(),
      ]);
      setStudents(stuRes.data.results || stuRes.data);
      setClasses(clsRes.data.results || clsRes.data);
      setSections(secRes.data.results || secRes.data);
    } catch (err) {
      console.error('Failed to load students data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteStudent = async (id) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return;
    try {
      await schoolApi.deleteStudent(id);
      setStudents(students.filter((s) => s.id !== id));
    } catch (err) {
      alert('Failed to delete student.');
    }
  };

  const filteredStudents = students.filter((s) => {
    const matchesSearch =
      search === '' ||
      s.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      s.admission_number?.toLowerCase().includes(search.toLowerCase()) ||
      s.roll_number?.toLowerCase().includes(search.toLowerCase());

    const matchesClass = !selectedClass || String(s.current_class) === String(selectedClass);
    const matchesSection = !selectedSection || String(s.current_section) === String(selectedSection);
    const matchesStatus = !selectedStatus || s.id_card_status === selectedStatus;

    return matchesSearch && matchesClass && matchesSection && matchesStatus;
  });

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / PAGE_SIZE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedStudents = filteredStudents.slice(
    (safeCurrentPage - 1) * PAGE_SIZE,
    safeCurrentPage * PAGE_SIZE
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedClass, selectedSection, selectedStatus]);

  const handlePageChange = (nextPage) => {
    setCurrentPage(nextPage);
    listTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const columns = [
    {
      header: 'Student Info',
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {row.photo ? (
            <img
              src={row.photo}
              alt=""
              style={{ width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
            />
          ) : (
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                background: 'rgba(79, 70, 229, 0.2)',
                color: '#818cf8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: '700',
                flexShrink: 0,
              }}
            >
              {row.first_name[0]}
            </div>
          )}
          <div>
            <div style={{ fontWeight: '600', color: 'var(--text-primary)', wordBreak: 'break-word' }}>{row.full_name}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              Adm: {row.admission_number} • Roll: {row.roll_number || 'N/A'}
            </div>
          </div>
        </div>
      ),
    },
    {
      header: 'Class & Sec',
      render: (row) => (row.section_name ? `${row.class_name || 'N/A'} - ${row.section_name}` : row.class_name || 'N/A'),
    },
    {
      header: 'Blood Group',
      render: (row) => (
        <span style={{ fontWeight: '700', color: '#fb7185' }}>{row.blood_group || 'N/A'}</span>
      ),
    },
    {
      header: 'Card Status',
      render: (row) => <span className={`badge badge-${row.id_card_status}`}>{row.id_card_status}</span>,
    },
    {
      header: 'Actions',
      render: (row) => (
        <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', flexWrap: 'nowrap' }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => setPreviewStudent(row)}
            title="Generate / Print ID Card"
          >
            <Eye size={14} /> ID Card
          </button>
          <button
            className="btn btn-danger btn-sm"
            onClick={() => handleDeleteStudent(row.id)}
            title="Delete Student"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <GraduationCap size={28} color="#4f46e5" /> Student Roster & ID Card Generation
          </h1>
          <p className="page-subtitle">Manage student enrollments, photos, credentials, and print ID cards</p>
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

      {/* Filter Row with Responsive Layout */}
      <div
        className="glass-card filter-bar"
        style={{ padding: '1rem', marginBottom: '1.5rem' }}
      >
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

        <select
          className="filter-control"
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
        >
          <option value="">All Card Statuses</option>
          <option value="pending">Pending</option>
          <option value="printed">Printed</option>
          <option value="delivered">Delivered</option>
        </select>

        {(selectedClass || selectedSection || selectedStatus || search) && (
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setSearch('');
              setSelectedClass('');
              setSelectedSection('');
              setSelectedStatus('');
            }}
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* Conditional Rendering: Card Format vs Table Format */}
      <div ref={listTopRef} />
      {viewMode === 'card' ? (
        loading ? (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-secondary)' }}>
            Loading students...
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="glass-card" style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-secondary)' }}>
            No students found matching current filters.
          </div>
        ) : (
          <div className="items-grid">
            {paginatedStudents.map((student) => (
              <div key={student.id} className="entity-card">
                {/* ID Card Top Clip Accent */}
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: '34px',
                    height: '3px',
                    background: 'linear-gradient(90deg, transparent, rgba(79, 70, 229, 0.6), transparent)',
                    borderRadius: '0 0 3px 3px',
                  }}
                />
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      {student.photo ? (
                        <img
                          src={student.photo}
                          alt=""
                          style={{
                            width: '46px',
                            height: '52px',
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
                            width: '46px',
                            height: '52px',
                            borderRadius: '8px',
                            background: 'linear-gradient(135deg, rgba(79, 70, 229, 0.25), rgba(6, 182, 212, 0.2))',
                            border: '1.5px solid rgba(79, 70, 229, 0.3)',
                            color: '#818cf8',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: '800',
                            fontSize: '1.2rem',
                            flexShrink: 0,
                          }}
                        >
                          {student.first_name ? student.first_name[0].toUpperCase() : 'S'}
                        </div>
                      )}
                      <div>
                        <div style={{ fontWeight: '700', fontSize: '1rem', color: 'var(--text-primary)', wordBreak: 'break-word', lineHeight: 1.2 }}>
                          {student.full_name}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.2rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <span>Adm:</span>
                          <span style={{ fontFamily: 'monospace', fontSize: '0.72rem', background: 'rgba(6, 182, 212, 0.1)', color: '#06b6d4', padding: '1px 6px', borderRadius: '4px', border: '1px solid rgba(6, 182, 212, 0.25)', fontWeight: '700' }}>
                            {student.admission_number}
                          </span>
                        </div>
                      </div>
                    </div>
                    <span className={`badge badge-${student.id_card_status}`}>
                      <span className={`pulse-dot ${student.id_card_status === 'printed' || student.id_card_status === 'delivered' ? 'active' : ''}`} style={{ width: '5px', height: '5px' }} />
                      <span>{student.id_card_status}</span>
                    </span>
                  </div>

                  <div style={{ background: 'var(--bg-glass)', borderRadius: 'var(--radius-md)', padding: '0.65rem 0.85rem', marginBottom: '0.85rem', fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Class & Section:</span>
                      <strong style={{ color: 'var(--text-primary)' }}>
                        {student.section_name ? `${student.class_name || 'N/A'} - ${student.section_name}` : student.class_name || 'N/A'}
                      </strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Roll Number:</span>
                      <span style={{ color: 'var(--text-primary)' }}>{student.roll_number || 'N/A'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Blood Group:</span>
                      <strong style={{ color: '#fb7185' }}>{student.blood_group || 'N/A'}</strong>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.45rem', marginTop: '0.5rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-subtle)' }}>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => setPreviewStudent(student)}
                    style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem' }}
                  >
                    <Eye size={14} /> ID Card
                  </button>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDeleteStudent(student.id)}
                    title="Delete Student"
                    style={{ padding: '0.4rem 0.6rem' }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <Table
          columns={columns}
          data={paginatedStudents}
          loading={loading}
          searchQuery={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by student name, admission no, or roll no..."
          emptyMessage="No students found matching current filters."
        />
      )}

      {!loading && filteredStudents.length > 0 && (
        <Pagination
          currentPage={safeCurrentPage}
          totalItems={filteredStudents.length}
          pageSize={PAGE_SIZE}
          onPageChange={handlePageChange}
          itemLabel="students"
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

export default Students;
