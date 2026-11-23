import React, { useState, useEffect } from 'react';
import { schoolApi } from '../../api/schoolApi';
import { Table } from '../../components/Table';
import { Modal } from '../../components/Modal';
import { IDCardPreviewModal } from '../../components/IDCardPreviewModal';
import { PhotoCaptureInput } from '../../components/PhotoCaptureInput';
import {
  GraduationCap,
  Plus,
  Eye,
  Trash2,
  Edit2,
  CheckCircle,
  Filter,
  AlertCircle,
  LayoutGrid,
  List,
  User,
  Phone,
  IdCard,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';

export const Students = () => {
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('card'); // 'card' or 'table'

  // Filters
  const [search, setSearch] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editStudent, setEditStudent] = useState(null);
  const [previewStudent, setPreviewStudent] = useState(null);
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);

  const [searchParams] = useSearchParams();

  // Add Form State
  const [formData, setFormData] = useState({
    admission_number: '',
    roll_number: '',
    first_name: '',
    last_name: '',
    gender: 'Male',
    dob: '',
    blood_group: 'O+',
    father_name: '',
    mother_name: '',
    emergency_contact: '',
    address: '',
    current_session: '',
    current_class: '',
    current_section: '',
  });
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Edit Form State
  const [editFormData, setEditFormData] = useState({
    admission_number: '',
    roll_number: '',
    first_name: '',
    last_name: '',
    gender: 'Male',
    dob: '',
    blood_group: 'O+',
    father_name: '',
    mother_name: '',
    emergency_contact: '',
    address: '',
    current_session: '',
    current_class: '',
    current_section: '',
    id_card_status: 'pending',
  });
  const [editPhotoFile, setEditPhotoFile] = useState(null);
  const [editPhotoPreview, setEditPhotoPreview] = useState(null);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editFormError, setEditFormError] = useState('');

  useEffect(() => {
    fetchInitialData();
    if (searchParams.get('add') === 'true') {
      setIsAddModalOpen(true);
    }
  }, [searchParams]);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [stuRes, clsRes, secRes, sesRes] = await Promise.all([
        schoolApi.getStudents(),
        schoolApi.getClasses(),
        schoolApi.getSections(),
        schoolApi.getSessions(),
      ]);
      setStudents(stuRes.data.results || stuRes.data);
      setClasses(clsRes.data.results || clsRes.data);
      setSections(secRes.data.results || secRes.data);
      setSessions(sesRes.data.results || sesRes.data);

      const activeSes = (sesRes.data.results || sesRes.data).find((s) => s.is_active);
      if (activeSes) {
        setFormData((prev) => ({ ...prev, current_session: activeSes.id }));
      }
    } catch (err) {
      console.error('Failed to load students data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateStudent = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);

    try {
      const data = new FormData();
      Object.entries(formData).forEach(([key, val]) => {
        if (val) data.append(key, val);
      });
      if (photoFile) {
        data.append('photo', photoFile);
      }

      await schoolApi.createStudent(data);
      setIsAddModalOpen(false);
      setPhotoFile(null);
      setPhotoPreview(null);
      setFormData({
        admission_number: '',
        roll_number: '',
        first_name: '',
        last_name: '',
        gender: 'Male',
        dob: '',
        blood_group: 'O+',
        father_name: '',
        mother_name: '',
        emergency_contact: '',
        address: '',
        current_session: sessions.find((s) => s.is_active)?.id || '',
        current_class: '',
        current_section: '',
      });
      fetchInitialData();
    } catch (err) {
      setFormError(
        err.response?.data?.admission_number?.[0] ||
        err.response?.data?.detail ||
        'Error adding student. Ensure Admission Number is unique.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenEdit = (student) => {
    setEditStudent(student);
    setEditFormData({
      admission_number: student.admission_number || '',
      roll_number: student.roll_number || '',
      first_name: student.first_name || '',
      last_name: student.last_name || '',
      gender: student.gender || 'Male',
      dob: student.dob || '',
      blood_group: student.blood_group || 'O+',
      father_name: student.father_name || '',
      mother_name: student.mother_name || '',
      emergency_contact: student.emergency_contact || '',
      address: student.address || '',
      current_session: student.current_session || '',
      current_class: student.current_class || '',
      current_section: student.current_section || '',
      id_card_status: student.id_card_status || 'pending',
    });
    setEditPhotoFile(null);
    setEditPhotoPreview(student.photo || null);
    setEditFormError('');
    setIsEditModalOpen(true);
  };

  const handleUpdateStudent = async (e) => {
    e.preventDefault();
    setEditFormError('');
    setEditSubmitting(true);

    try {
      const data = new FormData();
      Object.entries(editFormData).forEach(([key, val]) => {
        if (val !== undefined && val !== null) {
          data.append(key, val);
        }
      });
      if (editPhotoFile) {
        data.append('photo', editPhotoFile);
      }

      await schoolApi.updateStudent(editStudent.id, data);
      setIsEditModalOpen(false);
      setEditStudent(null);
      setEditPhotoFile(null);
      fetchInitialData();
    } catch (err) {
      setEditFormError(
        err.response?.data?.admission_number?.[0] ||
        err.response?.data?.current_section?.[0] ||
        err.response?.data?.detail ||
        'Error updating student. Ensure admission number is unique and section belongs to class.'
      );
    } finally {
      setEditSubmitting(false);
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

  const handleBulkStatus = async (status) => {
    if (selectedStudentIds.length === 0) {
      alert('Please select at least one student.');
    } else {
      try {
        await schoolApi.bulkStatusUpdate({
          student_ids: selectedStudentIds,
          status,
        });
        setSelectedStudentIds([]);
        fetchInitialData();
      } catch (err) {
        alert('Failed to update status.');
      }
    }
  };

  const toggleSelectStudent = (id) => {
    if (selectedStudentIds.includes(id)) {
      setSelectedStudentIds(selectedStudentIds.filter((sid) => sid !== id));
    } else {
      setSelectedStudentIds([...selectedStudentIds, id]);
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

  const columns = [
    {
      header: (
        <input
          type="checkbox"
          checked={selectedStudentIds.length === filteredStudents.length && filteredStudents.length > 0}
          onChange={(e) => {
            if (e.target.checked) {
              setSelectedStudentIds(filteredStudents.map((s) => s.id));
            } else {
              setSelectedStudentIds([]);
            }
          }}
        />
      ),
      render: (row) => (
        <input
          type="checkbox"
          checked={selectedStudentIds.includes(row.id)}
          onChange={() => toggleSelectStudent(row.id)}
        />
      ),
    },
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
      render: (row) => `${row.class_name || 'N/A'} - ${row.section_name || ''}`,
    },
    {
      header: 'Blood Group',
      render: (row) => (
        <span style={{ fontWeight: '700', color: '#fb7185' }}>{row.blood_group || 'O+'}</span>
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
            className="btn btn-secondary btn-sm"
            onClick={() => handleOpenEdit(row)}
            title="Edit Student Data"
            style={{
              padding: '0.45rem 0.55rem',
              color: '#4f46e5',
              borderColor: 'rgba(79, 70, 229, 0.3)',
              background: 'rgba(79, 70, 229, 0.08)',
            }}
          >
            <Edit2 size={14} />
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
          {selectedStudentIds.length > 0 && (
            <>
              <button className="btn btn-success" onClick={() => handleBulkStatus('printed')}>
                <CheckCircle size={16} /> Mark Printed ({selectedStudentIds.length})
              </button>
              <button className="btn btn-secondary" onClick={() => handleBulkStatus('delivered')}>
                Mark Delivered
              </button>
            </>
          )}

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

          <button className="btn btn-primary" onClick={() => setIsAddModalOpen(true)}>
            <Plus size={16} /> Enroll New Student
          </button>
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
            {filteredStudents.map((student) => (
              <div key={student.id} className="entity-card">
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <input
                        type="checkbox"
                        checked={selectedStudentIds.includes(student.id)}
                        onChange={() => toggleSelectStudent(student.id)}
                        style={{ cursor: 'pointer', transform: 'scale(1.15)' }}
                      />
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
                          {student.first_name[0]}
                        </div>
                      )}
                      <div>
                        <div style={{ fontWeight: '700', fontSize: '1rem', color: 'var(--text-primary)', wordBreak: 'break-word', lineHeight: 1.2 }}>
                          {student.full_name}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                          Adm: <strong style={{ color: '#06b6d4' }}>{student.admission_number}</strong>
                        </div>
                      </div>
                    </div>
                    <span className={`badge badge-${student.id_card_status}`}>{student.id_card_status}</span>
                  </div>

                  <div style={{ background: 'var(--bg-glass)', borderRadius: 'var(--radius-md)', padding: '0.65rem 0.85rem', marginBottom: '0.85rem', fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Class & Section:</span>
                      <strong style={{ color: 'var(--text-primary)' }}>{student.class_name || 'N/A'} - {student.section_name || ''}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Roll Number:</span>
                      <span style={{ color: 'var(--text-primary)' }}>{student.roll_number || 'N/A'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Blood Group:</span>
                      <strong style={{ color: '#fb7185' }}>{student.blood_group || 'O+'}</strong>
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
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleOpenEdit(student)}
                    title="Edit Student"
                    style={{ color: '#4f46e5', borderColor: 'rgba(79, 70, 229, 0.3)', padding: '0.4rem 0.6rem' }}
                  >
                    <Edit2 size={14} />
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
          data={filteredStudents}
          loading={loading}
          searchQuery={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search by student name, admission no, or roll no..."
          emptyMessage="No students found matching current filters."
        />
      )}

      {/* ID Card Live Preview Modal */}
      <IDCardPreviewModal
        isOpen={!!previewStudent}
        onClose={() => setPreviewStudent(null)}
        student={previewStudent}
      />

      {/* Add Student Modal in Card & 2-Column Grid Format */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Enroll New Student"
        maxWidth="720px"
      >
        {formError && (
          <div
            style={{
              background: 'rgba(244, 63, 94, 0.12)',
              border: '1px solid rgba(244, 63, 94, 0.3)',
              color: '#fb7185',
              padding: '0.75rem 1rem',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              marginBottom: '1rem',
            }}
          >
            <AlertCircle size={16} />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleCreateStudent}>
          {/* Card 1: Identity Information in 2-Column Grid */}
          <div className="form-card-section">
            <div className="form-card-header">
              <div className="form-card-header-left">
                <User size={17} color="#4f46e5" />
                <div>
                  <div className="form-card-title">Student Identity Information</div>
                  <div className="form-card-desc">Personal name and profile demographics</div>
                </div>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Aarav"
                  value={formData.first_name}
                  onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Sharma"
                  value={formData.last_name}
                  onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Gender</label>
                <select
                  className="form-control"
                  value={formData.gender}
                  onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input
                  type="date"
                  className="form-control"
                  value={formData.dob}
                  onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                />
              </div>

              <div className="form-group form-grid-full" style={{ marginBottom: 0 }}>
                <label className="form-label">Blood Group</label>
                <select
                  className="form-control"
                  value={formData.blood_group}
                  onChange={(e) => setFormData({ ...formData, blood_group: e.target.value })}
                >
                  {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Card 2: Academic Details in 2-Column Grid */}
          <div className="form-card-section">
            <div className="form-card-header">
              <div className="form-card-header-left">
                <GraduationCap size={17} color="#06b6d4" />
                <div>
                  <div className="form-card-title">Academic Details & Section</div>
                  <div className="form-card-desc">Admission number, grade level, and class placement</div>
                </div>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">Admission Number (Unique) *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. ADM-2025-101"
                  value={formData.admission_number}
                  onChange={(e) => setFormData({ ...formData, admission_number: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Roll Number</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. 101"
                  value={formData.roll_number}
                  onChange={(e) => setFormData({ ...formData, roll_number: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Class *</label>
                <select
                  className="form-control"
                  value={formData.current_class}
                  onChange={(e) => setFormData({ ...formData, current_class: e.target.value })}
                  required
                >
                  <option value="">Select Class...</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Section *</label>
                <select
                  className="form-control"
                  value={formData.current_section}
                  onChange={(e) => setFormData({ ...formData, current_section: e.target.value })}
                  required
                >
                  <option value="">Select Section...</option>
                  {sections
                    .filter((sec) => !formData.current_class || String(sec.class_level) === String(formData.current_class))
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.class_name} - {s.name}
                      </option>
                    ))}
                </select>
              </div>

              <div className="form-group form-grid-full" style={{ marginBottom: 0 }}>
                <label className="form-label">Academic Session *</label>
                <select
                  className="form-control"
                  value={formData.current_session}
                  onChange={(e) => setFormData({ ...formData, current_session: e.target.value })}
                  required
                >
                  <option value="">Select Session...</option>
                  {sessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.is_active ? '(Current)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Card 3: Guardian & Contact Details in 2-Column Grid */}
          <div className="form-card-section">
            <div className="form-card-header">
              <div className="form-card-header-left">
                <Phone size={17} color="#10b981" />
                <div>
                  <div className="form-card-title">Guardian & Contact Information</div>
                  <div className="form-card-desc">Emergency phone number and home address</div>
                </div>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">Father / Guardian Name</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Guardian name"
                  value={formData.father_name}
                  onChange={(e) => setFormData({ ...formData, father_name: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Emergency Contact Phone</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="+91 98765 43210"
                  value={formData.emergency_contact}
                  onChange={(e) => setFormData({ ...formData, emergency_contact: e.target.value })}
                />
              </div>

              <div className="form-group form-grid-full" style={{ marginBottom: 0 }}>
                <label className="form-label">Residential Address</label>
                <textarea
                  className="form-control"
                  rows={2}
                  placeholder="Full home address"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                />
              </div>
            </div>
          </div>

          {/* Card 4: Photo Upload & Live Camera Capture */}
          <div className="form-card-section">
            <div className="form-card-header">
              <div className="form-card-header-left">
                <IdCard size={17} color="#f59e0b" />
                <div>
                  <div className="form-card-title">Student Identification Photo</div>
                  <div className="form-card-desc">Portrait photo for official PVC ID card printing</div>
                </div>
              </div>
            </div>

            <PhotoCaptureInput
              photoPreview={photoPreview}
              onPhotoSelected={(file, dataUrl) => {
                setPhotoFile(file);
                setPhotoPreview(dataUrl);
                setFormError('');
              }}
              onPhotoRemoved={() => {
                setPhotoFile(null);
                setPhotoPreview(null);
              }}
            />
          </div>

          <div className="modal-footer" style={{ background: 'transparent' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Enrolling...' : 'Enroll Student'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Student Modal in Card & 2-Column Grid Format */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title={editStudent ? `Edit Student: ${editStudent.full_name || editStudent.first_name}` : 'Edit Student'}
        maxWidth="720px"
      >
        {editFormError && (
          <div
            style={{
              background: 'rgba(244, 63, 94, 0.12)',
              border: '1px solid rgba(244, 63, 94, 0.3)',
              color: '#fb7185',
              padding: '0.75rem 1rem',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              marginBottom: '1rem',
            }}
          >
            <AlertCircle size={16} />
            <span>{editFormError}</span>
          </div>
        )}

        <form onSubmit={handleUpdateStudent}>
          {/* Card 1: Identity Information */}
          <div className="form-card-section">
            <div className="form-card-header">
              <div className="form-card-header-left">
                <User size={17} color="#4f46e5" />
                <div>
                  <div className="form-card-title">Student Identity Information</div>
                  <div className="form-card-desc">Personal name and profile demographics</div>
                </div>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Aarav"
                  value={editFormData.first_name}
                  onChange={(e) => setEditFormData({ ...editFormData, first_name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Sharma"
                  value={editFormData.last_name}
                  onChange={(e) => setEditFormData({ ...editFormData, last_name: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Gender</label>
                <select
                  className="form-control"
                  value={editFormData.gender}
                  onChange={(e) => setEditFormData({ ...editFormData, gender: e.target.value })}
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input
                  type="date"
                  className="form-control"
                  value={editFormData.dob}
                  onChange={(e) => setEditFormData({ ...editFormData, dob: e.target.value })}
                />
              </div>

              <div className="form-group form-grid-full" style={{ marginBottom: 0 }}>
                <label className="form-label">Blood Group</label>
                <select
                  className="form-control"
                  value={editFormData.blood_group}
                  onChange={(e) => setEditFormData({ ...editFormData, blood_group: e.target.value })}
                >
                  {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Card 2: Academic Details */}
          <div className="form-card-section">
            <div className="form-card-header">
              <div className="form-card-header-left">
                <GraduationCap size={17} color="#06b6d4" />
                <div>
                  <div className="form-card-title">Academic Details & Card Status</div>
                  <div className="form-card-desc">Class, roll, and official ID card issuance status</div>
                </div>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">Admission Number (Unique) *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. ADM-2025-101"
                  value={editFormData.admission_number}
                  onChange={(e) => setEditFormData({ ...editFormData, admission_number: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Roll Number</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. 101"
                  value={editFormData.roll_number}
                  onChange={(e) => setEditFormData({ ...editFormData, roll_number: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Class *</label>
                <select
                  className="form-control"
                  value={editFormData.current_class}
                  onChange={(e) => setEditFormData({ ...editFormData, current_class: e.target.value })}
                  required
                >
                  <option value="">Select Class...</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Section *</label>
                <select
                  className="form-control"
                  value={editFormData.current_section}
                  onChange={(e) => setEditFormData({ ...editFormData, current_section: e.target.value })}
                  required
                >
                  <option value="">Select Section...</option>
                  {sections
                    .filter((sec) => !editFormData.current_class || String(sec.class_level) === String(editFormData.current_class))
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.class_name} - {s.name}
                      </option>
                    ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Academic Session *</label>
                <select
                  className="form-control"
                  value={editFormData.current_session}
                  onChange={(e) => setEditFormData({ ...editFormData, current_session: e.target.value })}
                  required
                >
                  <option value="">Select Session...</option>
                  {sessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.is_active ? '(Current)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Card Status</label>
                <select
                  className="form-control"
                  value={editFormData.id_card_status}
                  onChange={(e) => setEditFormData({ ...editFormData, id_card_status: e.target.value })}
                >
                  <option value="pending">Pending</option>
                  <option value="printed">Printed</option>
                  <option value="delivered">Delivered</option>
                </select>
              </div>
            </div>
          </div>

          {/* Card 3: Contact & Address */}
          <div className="form-card-section">
            <div className="form-card-header">
              <div className="form-card-header-left">
                <Phone size={17} color="#10b981" />
                <div>
                  <div className="form-card-title">Guardian & Contact Information</div>
                  <div className="form-card-desc">Emergency phone number and address</div>
                </div>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">Father / Guardian Name</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Guardian name"
                  value={editFormData.father_name}
                  onChange={(e) => setEditFormData({ ...editFormData, father_name: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Emergency Contact Phone</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="+91 98765 43210"
                  value={editFormData.emergency_contact}
                  onChange={(e) => setEditFormData({ ...editFormData, emergency_contact: e.target.value })}
                />
              </div>

              <div className="form-group form-grid-full" style={{ marginBottom: 0 }}>
                <label className="form-label">Residential Address</label>
                <textarea
                  className="form-control"
                  rows={2}
                  placeholder="Full home address"
                  value={editFormData.address}
                  onChange={(e) => setEditFormData({ ...editFormData, address: e.target.value })}
                />
              </div>
            </div>
          </div>

          {/* Card 4: Photo & Live Camera Capture */}
          <div className="form-card-section">
            <div className="form-card-header">
              <div className="form-card-header-left">
                <IdCard size={17} color="#f59e0b" />
                <div>
                  <div className="form-card-title">Update Student Photo (Optional)</div>
                  <div className="form-card-desc">Choose from device or click new photo with camera</div>
                </div>
              </div>
            </div>

            <PhotoCaptureInput
              photoPreview={editPhotoPreview}
              onPhotoSelected={(file, dataUrl) => {
                setEditPhotoFile(file);
                setEditPhotoPreview(dataUrl);
                setEditFormError('');
              }}
              onPhotoRemoved={() => {
                setEditPhotoFile(null);
                setEditPhotoPreview(null);
              }}
            />
          </div>

          <div className="modal-footer" style={{ background: 'transparent' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsEditModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={editSubmitting}>
              {editSubmitting ? 'Saving Changes...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Students;
