import React, { useState, useEffect, useMemo, useRef } from 'react';
import { teacherApi } from '../../api/teacherApi';
import { Table } from '../../components/Table';
import { Modal } from '../../components/Modal';
import { IDCardPreviewModal } from '../../components/IDCardPreviewModal';
import { PhotoCaptureInput } from '../../components/PhotoCaptureInput';
import { Pagination, scrollToListTop } from '../../components/Pagination';
import { NavbarProfileBadge } from '../../components/NavbarProfileBadge';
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
  const [totalStudentsCount, setTotalStudentsCount] = useState(0);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageLoading, setPageLoading] = useState(false);
  const [viewMode, setViewMode] = useState('table'); // 'card' or 'table'
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 20;
  const listTopRef = useRef(null);
  const pendingPageScrollRef = useRef(false);
  const [previewStudentId, setPreviewStudentId] = useState(null);
  const [previewQueueList, setPreviewQueueList] = useState([]);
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
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const buildTeacherStudentParams = (pageOverride = null) => {
    const params = {};
    if (pageOverride) {
      params.page = pageOverride;
      params.page_size = PAGE_SIZE;
    }
    if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
    if (selectedClass) params.class_id = selectedClass;
    if (selectedSection) params.section_id = selectedSection;
    if (selectedStatus) {
      params.id_card_status = selectedStatus === 'approved' ? 'all_approved' : selectedStatus;
    }
    return params;
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    fetchStudentsPage(currentPage);
  }, [currentPage, debouncedSearch, selectedClass, selectedSection, selectedStatus]);

  const fetchStudentsPage = async (page = currentPage) => {
    try {
      setPageLoading(true);
      const stuRes = await teacherApi.getStudents(buildTeacherStudentParams(page));
      const list = Array.isArray(stuRes.data)
        ? stuRes.data
        : (stuRes.data?.results || []);
      const count = Array.isArray(stuRes.data)
        ? list.length
        : (stuRes.data?.count ?? list.length);
      setStudents(list);
      setTotalStudentsCount(count);
    } catch (err) {
      console.error('Failed to load paginated students for teacher:', err);
    } finally {
      setPageLoading(false);
    }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [stuRes, clsRes, secRes, sesRes] = await Promise.all([
        teacherApi.getStudents(buildTeacherStudentParams(currentPage)),
        teacherApi.getClasses(),
        teacherApi.getSections(),
        teacherApi.getSessions(),
      ]);
      const list = Array.isArray(stuRes.data)
        ? stuRes.data
        : (stuRes.data?.results || []);
      const count = Array.isArray(stuRes.data)
        ? list.length
        : (stuRes.data?.count ?? list.length);
      setStudents(list);
      setTotalStudentsCount(count);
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

      const updatedRes = await teacherApi.updateStudent(editStudent.id, data);
      if (updatedRes?.data?.id) {
        setPreviewQueueList((prev) =>
          prev.map((s) => (s.id === updatedRes.data.id ? { ...s, ...updatedRes.data } : s))
        );
      }
      setIsEditModalOpen(false);
      setEditStudent(null);
      setEditPhotoFile(null);
      setEditPhotoRemoved(false);
      await fetchStudentsPage(currentPage);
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
      setPreviewQueueList((prev) =>
        prev.map((s) => (s.id === studentId ? { ...s, id_card_status: newStatus } : s))
      );
      await fetchStudentsPage(currentPage);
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
      setPreviewQueueList((prev) =>
        prev.map((s) =>
          selectedStudentIds.includes(s.id) ? { ...s, id_card_status: newStatus } : s
        )
      );
      setSelectedStudentIds([]);
      await fetchStudentsPage(currentPage);
    } catch (err) {
      console.error('Failed to bulk update status:', err);
      setPageError(err.response?.data?.detail || 'Failed to update selected student statuses.');
    }
  };

  const filtered = students;

  const handleOpenPreview = async (student) => {
    setPreviewStudentId(student.id);
    setPreviewQueueList(students);
    if (totalStudentsCount > students.length) {
      try {
        const res = await teacherApi.getStudents({
          ...buildTeacherStudentParams(null),
          no_page: 'true',
        });
        const fullList = Array.isArray(res.data) ? res.data : (res.data?.results || []);
        if (fullList.length > 0) {
          setPreviewQueueList(fullList);
        }
      } catch (err) {
        console.error('Failed to load full preview queue:', err);
      }
    }
  };

  const previewQueue = useMemo(() => {
    if (!previewStudentId) return [];
    const byId = new Map(students.map((s) => [String(s.id), s]));
    const merged = previewQueueList.map((item) => byId.get(String(item.id)) || item);
    if (merged.length > 0) return merged;
    const single = byId.get(String(previewStudentId));
    return single ? [single] : [];
  }, [previewStudentId, previewQueueList, students]);

  const activePreviewStudent = useMemo(() => {
    if (!previewStudentId) return null;
    return (
      students.find((s) => String(s.id) === String(previewStudentId)) ||
      previewQueueList.find((s) => String(s.id) === String(previewStudentId)) ||
      null
    );
  }, [previewStudentId, students, previewQueueList]);

  const totalPages = Math.max(1, Math.ceil(totalStudentsCount / PAGE_SIZE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedStudents = students;

  useEffect(() => {
    setCurrentPage(1);
    setSelectedStudentIds([]);
  }, [debouncedSearch, selectedClass, selectedSection, selectedStatus]);

  useEffect(() => {
    if (!pageLoading && pendingPageScrollRef.current) {
      pendingPageScrollRef.current = false;
      scrollToListTop(listTopRef.current);
    }
  }, [students, pageLoading]);

  const handlePageChange = (nextPage) => {
    pendingPageScrollRef.current = true;
    setCurrentPage(nextPage);
    scrollToListTop(listTopRef.current);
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
              onClick={() => handleOpenPreview(row)}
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
          <NavbarProfileBadge />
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
        loading || (pageLoading && paginatedStudents.length === 0) ? (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-secondary)' }}>
            Loading students...
          </div>
        ) : paginatedStudents.length === 0 ? (
          <div className="glass-card" style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-secondary)' }}>
            No students found matching current filters.
          </div>
        ) : (
          <div className="items-grid student-cards-grid">
            {paginatedStudents.map((student) => {
              const approved = isStudentApproved(student.id_card_status);
              const displayName =
                student.full_name || `${student.first_name || ''} ${student.last_name || ''}`.trim();
              return (
                <div key={student.id} className="entity-card student-entity-card">
                  <div>
                    <div className="student-card-header">
                      <div className="student-card-identity">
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
                          style={{ cursor: 'pointer', flexShrink: 0 }}
                        />
                        {student.photo ? (
                          <img src={student.photo} alt="" className="student-card-avatar" />
                        ) : (
                          <div className="student-card-avatar-fallback">
                            {student.first_name?.[0]?.toUpperCase() || 'S'}
                          </div>
                        )}
                        <h4 className="student-card-name" title={displayName}>
                          {displayName}
                        </h4>
                      </div>
                      <span
                        className={`badge badge-${(student.id_card_status || 'pending').toLowerCase()} student-card-status`}
                        style={{
                          textTransform: 'capitalize',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                        }}
                      >
                        <span
                          className={`pulse-dot ${approved ? 'active' : ''}`}
                          style={{ width: '5px', height: '5px' }}
                        />
                        <span>{student.id_card_status || 'Pending'}</span>
                      </span>
                    </div>

                    <div className="student-card-adm-row">
                      <span className="student-card-adm-chip" title={student.admission_number || 'N/A'}>
                        {student.admission_number || 'N/A'}
                      </span>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.67rem', whiteSpace: 'nowrap', flexShrink: 0 }}>
                        Roll - {student.roll_number || 'N/A'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.24rem', marginBottom: '0.38rem' }}>
                      <span style={{ fontSize: '0.66rem', background: 'var(--bg-card-subtle)', padding: '0.1rem 0.36rem', borderRadius: '4px', border: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                        {student.section_name ? `${student.class_name || 'Class'} - ${student.section_name}` : student.class_name || 'Class'}
                      </span>
                      {student.blood_group && (
                        <span style={{ fontSize: '0.66rem', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '0.1rem 0.36rem', borderRadius: '4px', fontWeight: '600' }}>
                          {student.blood_group}
                        </span>
                      )}
                      {student.emergency_contact && (
                        <span style={{ fontSize: '0.66rem', background: 'var(--bg-card-subtle)', padding: '0.1rem 0.36rem', borderRadius: '4px', border: '1px solid var(--border-color)', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                          <Phone size={9} /> {student.emergency_contact}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="student-card-actions">
                    {!approved && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleOpenEdit(student)}
                        title="Edit Student Information"
                        style={{
                          color: '#4f46e5',
                          borderColor: 'rgba(79, 70, 229, 0.3)',
                          background: 'rgba(79, 70, 229, 0.08)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <Edit2 size={12} />
                      </button>
                    )}
                    <button
                      className="btn btn-secondary btn-sm"
                      style={{ flex: 1, minWidth: 0, justifyContent: 'center', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                      onClick={() => handleOpenPreview(student)}
                    >
                      <Eye size={13} /> ID Card
                    </button>
                    {!approved && (
                      <button
                        type="button"
                        className="btn btn-sm btn-success"
                        style={{ flex: 1, minWidth: 0, justifyContent: 'center', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                        onClick={() => handleUpdateStatus(student.id, 'approved')}
                        disabled={updatingId === student.id}
                        title="Approve ID Card"
                      >
                        {updatingId === student.id ? (
                          '...'
                        ) : (
                          <>
                            <CheckCircle2 size={12} /> Approve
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
          loading={loading || pageLoading}
          emptyMessage="No students found."
        />
      )}

      {!loading && totalStudentsCount > 0 && (
        <Pagination
          currentPage={safeCurrentPage}
          totalItems={totalStudentsCount}
          pageSize={PAGE_SIZE}
          onPageChange={handlePageChange}
          itemLabel="students"
        />
      )}

      {/* ID Card Live Preview Modal */}
      <IDCardPreviewModal
        isOpen={Boolean(activePreviewStudent)}
        onClose={() => {
          setPreviewStudentId(null);
          setPreviewQueueList([]);
        }}
        student={activePreviewStudent}
        studentsList={previewQueue}
        onSelectStudent={(nextStu) => setPreviewStudentId(nextStu?.id || null)}
        onApproveStudent={(stu) => handleUpdateStatus(stu.id, 'approved')}
        onEditStudent={(stu) => handleOpenEdit(stu)}
        approvingStudentId={updatingId}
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
