import React, { useState, useEffect, useMemo, useRef } from 'react';
import { teacherApi } from '../../api/teacherApi';
import { Table } from '../../components/Table';
import { Modal } from '../../components/Modal';
import { IDCardPreviewModal } from '../../components/IDCardPreviewModal';
import { PhotoCaptureInput } from '../../components/PhotoCaptureInput';
import { Pagination } from '../../components/Pagination';
import {
  Users,
  Eye,
  Plus,
  Filter,
  LayoutGrid,
  List,
  Search,
  Phone,
  User,
  IdCard,
  CheckCircle2,
  Clock,
  Edit2,
  AlertCircle,
  GraduationCap,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const TeacherStudentsList = () => {
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('table'); // 'card' or 'table'
  const [search, setSearch] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 20;
  const listTopRef = useRef(null);
  const [previewStudent, setPreviewStudent] = useState(null);
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [updatingId, setUpdatingId] = useState(null);

  // Edit Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editStudent, setEditStudent] = useState(null);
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
    photo_number: '',
    current_session: '',
    current_class: '',
    current_section: '',
    id_card_status: 'pending',
  });
  const [editPhotoFile, setEditPhotoFile] = useState(null);
  const [editPhotoPreview, setEditPhotoPreview] = useState(null);
  const [editPhotoRemoved, setEditPhotoRemoved] = useState(false);
  const [editExtraFields, setEditExtraFields] = useState({});
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editFormError, setEditFormError] = useState('');
  const [pageError, setPageError] = useState('');

  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [stuRes, clsRes, secRes, sesRes] = await Promise.all([
        teacherApi.getStudents(),
        teacherApi.getClasses(),
        teacherApi.getSections(),
        teacherApi.getSessions(),
      ]);
      setStudents(stuRes.data.results || stuRes.data);
      setClasses(clsRes.data.results || clsRes.data);
      setSections(secRes.data.results || secRes.data);
      setSessions(sesRes.data.results || sesRes.data);
    } catch (err) {
      console.error('Failed to load students for teacher:', err);
    } finally {
      setLoading(false);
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
      blood_group: student.blood_group || '',
      father_name: student.father_name || '',
      mother_name: student.mother_name || '',
      emergency_contact: student.emergency_contact || '',
      address: student.address || '',
      photo_number: student.photo_number || '',
      current_session: student.current_session || '',
      current_class: student.current_class || '',
      current_section: student.current_section || '',
      id_card_status:
        student.id_card_status === 'printed' || student.id_card_status === 'delivered'
          ? 'approved'
          : student.id_card_status || 'pending',
    });
    setEditPhotoFile(null);
    setEditPhotoPreview(student.photo || null);
    setEditPhotoRemoved(false);
    setEditExtraFields(
      student.extra_fields && typeof student.extra_fields === 'object'
        ? { ...student.extra_fields }
        : {}
    );
    setEditFormError('');
    setIsEditModalOpen(true);
  };

  const handleUpdateStudent = async (e) => {
    e.preventDefault();
    setEditFormError('');
    if (!editFormData.first_name.trim()) {
      setEditFormError('Student first name is required.');
      return;
    }
    if (
      editFormData.emergency_contact &&
      editFormData.emergency_contact.replace(/\D/g, '').length < 10
    ) {
      setEditFormError('Please enter a valid 10-digit emergency contact phone number.');
      return;
    }

    setEditSubmitting(true);

    try {
      const data = new FormData();
      Object.entries(editFormData).forEach(([key, val]) => {
        if (val !== undefined && val !== null) {
          data.append(key, typeof val === 'string' ? val.trim() : val);
        }
      });
      if (editPhotoFile) {
        data.append('photo', editPhotoFile);
      } else if (editPhotoRemoved) {
        data.append('clear_photo', 'true');
      }
      if (editExtraFields && Object.keys(editExtraFields).length > 0) {
        data.append('extra_fields', JSON.stringify(editExtraFields));
      }

      await teacherApi.updateStudent(editStudent.id, data);
      setIsEditModalOpen(false);
      setEditStudent(null);
      setEditPhotoFile(null);
      setEditPhotoRemoved(false);
      fetchData();
    } catch (err) {
      const errData = err.response?.data;
      setEditFormError(
        errData?.admission_number?.[0] ||
          errData?.current_section?.[0] ||
          errData?.id_card_status?.[0] ||
          errData?.photo?.[0] ||
          errData?.detail ||
          (errData && typeof errData === 'object' ? Object.values(errData).flat().join(' ') : '') ||
          'Error updating student. Ensure inputs are valid.'
      );
    } finally {
      setEditSubmitting(false);
    }
  };

  const isStudentApproved = (status) => {
    const st = (status || '').toLowerCase();
    return st === 'approved' || st === 'printed' || st === 'delivered';
  };

  const handleUpdateStatus = async (studentId, newStatus) => {
    setUpdatingId(studentId);
    setPageError('');
    try {
      await teacherApi.updateStudentCardStatus(studentId, newStatus);
      setStudents((prev) =>
        prev.map((s) => (s.id === studentId ? { ...s, id_card_status: newStatus } : s))
      );
    } catch (err) {
      console.error('Failed to update student card status:', err);
      setPageError(err.response?.data?.detail || 'Failed to update status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleBulkStatus = async (newStatus) => {
    if (selectedStudentIds.length === 0) return;
    setPageError('');
    try {
      await teacherApi.bulkStatusUpdate({
        student_ids: selectedStudentIds,
        status: newStatus,
      });
      setStudents((prev) =>
        prev.map((s) =>
          selectedStudentIds.includes(s.id) ? { ...s, id_card_status: newStatus } : s
        )
      );
      setSelectedStudentIds([]);
    } catch (err) {
      console.error('Failed to bulk update status:', err);
      setPageError(err.response?.data?.detail || 'Failed to update selected student statuses.');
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

    let matchesStatus = true;
    if (selectedStatus) {
      const st = (s.id_card_status || '').toLowerCase();
      if (selectedStatus === 'approved') {
        matchesStatus = st === 'approved' || st === 'printed' || st === 'delivered';
      } else if (selectedStatus === 'pending') {
        matchesStatus = st === 'pending';
      } else {
        matchesStatus = st === selectedStatus.toLowerCase();
      }
    }

    return matchesSearch && matchesClass && matchesSection && matchesStatus;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedStudents = filtered.slice(
    (safeCurrentPage - 1) * PAGE_SIZE,
    safeCurrentPage * PAGE_SIZE
  );

  useEffect(() => {
    setCurrentPage(1);
    setSelectedStudentIds([]);
  }, [search, selectedClass, selectedSection, selectedStatus]);

  const handlePageChange = (nextPage) => {
    setCurrentPage(nextPage);
    listTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const isCurrentPageAllSelected =
    paginatedStudents.length > 0 &&
    paginatedStudents.every((s) => selectedStudentIds.includes(s.id));

  const columns = [
    {
      header: (
        <input
          type="checkbox"
          checked={isCurrentPageAllSelected}
          onChange={(e) => {
            const pageIds = paginatedStudents.map((s) => s.id);
            if (e.target.checked) {
              setSelectedStudentIds((prev) => Array.from(new Set([...prev, ...pageIds])));
            } else {
              setSelectedStudentIds((prev) => prev.filter((id) => !pageIds.includes(id)));
            }
          }}
          title="Select All Students on This Page"
          aria-label="Select All Students on This Page"
        />
      ),
      render: (row) => (
        <input
          type="checkbox"
          checked={selectedStudentIds.includes(row.id)}
          onChange={() => {
            if (selectedStudentIds.includes(row.id)) {
              setSelectedStudentIds(selectedStudentIds.filter((id) => id !== row.id));
            } else {
              setSelectedStudentIds([...selectedStudentIds, row.id]);
            }
          }}
        />
      ),
    },
    {
      header: 'Student Name',
      render: (row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {row.photo ? (
            <img src={row.photo} alt="" style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
          ) : (
            <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(79, 70, 229, 0.2)', color: '#818cf8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700', flexShrink: 0 }}>
              {row.first_name?.[0] || 'S'}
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
      render: (row) => (row.section_name ? `${row.class_name || ''} - ${row.section_name}` : row.class_name || 'N/A'),
    },
    {
      header: 'Blood Group',
      render: (row) => <span style={{ color: '#fb7185', fontWeight: '700' }}>{row.blood_group || 'N/A'}</span>,
    },
    {
      header: 'Card Status',
      render: (row) => {
        const approved = isStudentApproved(row.id_card_status);
        const statusKey = (row.id_card_status || 'pending').toLowerCase();
        return (
          <span
            className={`badge badge-${statusKey}`}
            style={{
              textTransform: 'capitalize',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
            }}
          >
            <span
              className={`pulse-dot ${approved ? 'active' : ''}`}
              style={{ width: '5px', height: '5px' }}
            />
            <span>{row.id_card_status || 'Pending'}</span>
          </span>
        );
      },
    },
    {
      header: 'Actions',
      render: (row) => {
        const approved = isStudentApproved(row.id_card_status);
        return (
          <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
            {!approved && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => handleOpenEdit(row)}
                title="Edit Student Information"
                style={{
                  padding: '0.4rem 0.55rem',
                  color: '#4f46e5',
                  borderColor: 'rgba(79, 70, 229, 0.3)',
                  background: 'rgba(79, 70, 229, 0.08)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Edit2 size={13} />
              </button>
            )}
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setPreviewStudent(row)}
              title="Preview ID Card"
            >
              <Eye size={14} /> ID Card
            </button>
            {!approved && (
              <button
                type="button"
                className="btn btn-sm btn-success"
                onClick={() => handleUpdateStatus(row.id, 'approved')}
                disabled={updatingId === row.id}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  fontSize: '0.78rem',
                  padding: '0.35rem 0.65rem',
                }}
                title="Approve ID Card"
              >
                {updatingId === row.id ? (
                  '...'
                ) : (
                  <>
                    <CheckCircle2 size={13} /> Approve
                  </>
                )}
              </button>
            )}
          </div>
        );
      },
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
          {selectedStudentIds.some((id) => {
            const s = students.find((st) => st.id === id);
            return s && !isStudentApproved(s.id_card_status);
          }) && (
            <button
              className="btn btn-success"
              onClick={() => handleBulkStatus('approved')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <CheckCircle2 size={16} /> Approve Selected ({
                selectedStudentIds.filter((id) => {
                  const s = students.find((st) => st.id === id);
                  return s && !isStudentApproved(s.id_card_status);
                }).length
              })
            </button>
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

          <button className="btn btn-primary" onClick={() => navigate('/teacher/add-student')}>
            <Plus size={16} /> Enroll New Student
          </button>
        </div>
      </div>

      {pageError && (
        <div
          className="badge-inactive"
          style={{
            padding: '0.75rem 1rem',
            borderRadius: 'var(--radius-md)',
            marginBottom: '1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.875rem',
          }}
        >
          <AlertCircle size={16} />
          <span>{pageError}</span>
        </div>
      )}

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
          onChange={(e) => {
            setSelectedClass(e.target.value);
            setSelectedSection('');
          }}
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
          {sections
            .filter((s) => !selectedClass || String(s.class_level) === String(selectedClass))
            .map((s) => (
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
          <option value="pending">Pending Only</option>
          <option value="approved">Approved Only</option>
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
        ) : filtered.length === 0 ? (
          <div className="glass-card" style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-secondary)' }}>
            No students found matching current filters.
          </div>
        ) : (
          <div className="items-grid">
            {paginatedStudents.map((student) => {
              const approved = isStudentApproved(student.id_card_status);
              return (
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
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.45rem', gap: '0.4rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                        <input
                          type="checkbox"
                          checked={selectedStudentIds.includes(student.id)}
                          onChange={() => {
                            if (selectedStudentIds.includes(student.id)) {
                              setSelectedStudentIds(selectedStudentIds.filter((id) => id !== student.id));
                            } else {
                              setSelectedStudentIds([...selectedStudentIds, student.id]);
                            }
                          }}
                          style={{ cursor: 'pointer', transform: 'scale(1.1)' }}
                        />
                        {student.photo ? (
                          <img
                            src={student.photo}
                            alt=""
                            style={{
                              width: '36px',
                              height: '38px',
                              borderRadius: '8px',
                              objectFit: 'cover',
                              border: '1.5px solid rgba(79, 70, 229, 0.4)',
                              boxShadow: '0 2px 6px rgba(0, 0, 0, 0.25)',
                              flexShrink: 0,
                            }}
                          />
                        ) : (
                          <div
                            style={{
                              width: '36px',
                              height: '38px',
                              borderRadius: '8px',
                              background: 'linear-gradient(135deg, rgba(79, 70, 229, 0.25), rgba(6, 182, 212, 0.2))',
                              border: '1.5px solid rgba(79, 70, 229, 0.3)',
                              color: '#818cf8',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: '800',
                              fontSize: '0.95rem',
                              flexShrink: 0,
                            }}
                          >
                            {student.first_name?.[0]?.toUpperCase() || 'S'}
                          </div>
                        )}
                        <div style={{ minWidth: 0 }}>
                          <h4 style={{ margin: 0, fontSize: '0.88rem', fontWeight: '700', color: 'var(--text-primary)', wordBreak: 'break-word', lineHeight: 1.2 }}>
                            {student.full_name}
                          </h4>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', display: 'flex', gap: '0.3rem', flexWrap: 'wrap', marginTop: '2px', alignItems: 'center' }}>
                            <span style={{ fontFamily: 'monospace', fontSize: '0.68rem', background: 'rgba(6, 182, 212, 0.1)', color: '#06b6d4', padding: '1px 5px', borderRadius: '4px', border: '1px solid rgba(6, 182, 212, 0.25)', fontWeight: '700' }}>
                              {student.admission_number}
                            </span>
                            <span style={{ color: 'var(--text-muted)' }}>Roll #{student.roll_number || 'N/A'}</span>
                          </div>
                        </div>
                      </div>
                      <span
                        className={`badge badge-${(student.id_card_status || 'pending').toLowerCase()}`}
                        style={{
                          textTransform: 'capitalize',
                          flexShrink: 0,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                        }}
                      >
                        <span
                          className={`pulse-dot ${approved ? 'active' : ''}`}
                          style={{ width: '5px', height: '5px' }}
                        />
                        <span>{student.id_card_status || 'Pending'}</span>
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.28rem', marginBottom: '0.48rem' }}>
                      <span style={{ fontSize: '0.68rem', background: 'var(--bg-card-subtle)', padding: '0.14rem 0.42rem', borderRadius: '4px', border: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                        {student.section_name ? `${student.class_name || 'Class'} - ${student.section_name}` : student.class_name || 'Class'}
                      </span>
                      {student.blood_group && (
                        <span style={{ fontSize: '0.68rem', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '0.14rem 0.42rem', borderRadius: '4px', fontWeight: '600' }}>
                          {student.blood_group}
                        </span>
                      )}
                      {student.emergency_contact && (
                        <span style={{ fontSize: '0.68rem', background: 'var(--bg-card-subtle)', padding: '0.14rem 0.42rem', borderRadius: '4px', border: '1px solid var(--border-color)', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '3px' }}>
                          <Phone size={10} /> {student.emergency_contact}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="entity-card-actions">
                    {!approved && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleOpenEdit(student)}
                        title="Edit Student Information"
                        style={{
                          padding: '0.4rem 0.6rem',
                          color: '#4f46e5',
                          borderColor: 'rgba(79, 70, 229, 0.3)',
                          background: 'rgba(79, 70, 229, 0.08)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Edit2 size={13} />
                      </button>
                    )}
                    <button
                      className="btn btn-secondary btn-sm"
                      style={{ flex: 1, justifyContent: 'center' }}
                      onClick={() => setPreviewStudent(student)}
                    >
                      <Eye size={14} /> ID Card
                    </button>
                    {!approved && (
                      <button
                        type="button"
                        className="btn btn-sm btn-success"
                        style={{ flex: 1, justifyContent: 'center', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                        onClick={() => handleUpdateStatus(student.id, 'approved')}
                        disabled={updatingId === student.id}
                        title="Approve ID Card"
                      >
                        {updatingId === student.id ? (
                          '...'
                        ) : (
                          <>
                            <CheckCircle2 size={13} /> Approve
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <Table
          columns={columns}
          data={paginatedStudents}
          loading={loading}
          emptyMessage="No students found."
        />
      )}

      {!loading && filtered.length > 0 && (
        <Pagination
          currentPage={safeCurrentPage}
          totalItems={filtered.length}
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

      {/* Edit Student Modal */}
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
                  <option value="">Select Blood Group...</option>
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
                <label className="form-label">Admission Number (Unique)</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. ADM-2025-101"
                  value={editFormData.admission_number}
                  onChange={(e) => setEditFormData({ ...editFormData, admission_number: e.target.value })}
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
                  onChange={(e) => setEditFormData({ ...editFormData, current_class: e.target.value, current_section: '' })}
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
                <label className="form-label">Section</label>
                <select
                  className="form-control"
                  value={editFormData.current_section}
                  onChange={(e) => setEditFormData({ ...editFormData, current_section: e.target.value })}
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
                <label className="form-label">Academic Session</label>
                <select
                  className="form-control"
                  value={editFormData.current_session}
                  onChange={(e) => setEditFormData({ ...editFormData, current_session: e.target.value })}
                >
                  {sessions.filter((s) => s.is_active || String(s.id) === String(editFormData.current_session)).length > 0 ? (
                    sessions
                      .filter((s) => s.is_active || String(s.id) === String(editFormData.current_session))
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} {s.is_active ? '(Active Term)' : ''}
                        </option>
                      ))
                  ) : (
                    <option value="">No active session</option>
                  )}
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
                  <option value="approved">Approved</option>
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
              photoNumber={editFormData.photo_number}
              onPhotoNumberChange={(val) => setEditFormData({ ...editFormData, photo_number: val })}
              onPhotoSelected={(file, dataUrl) => {
                setEditPhotoFile(file);
                setEditPhotoPreview(dataUrl);
                setEditPhotoRemoved(false);
                setEditFormError('');
              }}
              onPhotoRemoved={() => {
                setEditPhotoFile(null);
                setEditPhotoPreview(null);
                setEditPhotoRemoved(true);
              }}
            />
          </div>

          {Object.keys(editExtraFields).length > 0 && (
            <div className="form-card-section">
              <div className="form-card-header">
                <div className="form-card-header-left">
                  <IdCard size={17} color="#818cf8" />
                  <div>
                    <div className="form-card-title">Custom / Imported Fields</div>
                    <div className="form-card-desc">Additional attributes mapped on ID card tokens</div>
                  </div>
                </div>
              </div>
              <div className="form-grid-2">
                {Object.entries(editExtraFields).map(([k, v]) => (
                  <div className="form-group" key={k}>
                    <label className="form-label">{k}</label>
                    <input
                      type="text"
                      className="form-control"
                      value={v ?? ''}
                      onChange={(e) =>
                        setEditExtraFields((prev) => ({ ...prev, [k]: e.target.value }))
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="modal-footer" style={{ background: 'transparent' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsEditModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={editSubmitting}>
              {editSubmitting ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default TeacherStudentsList;
