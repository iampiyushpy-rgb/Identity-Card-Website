import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { schoolApi } from '../../api/schoolApi';
import { useAuth } from '../../context/AuthContext';
import { Table } from '../../components/Table';
import { Modal } from '../../components/Modal';
import { IDCardPreviewModal } from '../../components/IDCardPreviewModal';
import { PhotoCaptureInput } from '../../components/PhotoCaptureInput';
import { Pagination } from '../../components/Pagination';

const ALL_CLASSES_ID = '__all__';
const UNASSIGNED_CLASS_ID = '__unassigned__';

const hasAssignedClass = (student) => {
  if (student?.current_class || student?.current_class_id) return true;
  const name = (student?.class_name || '').trim().toLowerCase();
  return Boolean(name && !['n/a', 'na', 'none', 'unassigned', 'unassigned class', 'unknown'].includes(name));
};
import {
  GraduationCap,
  Eye,
  Trash2,
  Filter,
  LayoutGrid,
  List,
  Edit2,
  CheckCircle2,
  AlertCircle,
  User,
  Phone,
  IdCard,
  Layers,
  ChevronDown,
  ChevronRight,
  Clock,
  Printer,
} from 'lucide-react';

const EMPTY_STUDENT_FORM = {
  admission_number: '',
  roll_number: '',
  first_name: '',
  last_name: '',
  gender: 'Male',
  dob: '',
  blood_group: '',
  father_name: '',
  mother_name: '',
  emergency_contact: '',
  address: '',
  photo_number: '',
  current_session: '',
  current_class: '',
  current_section: '',
  id_card_status: 'pending',
};

export const Students = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [school, setSchool] = useState(null);
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [viewMode, setViewMode] = useState('card'); // 'card' or 'table'

  // Filters
  const [search, setSearch] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedStatus, setSelectedStatus] = useState(() => searchParams.get('status') || '');
  const [showClassWiseDetails, setShowClassWiseDetails] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 20;
  const listTopRef = useRef(null);

  // Selection & Status Actions
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [previewStudent, setPreviewStudent] = useState(null);

  // Edit Student Modal State
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [studentFormData, setStudentFormData] = useState(EMPTY_STUDENT_FORM);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [photoRemoved, setPhotoRemoved] = useState(false);
  const [extraFields, setExtraFields] = useState({});
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      setPageError('');
      const schoolId = user?.school_id || user?.school;
      const [stuRes, clsRes, secRes, sesRes, schRes] = await Promise.all([
        schoolApi.getStudents(),
        schoolApi.getClasses(),
        schoolApi.getSections(),
        schoolApi.getSessions().catch(() => ({ data: [] })),
        schoolId ? schoolApi.getSchool(schoolId).catch(() => ({ data: null })) : Promise.resolve({ data: null }),
      ]);
      setStudents(stuRes.data.results || stuRes.data);
      setClasses(clsRes.data.results || clsRes.data);
      setSections(secRes.data.results || secRes.data);
      setSessions(sesRes.data.results || sesRes.data);
      if (schRes?.data) setSchool(schRes.data);
    } catch (err) {
      console.error('Failed to load students data:', err);
      setPageError('Failed to load students data. Please refresh.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenEdit = (student) => {
    setEditingStudent(student);
    setStudentFormData({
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
      id_card_status: student.id_card_status || 'pending',
    });
    setPhotoFile(null);
    setPhotoPreview(student.photo || null);
    setPhotoRemoved(false);
    setExtraFields(
      student.extra_fields && typeof student.extra_fields === 'object'
        ? { ...student.extra_fields }
        : {}
    );
    setFormError('');
    setIsFormModalOpen(true);
  };

  const handleSaveStudent = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!studentFormData.first_name.trim()) {
      setFormError('Student first name is required.');
      return;
    }
    if (!studentFormData.current_class) {
      setFormError('Please select a class.');
      return;
    }
    if (
      studentFormData.emergency_contact &&
      studentFormData.emergency_contact.replace(/\D/g, '').length < 10
    ) {
      setFormError('Please enter a valid 10-digit emergency contact phone number.');
      return;
    }

    setFormSubmitting(true);
    try {
      const data = new FormData();
      Object.entries(studentFormData).forEach(([key, val]) => {
        if (val !== undefined && val !== null) {
          data.append(key, typeof val === 'string' ? val.trim() : val);
        }
      });
      if (photoFile) {
        data.append('photo', photoFile);
      } else if (editingStudent && photoRemoved) {
        data.append('clear_photo', 'true');
      }
      if (extraFields && Object.keys(extraFields).length > 0) {
        data.append('extra_fields', JSON.stringify(extraFields));
      }

      if (!editingStudent) {
        return;
      }
      const assignedClassId = studentFormData.current_class;
      const updateRes = await schoolApi.updateStudent(editingStudent.id, data);

      setIsFormModalOpen(false);
      setEditingStudent(null);
      setPhotoFile(null);
      setPhotoRemoved(false);
      await fetchInitialData();
      if (selectedClass === UNASSIGNED_CLASS_ID) {
        const remainingUnassigned = students.filter(
          (s) => s.id !== editingStudent.id && !hasAssignedClass(s)
        );
        if (remainingUnassigned.length === 0) {
          setSelectedClass(String(updateRes?.data?.current_class || assignedClassId || ''));
          setSelectedSection('');
        }
      }
    } catch (err) {
      const errData = err.response?.data;
      const errMsg =
        errData?.first_name?.[0] ||
        errData?.current_class?.[0] ||
        errData?.admission_number?.[0] ||
        errData?.current_section?.[0] ||
        errData?.photo?.[0] ||
        errData?.detail ||
        (errData && typeof errData === 'object' ? Object.values(errData).flat().join(' ') : '') ||
        'Error saving student details. Please verify your inputs.';
      setFormError(String(errMsg));
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleDeleteStudent = async (id) => {
    if (!window.confirm('Are you sure you want to delete this student?')) return;
    setPageError('');
    try {
      await schoolApi.deleteStudent(id);
      const nextStudents = students.filter((s) => s.id !== id);
      setStudents(nextStudents);
      setSelectedStudentIds((prev) => prev.filter((sid) => sid !== id));
      if (
        selectedClass === UNASSIGNED_CLASS_ID &&
        !nextStudents.some((s) => !hasAssignedClass(s))
      ) {
        setSelectedClass('');
        setSelectedSection('');
      }
    } catch (err) {
      setPageError(err.response?.data?.detail || 'Failed to delete student.');
    }
  };

  const handleBulkStatus = async (newStatus) => {
    if (selectedStudentIds.length === 0) return;
    setPageError('');
    try {
      await schoolApi.bulkStatusUpdate({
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
      setPageError(err.response?.data?.detail || 'Failed to update selected student statuses.');
    }
  };

  // Class-wise breakdown for School Students view
  const classStats = useMemo(() => {
    const statsMap = {};
    classes.forEach((cls) => {
      statsMap[cls.id] = {
        id: cls.id,
        name: cls.name,
        total: 0,
        pending: 0,
        approved: 0,
        order: cls.order ?? 99,
      };
    });

    students.forEach((s) => {
      const assigned = hasAssignedClass(s);
      const cId = !assigned
        ? UNASSIGNED_CLASS_ID
        : s.current_class || s.current_class_id || `class_${s.class_name.trim()}`;
      const cName = !assigned
        ? 'Unassigned Class'
        : s.class_name || (statsMap[cId] ? statsMap[cId].name : 'Class');
      if (!statsMap[cId]) {
        statsMap[cId] = {
          id: cId,
          name: cName,
          total: 0,
          pending: 0,
          approved: 0,
          order: !assigned ? 9999 : 99,
        };
      }
      statsMap[cId].total += 1;
      const st = (s.id_card_status || '').toLowerCase();
      if (st === 'approved' || st === 'printed' || st === 'delivered' || st === 'completed') {
        statsMap[cId].approved += 1;
      } else {
        statsMap[cId].pending += 1;
      }
    });

    return Object.values(statsMap).sort((a, b) => {
      if ((a.order ?? 99) !== (b.order ?? 99)) return (a.order ?? 99) - (b.order ?? 99);
      return b.total - a.total;
    });
  }, [classes, students]);

  const totalApprovedCount = students.filter((s) => {
    const st = (s.id_card_status || '').toLowerCase();
    return st === 'approved' || st === 'printed' || st === 'delivered' || st === 'completed';
  }).length;
  const totalPendingCount = students.length - totalApprovedCount;
  const totalPrintedCount = students.filter((s) =>
    ['printed', 'delivered', 'completed'].includes((s.id_card_status || '').toLowerCase())
  ).length;
  const hasActiveStudentView = Boolean(selectedClass || search.trim() || selectedSection || selectedStatus);

  const filteredStudents = students.filter((s) => {
    const matchesSearch =
      search === '' ||
      s.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      s.admission_number?.toLowerCase().includes(search.toLowerCase()) ||
      s.roll_number?.toLowerCase().includes(search.toLowerCase());

    let matchesClass = true;
    if (selectedClass && selectedClass !== ALL_CLASSES_ID) {
      if (selectedClass === UNASSIGNED_CLASS_ID) {
        matchesClass = !hasAssignedClass(s);
      } else if (String(selectedClass).startsWith('class_')) {
        const targetName = String(selectedClass).slice(6).trim().toLowerCase();
        matchesClass = (s.class_name || '').trim().toLowerCase() === targetName;
      } else {
        const studentClassId = String(s.current_class || s.current_class_id || '');
        const studentClassName = (s.class_name || '').trim().toLowerCase();
        const targetClass = classes.find((c) => String(c.id) === String(selectedClass));
        const targetClassName = targetClass ? targetClass.name.trim().toLowerCase() : '';
        matchesClass =
          studentClassId === String(selectedClass) ||
          Boolean(targetClassName && studentClassName === targetClassName);
      }
    }
    const matchesSection = !selectedSection || String(s.current_section) === String(selectedSection);
    const matchesStatus = !selectedStatus || (s.id_card_status || 'pending') === selectedStatus;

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
    setSelectedStudentIds([]);
  }, [search, selectedClass, selectedSection, selectedStatus]);

  const handlePageChange = (nextPage) => {
    setCurrentPage(nextPage);
    listTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const deliveredOnPage = paginatedStudents.filter((s) => s.id_card_status === 'delivered');
  const isCurrentPageAllSelected =
    deliveredOnPage.length > 0 &&
    deliveredOnPage.every((s) => selectedStudentIds.includes(s.id));

  const toggleSelectStudent = (studentId) => {
    setSelectedStudentIds((prev) =>
      prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId]
    );
  };

  const toggleSelectAll = () => {
    const pageIds = deliveredOnPage.map((s) => s.id);
    if (isCurrentPageAllSelected) {
      setSelectedStudentIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedStudentIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const columns = [
    {
      header:
        deliveredOnPage.length > 0 ? (
          <input
            type="checkbox"
            checked={isCurrentPageAllSelected}
            onChange={toggleSelectAll}
            title="Select All Delivered on Page"
            aria-label="Select All Delivered on Page"
          />
        ) : null,
      render: (row) =>
        row.id_card_status === 'delivered' ? (
          <input
            type="checkbox"
            checked={selectedStudentIds.includes(row.id)}
            onChange={() => toggleSelectStudent(row.id)}
            aria-label={`Select ${row.full_name}`}
          />
        ) : null,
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
              {row.first_name?.[0]?.toUpperCase() || 'S'}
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
      render: (row) => <span className={`badge badge-${row.id_card_status || 'pending'}`}>{row.id_card_status || 'pending'}</span>,
    },
    {
      header: 'Actions',
      render: (row) => (
        <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => handleOpenEdit(row)}
            title="Edit Student"
          >
            <Edit2 size={14} />
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setPreviewStudent(row)}
            title="Generate / Print ID Card"
          >
            <Eye size={14} /> ID Card
          </button>
          <button
            type="button"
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
            <GraduationCap size={28} color="#4f46e5" /> Student Details
          </h1>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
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

      {/* Class-Wise Details Section (Default entry view) */}
      <div className="class-wise-summary-section" style={{ marginBottom: '0.85rem' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: showClassWiseDetails ? '0.55rem' : 0,
            flexWrap: 'wrap',
            gap: '0.45rem',
          }}
        >
          <button
            type="button"
            onClick={() => setShowClassWiseDetails((prev) => !prev)}
            aria-expanded={showClassWiseDetails}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              background: 'transparent',
              border: 'none',
              padding: '0.2rem 0.35rem',
              marginLeft: '-0.35rem',
              borderRadius: '8px',
              cursor: 'pointer',
              color: 'var(--text-primary)',
            }}
          >
            <Layers size={18} style={{ color: 'var(--primary)' }} />
            <h3 style={{ fontSize: '1rem', fontWeight: '700', color: 'var(--text-primary)', margin: 0 }}>
              Class-Wise Details
            </h3>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.2rem',
                fontSize: '0.72rem',
                fontWeight: '600',
                color: 'var(--primary)',
                background: 'rgba(var(--primary-rgb, 79, 70, 229), 0.1)',
                border: '1px solid rgba(var(--primary-rgb, 79, 70, 229), 0.25)',
                padding: '0.15rem 0.5rem',
                borderRadius: '999px',
              }}
            >
              {showClassWiseDetails ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              <span>{classStats.length} Classes</span>
            </span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', fontSize: '0.78rem', flexWrap: 'wrap' }}>
            {selectedClass && (
              <button
                type="button"
                onClick={() => {
                  setSelectedClass('');
                  setSelectedSection('');
                }}
                className="btn btn-secondary btn-sm"
                style={{
                  fontSize: '0.72rem',
                  padding: '0.2rem 0.55rem',
                  height: 'auto',
                  minHeight: '26px',
                  color: 'var(--primary)',
                  borderColor: 'rgba(var(--primary-rgb, 79, 70, 229), 0.3)',
                  fontWeight: 600,
                }}
              >
                ✕ Clear Selection
              </button>
            )}
            <span style={{ color: 'var(--text-secondary)' }}>
              Total: <strong>{students.length}</strong>
            </span>
            <span className="badge badge-printed" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <CheckCircle2 size={12} /> {totalApprovedCount} Approved
            </span>
            <span
              className="badge"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem',
                background: 'rgba(108, 92, 231, 0.14)',
                color: '#6C5CE7',
                border: '1px solid rgba(108, 92, 231, 0.28)',
              }}
            >
              <Printer size={12} /> {totalPrintedCount} Printed
            </span>
            <span className="badge badge-pending" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <Clock size={12} /> {totalPendingCount} Pending
            </span>
          </div>
        </div>

        {showClassWiseDetails && (
          <div className="class-cards-grid">
            <div
              className={`class-status-card ${selectedClass === ALL_CLASSES_ID ? 'selected-class' : ''}`}
              onClick={() => {
                setSelectedClass(selectedClass === ALL_CLASSES_ID ? '' : ALL_CLASSES_ID);
                setSelectedSection('');
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedClass(selectedClass === ALL_CLASSES_ID ? '' : ALL_CLASSES_ID);
                  setSelectedSection('');
                }
              }}
              title="Click to view all students across all classes"
            >
              <div className="class-card-top">
                <span className="class-name-title">All Students</span>
                <span className="class-total-badge">{students.length} Students</span>
              </div>
              <div className="class-card-status-row">
                <div className="class-stat-mini approved">
                  <span className="stat-num">{totalApprovedCount}</span>
                  <span className="stat-label">Approved</span>
                </div>
                <div className="class-stat-mini pending">
                  <span className="stat-num">{totalPendingCount}</span>
                  <span className="stat-label">Pending</span>
                </div>
              </div>
            </div>

            {classStats.map((cs) => {
              const isSelected = String(selectedClass) === String(cs.id);
              return (
                <div
                  key={cs.id}
                  className={`class-status-card ${isSelected ? 'selected-class' : ''}`}
                  onClick={() => {
                    setSelectedClass(isSelected ? '' : String(cs.id));
                    setSelectedSection('');
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedClass(isSelected ? '' : String(cs.id));
                      setSelectedSection('');
                    }
                  }}
                  title={`Click to view ${cs.name} students`}
                >
                  <div className="class-card-top">
                    <span className="class-name-title">{cs.name}</span>
                    <span className="class-total-badge">{cs.total} Students</span>
                  </div>
                  <div className="class-card-status-row">
                    <div className="class-stat-mini approved">
                      <span className="stat-num">{cs.approved}</span>
                      <span className="stat-label">Approved</span>
                    </div>
                    <div className="class-stat-mini pending">
                      <span className="stat-num">{cs.pending}</span>
                      <span className="stat-label">Pending</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Filters & Student List (Shown only after selecting a class or active filter) */}
      {!hasActiveStudentView ? (
        <div
          className="glass-card"
          style={{
            padding: '1.5rem',
            textAlign: 'center',
            color: 'var(--text-secondary)',
            fontSize: '0.88rem',
          }}
        >
          {loading ? 'Loading classes...' : 'Click any class card above to view its students.'}
        </div>
      ) : (
        <>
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
          <option value={ALL_CLASSES_ID}>All Students ({students.length})</option>
          {classStats.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.total})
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
            .filter(
              (s) =>
                !selectedClass ||
                selectedClass === ALL_CLASSES_ID ||
                String(s.class_level) === String(selectedClass)
            )
            .map((s) => (
              <option key={s.id} value={s.id}>
                {s.class_name} - {s.name}
              </option>
            ))}
        </select>

        <select
          className="filter-control"
          value={selectedStatus}
          onChange={(e) => {
            const val = e.target.value;
            setSelectedStatus(val);
            if (val) {
              setSearchParams({ status: val });
            } else {
              setSearchParams({});
            }
          }}
        >
          <option value="">All Card Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="delivered">Delivered</option>
          <option value="completed">Completed</option>
        </select>

        {(selectedClass || selectedSection || selectedStatus || search) && (
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setSearch('');
              setSelectedClass('');
              setSelectedSection('');
              setSelectedStatus('');
              setSearchParams({});
            }}
          >
            Clear Filters
          </button>
        )}
      </div>

      {selectedStudentIds.length > 0 && (
        <div
          className="glass-card"
          style={{
            padding: '0.75rem 1rem',
            marginBottom: '1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.5rem',
          }}
        >
          <strong style={{ fontSize: '0.85rem' }}>{selectedStudentIds.length} students selected</strong>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button className="btn btn-success btn-sm" onClick={() => handleBulkStatus('completed')}>
              <CheckCircle2 size={13} /> Mark Completed
            </button>
            <button className="btn btn-secondary btn-sm" onClick={() => setSelectedStudentIds([])}>
              Deselect All
            </button>
          </div>
        </div>
      )}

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
            {paginatedStudents.map((student) => {
              const isDone =
                student.id_card_status === 'approved' ||
                student.id_card_status === 'printed' ||
                student.id_card_status === 'delivered' ||
                student.id_card_status === 'completed';
              return (
                <div key={student.id} className="entity-card">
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
                        {student.id_card_status === 'delivered' && (
                          <input
                            type="checkbox"
                            checked={selectedStudentIds.includes(student.id)}
                            onChange={() => toggleSelectStudent(student.id)}
                            style={{ cursor: 'pointer', transform: 'scale(1.1)' }}
                          />
                        )}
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
                          <div style={{ fontWeight: '700', fontSize: '0.88rem', color: 'var(--text-primary)', wordBreak: 'break-word', lineHeight: 1.2 }}>
                            {student.full_name}
                          </div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '0.3rem', flexWrap: 'wrap' }}>
                            <span>Adm:</span>
                            <span style={{ fontFamily: 'monospace', fontSize: '0.68rem', background: 'rgba(6, 182, 212, 0.1)', color: '#06b6d4', padding: '1px 5px', borderRadius: '4px', border: '1px solid rgba(6, 182, 212, 0.25)', fontWeight: '700' }}>
                              {student.admission_number}
                            </span>
                          </div>
                        </div>
                      </div>
                      <span className={`badge badge-${student.id_card_status || 'pending'}`} style={{ flexShrink: 0 }}>
                        <span className={`pulse-dot ${isDone ? 'active' : ''}`} style={{ width: '5px', height: '5px' }} />
                        <span>{student.id_card_status || 'pending'}</span>
                      </span>
                    </div>

                    <div style={{ background: 'var(--bg-glass)', borderRadius: 'var(--radius-sm)', padding: '0.42rem 0.6rem', marginBottom: '0.5rem', fontSize: '0.74rem', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Class &amp; Section:</span>
                        <strong style={{ color: 'var(--text-primary)' }}>
                          {student.section_name ? `${student.class_name || 'N/A'} - ${student.section_name}` : student.class_name || 'N/A'}
                        </strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Roll • Blood:</span>
                        <span>
                          <span style={{ color: 'var(--text-primary)' }}>{student.roll_number || 'N/A'}</span>
                          <span style={{ color: 'var(--text-muted)', margin: '0 4px' }}>•</span>
                          <strong style={{ color: '#fb7185' }}>{student.blood_group || 'N/A'}</strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="entity-card-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleOpenEdit(student)}
                      title="Edit Student"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setPreviewStudent(student)}
                      style={{ flex: 1, justifyContent: 'center' }}
                    >
                      <Eye size={14} /> ID Card
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDeleteStudent(student.id)}
                      title="Delete Student"
                    >
                      <Trash2 size={14} />
                    </button>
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
        </>
      )}

      {/* ID Card Live Preview Modal */}
      <IDCardPreviewModal
        isOpen={!!previewStudent}
        onClose={() => setPreviewStudent(null)}
        student={previewStudent}
        school={school}
      />

      {/* Edit Student Modal */}
      <Modal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        title={editingStudent ? `Edit Student: ${editingStudent.full_name || editingStudent.first_name}` : 'Edit Student'}
        maxWidth="720px"
      >
        {formError && (
          <div
            className="badge-inactive"
            style={{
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

        <form onSubmit={handleSaveStudent}>
          <div className="form-card-section">
            <div className="form-card-header">
              <div className="form-card-header-left">
                <User size={17} color="#4f46e5" />
                <div className="form-card-title">Student Identity Information</div>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">First Name *</label>
                <input
                  type="text"
                  className="form-control"
                  value={studentFormData.first_name}
                  onChange={(e) => setStudentFormData({ ...studentFormData, first_name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Last Name</label>
                <input
                  type="text"
                  className="form-control"
                  value={studentFormData.last_name}
                  onChange={(e) => setStudentFormData({ ...studentFormData, last_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Gender</label>
                <select
                  className="form-control"
                  value={studentFormData.gender}
                  onChange={(e) => setStudentFormData({ ...studentFormData, gender: e.target.value })}
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">D.O.B</label>
                <input
                  type="date"
                  className="form-control"
                  value={studentFormData.dob}
                  onChange={(e) => setStudentFormData({ ...studentFormData, dob: e.target.value })}
                />
              </div>
              <div className="form-group form-grid-full" style={{ marginBottom: 0 }}>
                <label className="form-label">Blood Group</label>
                <select
                  className="form-control"
                  value={studentFormData.blood_group}
                  onChange={(e) => setStudentFormData({ ...studentFormData, blood_group: e.target.value })}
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

          <div className="form-card-section">
            <div className="form-card-header">
              <div className="form-card-header-left">
                <GraduationCap size={17} color="#06b6d4" />
                <div className="form-card-title">Academic Details &amp; Card Status</div>
              </div>
            </div>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">Admission Number</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Auto-generated if left blank"
                  value={studentFormData.admission_number}
                  onChange={(e) => setStudentFormData({ ...studentFormData, admission_number: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Roll Number</label>
                <input
                  type="text"
                  className="form-control"
                  value={studentFormData.roll_number}
                  onChange={(e) => setStudentFormData({ ...studentFormData, roll_number: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Class *</label>
                <select
                  className="form-control"
                  value={studentFormData.current_class}
                  onChange={(e) => setStudentFormData({ ...studentFormData, current_class: e.target.value, current_section: '' })}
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
                  value={studentFormData.current_section}
                  onChange={(e) => setStudentFormData({ ...studentFormData, current_section: e.target.value })}
                >
                  <option value="">Select Section...</option>
                  {sections
                    .filter((sec) => !studentFormData.current_class || String(sec.class_level) === String(studentFormData.current_class))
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
                  value={studentFormData.current_session}
                  onChange={(e) => setStudentFormData({ ...studentFormData, current_session: e.target.value })}
                >
                  {sessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.is_active ? '(Active Term)' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Card Status</label>
                <select
                  className="form-control"
                  value={studentFormData.id_card_status}
                  onChange={(e) => setStudentFormData({ ...studentFormData, id_card_status: e.target.value })}
                >
                  <option value="pending">Pending</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            </div>
          </div>

          <div className="form-card-section">
            <div className="form-card-header">
              <div className="form-card-header-left">
                <Phone size={17} color="#10b981" />
                <div className="form-card-title">Guardian &amp; Contact Information</div>
              </div>
            </div>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">Father / Guardian Name</label>
                <input
                  type="text"
                  className="form-control"
                  value={studentFormData.father_name}
                  onChange={(e) => setStudentFormData({ ...studentFormData, father_name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Emergency Contact Phone</label>
                <input
                  type="text"
                  className="form-control"
                  value={studentFormData.emergency_contact}
                  onChange={(e) => setStudentFormData({ ...studentFormData, emergency_contact: e.target.value })}
                />
              </div>
              <div className="form-group form-grid-full" style={{ marginBottom: 0 }}>
                <label className="form-label">Residential Address</label>
                <textarea
                  className="form-control"
                  rows={2}
                  value={studentFormData.address}
                  onChange={(e) => setStudentFormData({ ...studentFormData, address: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="form-card-section">
            <div className="form-card-header">
              <div className="form-card-header-left">
                <IdCard size={17} color="#f59e0b" />
                <div className="form-card-title">Student Photo</div>
              </div>
            </div>
            <PhotoCaptureInput
              photoPreview={photoPreview}
              photoNumber={studentFormData.photo_number}
              onPhotoNumberChange={(val) => setStudentFormData({ ...studentFormData, photo_number: val })}
              onPhotoSelected={(file, dataUrl) => {
                setPhotoFile(file);
                setPhotoPreview(dataUrl);
                setPhotoRemoved(false);
                setFormError('');
              }}
              onPhotoRemoved={() => {
                setPhotoFile(null);
                setPhotoPreview(null);
                setPhotoRemoved(true);
              }}
            />
          </div>

          {Object.keys(extraFields).length > 0 && (
            <div className="form-card-section">
              <div className="form-card-header">
                <div className="form-card-header-left">
                  <Layers size={17} color="#818cf8" />
                  <div className="form-card-title">Custom / Imported Fields</div>
                </div>
              </div>
              <div className="form-grid-2">
                {Object.entries(extraFields).map(([k, v]) => (
                  <div className="form-group" key={k}>
                    <label className="form-label">{k}</label>
                    <input
                      type="text"
                      className="form-control"
                      value={v ?? ''}
                      onChange={(e) =>
                        setExtraFields((prev) => ({ ...prev, [k]: e.target.value }))
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="modal-footer" style={{ background: 'transparent' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsFormModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={formSubmitting}>
              {formSubmitting ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Students;
