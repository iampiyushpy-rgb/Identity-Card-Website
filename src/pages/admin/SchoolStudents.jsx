import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { adminApi } from '../../api/adminApi';
import { IDCardPreviewModal } from '../../components/IDCardPreviewModal';
import { BulkStudentImportModal } from '../../components/BulkStudentImportModal';
import { BulkPhotoImportModal } from '../../components/BulkPhotoImportModal';
import { Modal } from '../../components/Modal';
import { PhotoCaptureInput } from '../../components/PhotoCaptureInput';
import { Pagination, scrollToListTop } from '../../components/Pagination';
import { NavbarProfileBadge } from '../../components/NavbarProfileBadge';

const ALL_CLASSES_ID = '__all__';
const UNASSIGNED_CLASS_ID = '__unassigned__';

const hasAssignedClass = (student) => {
  if (student?.current_class || student?.current_class_id) return true;
  const name = (student?.class_name || '').trim().toLowerCase();
  return Boolean(name && !['n/a', 'na', 'none', 'unassigned', 'unassigned class', 'unknown'].includes(name));
};

const isSelectableForBulk = (student) => {
  const st = (student?.id_card_status || 'pending').toLowerCase();
  return st === 'approved' || st === 'printed';
};
import {
  GraduationCap,
  ArrowLeft,
  Building2,
  Eye,
  CheckCircle2,
  Clock,
  Printer,
  Truck,
  Filter,
  Search,
  LayoutGrid,
  List,
  CheckSquare,
  Square,
  ShieldCheck,
  RefreshCw,
  Layers,
  Sparkles,
  FileSpreadsheet,
  Images,
  Edit2,
  User,
  Phone,
  IdCard,
  AlertCircle,
  ChevronDown,
  ChevronRight,
  Trash2,
} from 'lucide-react';

export const SchoolStudents = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [school, setSchool] = useState(null);
  const [students, setStudents] = useState([]);
  const [studentSummary, setStudentSummary] = useState({
    total: 0,
    approved: 0,
    printed: 0,
    pending: 0,
    classes: [],
    unassigned: { id: UNASSIGNED_CLASS_ID, name: 'Unassigned Class', total: 0, approved: 0, pending: 0 },
  });
  const [totalFilteredCount, setTotalFilteredCount] = useState(0);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageLoading, setPageLoading] = useState(false);

  // Filters & Views
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedSectionId, setSelectedSectionId] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [viewMode, setViewMode] = useState('table'); // 'table' or 'card'
  const [showClassWiseDetails, setShowClassWiseDetails] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 20;
  const listTopRef = useRef(null);
  const pendingPageScrollRef = useRef(false);

  // Selection & Actions
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isPhotoImportModalOpen, setIsPhotoImportModalOpen] = useState(false);
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [selectedStudentsMap, setSelectedStudentsMap] = useState({});
  const [selectingAllFiltered, setSelectingAllFiltered] = useState(false);
  const [previewStudent, setPreviewStudent] = useState(null);
  const [printQueue, setPrintQueue] = useState(null);
  const [statusUpdating, setStatusUpdating] = useState(null);

  // Edit Student Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editStudent, setEditStudent] = useState(null);
  const [editFormData, setEditFormData] = useState({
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
  });
  const [editPhotoFile, setEditPhotoFile] = useState(null);
  const [editPhotoPreview, setEditPhotoPreview] = useState(null);
  const [editPhotoRemoved, setEditPhotoRemoved] = useState(false);
  const [editExtraFields, setEditExtraFields] = useState({});
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editFormError, setEditFormError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const hasActiveFilter = Boolean(
    selectedClassId || debouncedSearch.trim() || selectedSectionId || selectedStatus
  );

  const buildStudentQueryParams = (pageOverride = null) => {
    const params = {};
    if (pageOverride) {
      params.page = pageOverride;
      params.page_size = PAGE_SIZE;
    }
    if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
    if (selectedClassId && selectedClassId !== ALL_CLASSES_ID) {
      params.class_id = selectedClassId;
    }
    if (selectedSectionId) params.section_id = selectedSectionId;
    if (selectedStatus) params.id_card_status = selectedStatus;
    return params;
  };

  const fetchStudentSummary = async () => {
    try {
      const summaryRes = await adminApi.getStudentSummary(id);
      if (summaryRes?.data) {
        setStudentSummary(summaryRes.data);
        return summaryRes.data;
      }
    } catch (err) {
      console.error('Failed to load student summary:', err);
    }
    return null;
  };

  const fetchStudentsPage = async (page = currentPage) => {
    if (!hasActiveFilter) {
      setStudents([]);
      setTotalFilteredCount(0);
      return;
    }
    try {
      setPageLoading(true);
      const studentsRes = await adminApi.getSchoolStudents(id, buildStudentQueryParams(page));
      const list = Array.isArray(studentsRes.data)
        ? studentsRes.data
        : (studentsRes.data?.results || []);
      const count = Array.isArray(studentsRes.data)
        ? list.length
        : (studentsRes.data?.count ?? list.length);
      setStudents(list);
      setTotalFilteredCount(count);
    } catch (err) {
      console.error('Failed to load paginated students:', err);
    } finally {
      setPageLoading(false);
    }
  };

  const fetchSchoolAndStudents = async () => {
    try {
      if (!school) setLoading(true);
      const [schoolRes, summaryRes, classesRes, sectionsRes, sessionsRes] = await Promise.all([
        adminApi.getSchool(id),
        adminApi.getStudentSummary(id).catch(() => ({ data: null })),
        adminApi.getSchoolClasses(id).catch(() => ({ data: [] })),
        adminApi.getSchoolSections(id).catch(() => ({ data: [] })),
        adminApi.getSchoolSessions(id).catch(() => ({ data: [] })),
      ]);

      setSchool(schoolRes.data);
      if (summaryRes?.data) {
        setStudentSummary(summaryRes.data);
      }

      const classesData = Array.isArray(classesRes.data)
        ? classesRes.data
        : (classesRes.data.results || []);
      setClasses(classesData);

      const sectionsData = Array.isArray(sectionsRes.data)
        ? sectionsRes.data
        : (sectionsRes.data.results || []);
      setSections(sectionsData);

      const sessionsData = Array.isArray(sessionsRes.data)
        ? sessionsRes.data
        : (sessionsRes.data.results || []);
      setSessions(sessionsData);

      if (hasActiveFilter) {
        await fetchStudentsPage(currentPage);
      }
    } catch (err) {
      console.error('Failed to load school students:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSchoolAndStudents();
  }, [id]);

  useEffect(() => {
    if (!hasActiveFilter) {
      setStudents([]);
      setTotalFilteredCount(0);
      return;
    }
    fetchStudentsPage(currentPage);
  }, [id, currentPage, debouncedSearch, selectedClassId, selectedSectionId, selectedStatus]);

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
      id_card_status: student.id_card_status || 'pending',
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
    if (!editStudent) return;
    setEditFormError('');

    if (!editFormData.first_name.trim()) {
      setEditFormError('Student first name is required.');
      return;
    }
    if (!editFormData.current_class) {
      setEditFormError('Please select a class.');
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

      const targetClassId = editFormData.current_class;
      const updateRes = await adminApi.updateStudent(editStudent.id, data);
      setIsEditModalOpen(false);
      setEditStudent(null);
      setEditPhotoFile(null);
      setEditPhotoRemoved(false);
      if (updateRes?.data?.id) {
        setStudents((prev) =>
          prev.map((s) => (s.id === updateRes.data.id ? { ...s, ...updateRes.data } : s))
        );
      }
      const nextSummary = await fetchStudentSummary();
      if (
        selectedClassId === UNASSIGNED_CLASS_ID &&
        (!nextSummary?.unassigned || nextSummary.unassigned.total === 0)
      ) {
        setSelectedClassId(String(updateRes?.data?.current_class || targetClassId || ''));
        setSelectedSectionId('');
      } else {
        await fetchStudentsPage(currentPage);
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
        'Error updating student details. Please verify your inputs.';
      setEditFormError(String(errMsg));
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleDeleteStudent = async (student) => {
    if (!student?.id) return;
    if (!window.confirm(`Delete student "${student.full_name}"?`)) return;
    setEditSubmitting(true);
    setEditFormError('');
    try {
      await adminApi.deleteStudent(student.id);
      setSelectedStudentIds((prev) => prev.filter((sid) => sid !== student.id));
      setSelectedStudentsMap((prev) => {
        const next = { ...prev };
        delete next[student.id];
        return next;
      });
      const nextSummary = await fetchStudentSummary();
      if (
        selectedClassId === UNASSIGNED_CLASS_ID &&
        (!nextSummary?.unassigned || nextSummary.unassigned.total === 0)
      ) {
        setSelectedClassId('');
        setSelectedSectionId('');
      } else {
        await fetchStudentsPage(currentPage);
      }
      setIsEditModalOpen(false);
      setEditStudent(null);
    } catch (err) {
      setEditFormError(err.response?.data?.detail || 'Failed to delete student.');
    } finally {
      setEditSubmitting(false);
    }
  };

  // Class-wise statistics from backend summary
  const classStats = useMemo(() => {
    const list = [...(studentSummary.classes || [])];
    if (studentSummary.unassigned && studentSummary.unassigned.total > 0) {
      list.push(studentSummary.unassigned);
    }
    return list;
  }, [studentSummary]);

  // Overall totals from backend summary
  const totalStudents = studentSummary.total || 0;
  const totalApproved = studentSummary.approved || 0;
  const totalPending = studentSummary.pending || 0;
  const totalPrinted = studentSummary.printed || 0;

  const filteredStudents = students;
  const totalPages = Math.max(1, Math.ceil(totalFilteredCount / PAGE_SIZE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedStudents = students;

  useEffect(() => {
    setCurrentPage(1);
    setSelectedStudentIds([]);
    setSelectedStudentsMap({});
  }, [debouncedSearch, selectedClassId, selectedSectionId, selectedStatus]);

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

  // Toggle Single Student Checkbox
  const toggleSelectStudent = (studentId) => {
    const studentObj = students.find((s) => s.id === studentId);
    setSelectedStudentIds((prev) =>
      prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId]
    );
    if (studentObj) {
      setSelectedStudentsMap((prev) => ({ ...prev, [studentId]: studentObj }));
    }
  };

  // Toggle Select All on Current Page
  const toggleSelectAll = () => {
    const pageIds = paginatedStudents.map((s) => s.id);
    if (isCurrentPageAllSelected) {
      setSelectedStudentIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedStudentIds((prev) => Array.from(new Set([...prev, ...pageIds])));
      setSelectedStudentsMap((prev) => {
        const next = { ...prev };
        paginatedStudents.forEach((s) => {
          next[s.id] = s;
        });
        return next;
      });
    }
  };

  const handleSelectAllFiltered = async () => {
    try {
      setSelectingAllFiltered(true);
      const res = await adminApi.getSchoolStudents(id, {
        ...buildStudentQueryParams(null),
        no_page: 'true',
      });
      const allList = Array.isArray(res.data) ? res.data : (res.data?.results || []);
      const selectable = allList.filter(isSelectableForBulk);
      setSelectedStudentIds(selectable.map((s) => s.id));
      const map = {};
      selectable.forEach((s) => {
        map[s.id] = s;
      });
      setSelectedStudentsMap(map);
    } catch (err) {
      console.error('Failed to select all filtered students:', err);
    } finally {
      setSelectingAllFiltered(false);
    }
  };

  const applyLocalStatusChange = (targetIds, newStatus) => {
    const idSet = new Set(targetIds);
    setStudents((prev) =>
      prev.map((s) => (idSet.has(s.id) ? { ...s, id_card_status: newStatus } : s))
    );
    setSelectedStudentIds((prev) => prev.filter((sid) => !idSet.has(sid)));
    setSelectedStudentsMap((prev) => {
      const next = { ...prev };
      targetIds.forEach((sid) => {
        delete next[sid];
      });
      return next;
    });
  };

  // Quick Card Status Update (Single or Bulk)
  const handleUpdateStatus = async (studentId, newStatus) => {
    setStatusUpdating(studentId);
    try {
      await adminApi.updateStudentCardStatus(studentId, newStatus);
      applyLocalStatusChange([studentId], newStatus);
      await fetchStudentSummary();
      await fetchStudentsPage(currentPage);
    } catch (err) {
      console.error('Failed to update student card status:', err);
      setStatusUpdating(null);
      return;
    } finally {
      setStatusUpdating(null);
    }
  };

  // Bulk Approve / Mark Printed / Deliver (Single API Call)
  const handleBulkStatus = async (newStatus, overrideIds = null) => {
    const targetIds = overrideIds || selectedStudentIds;
    if (targetIds.length === 0) return;
    try {
      await adminApi.bulkStatusUpdate({
        student_ids: targetIds,
        status: newStatus,
      });
      applyLocalStatusChange(targetIds, newStatus);
      await fetchStudentSummary();
      await fetchStudentsPage(currentPage);
    } catch (err) {
      console.error('Failed to bulk update status:', err);
      fetchSchoolAndStudents();
    }
  };

  // Mark student(s) printed from IDCardPreviewModal Print flow
  const handleConfirmPrinted = async (itemsToPrint) => {
    const idsToMark = (itemsToPrint || [])
      .filter((s) => (s.id_card_status || 'pending').toLowerCase() === 'approved')
      .map((s) => s.id);
    if (idsToMark.length > 0) {
      try {
        if (idsToMark.length === 1) {
          await adminApi.updateStudentCardStatus(idsToMark[0], 'printed');
        } else {
          await adminApi.bulkStatusUpdate({
            student_ids: idsToMark,
            status: 'printed',
          });
        }
        applyLocalStatusChange(idsToMark, 'printed');
        await fetchStudentSummary();
        await fetchStudentsPage(currentPage);
      } catch (err) {
        console.error('Failed to mark printed status:', err);
        fetchSchoolAndStudents();
        return;
      }
    }
    setPrintQueue(null);
  };

  if (loading && !school) {
    return (
      <div className="school-students-page">
        <div className="sticky-page-navbar">
          <div className="sticky-nav-back-row">
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => navigate(`/admin/schools/${id}`)}
              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <ArrowLeft size={15} /> Back to School Profile
            </button>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => navigate('/admin/schools')}
              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <Building2 size={15} /> Schools Directory
            </button>
            <NavbarProfileBadge />
          </div>
          <div className="page-header" style={{ alignItems: 'flex-start' }}>
            <div>
              <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <GraduationCap size={28} color="#4f46e5" />
                <span>Student Details</span>
              </h1>
              <p className="page-subtitle">Preparing student roster...</p>
            </div>
          </div>
        </div>
        <div className="glass-card" style={{ padding: '1.5rem', opacity: 0.72 }}>
          <div style={{ width: '40%', height: '18px', borderRadius: '6px', background: 'var(--bg-card-subtle)', marginBottom: '0.85rem' }} />
          <div style={{ width: '100%', height: '48px', borderRadius: '8px', background: 'var(--bg-card-subtle)', marginBottom: '0.65rem' }} />
          <div style={{ width: '100%', height: '48px', borderRadius: '8px', background: 'var(--bg-card-subtle)' }} />
        </div>
      </div>
    );
  }

  return (
    <div className="school-students-page">
      {/* Sticky Top Navbar: Back Navigation + Student Details Header & Actions */}
      <div className="sticky-page-navbar">
        <div className="sticky-nav-back-row">
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => navigate(`/admin/schools/${id}`)}
            style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}
          >
            <ArrowLeft size={15} /> Back to School Profile
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => navigate('/admin/schools')}
            style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}
          >
            <Building2 size={15} /> Schools Directory
          </button>
          <NavbarProfileBadge />
        </div>

        {/* Page Header */}
        <div className="page-header" style={{ alignItems: 'center' }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <GraduationCap size={28} color="#4f46e5" />
            <span>Student Details</span>
          </h1>
          <p className="page-subtitle">
            School: <strong style={{ color: 'var(--text-primary)' }}>{school?.name}</strong> • Principal: <span style={{ color: '#06b6d4' }}>{school?.principal_name || 'Dr. Principal'}</span>
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          {/* Bulk Import Excel */}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setIsImportModalOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontWeight: 600,
              background: 'linear-gradient(135deg, rgba(79, 70, 229, 0.08) 0%, rgba(6, 182, 212, 0.08) 100%)',
              borderColor: 'rgba(79, 70, 229, 0.3)',
              color: '#4f46e5',
            }}
          >
            <FileSpreadsheet size={15} /> Import (Excel)
          </button>

          {/* Bulk Import Photos */}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setIsPhotoImportModalOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontWeight: 600,
              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.08) 0%, rgba(6, 182, 212, 0.08) 100%)',
              borderColor: 'rgba(16, 185, 129, 0.35)',
              color: '#10b981',
            }}
          >
            <Images size={15} /> Import Photos
          </button>

          {/* Card View / Table View Toggle (Matching Image 1) */}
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
      </div>

      {/* =========================================================================
          CLASS-WISE STATUS SUMMARY CARDS (Hidden by default, toggle on click)
          ========================================================================= */}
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
            title={showClassWiseDetails ? 'Click to hide class-wise cards' : 'Click to show class-wise details'}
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

          {/* Quick Metrics Badge Pill */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', fontSize: '0.78rem', flexWrap: 'wrap' }}>
            {selectedClassId && (
              <button
                type="button"
                onClick={() => {
                  setSelectedClassId('');
                  setSelectedSectionId('');
                }}
                className="btn btn-secondary btn-sm"
                style={{
                  fontSize: '0.72rem',
                  padding: '0.2rem 0.55rem',
                  height: 'auto',
                  minHeight: '26px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                  color: 'var(--primary)',
                  borderColor: 'rgba(var(--primary-rgb, 79, 70, 229), 0.3)',
                  fontWeight: 600,
                }}
                title="Clear selected class"
              >
                ✕ Clear Selection
              </button>
            )}
            <span style={{ color: 'var(--text-secondary)' }}>
              Total: <strong>{totalStudents}</strong>
            </span>
            <button
              type="button"
              onClick={() => setSelectedStatus((prev) => (prev === 'approved' ? '' : 'approved'))}
              className="badge badge-printed"
              title="Click to filter Approved students (ready for print)"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem',
                cursor: 'pointer',
                boxShadow: selectedStatus === 'approved' ? '0 0 0 2px #00BFA6' : 'none',
                fontWeight: selectedStatus === 'approved' ? 800 : 600,
              }}
            >
              <CheckCircle2 size={12} /> {totalApproved} Approved
            </button>
            <button
              type="button"
              onClick={() => setSelectedStatus((prev) => (prev === 'all_printed' ? '' : 'all_printed'))}
              className="badge"
              title="Click to filter Printed students"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem',
                cursor: 'pointer',
                background: selectedStatus === 'all_printed' ? 'rgba(108, 92, 231, 0.24)' : 'rgba(108, 92, 231, 0.14)',
                color: '#6C5CE7',
                border: '1px solid rgba(108, 92, 231, 0.35)',
                boxShadow: selectedStatus === 'all_printed' ? '0 0 0 2px #6C5CE7' : 'none',
                fontWeight: selectedStatus === 'all_printed' ? 800 : 600,
              }}
            >
              <Printer size={12} /> {totalPrinted} Printed
            </button>
            <button
              type="button"
              onClick={() => setSelectedStatus((prev) => (prev === 'pending' ? '' : 'pending'))}
              className="badge badge-pending"
              title="Click to filter Pending students"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem',
                cursor: 'pointer',
                boxShadow: selectedStatus === 'pending' ? '0 0 0 2px #f59e0b' : 'none',
                fontWeight: selectedStatus === 'pending' ? 800 : 600,
              }}
            >
              <Clock size={12} /> {totalPending} Pending
            </button>
          </div>
        </div>

        {/* Class Cards Grid (Shown when Class-Wise Details is clicked) */}
        {showClassWiseDetails && (
          <div className="class-cards-grid">
            {/* All Students Summary Card */}
            <div
              className={`class-status-card ${selectedClassId === ALL_CLASSES_ID ? 'selected-class' : ''}`}
              onClick={() => {
                setSelectedClassId(selectedClassId === ALL_CLASSES_ID ? '' : ALL_CLASSES_ID);
                setSelectedSectionId('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedClassId(selectedClassId === ALL_CLASSES_ID ? '' : ALL_CLASSES_ID);
                  setSelectedSectionId('');
                }
              }}
              role="button"
              tabIndex={0}
              title="View all students across all classes"
            >
              <div className="class-card-top">
                <span className="class-name-title">All Students</span>
                <span className="class-total-badge">{totalStudents} Students</span>
              </div>
              <div className="class-card-status-row">
                <div className="class-stat-mini approved">
                  <span className="stat-num">{totalApproved}</span>
                  <span className="stat-label">Approved</span>
                </div>
                <div className="class-stat-mini printed">
                  <span className="stat-num">{totalPrinted}</span>
                  <span className="stat-label">Printed</span>
                </div>
                <div className="class-stat-mini pending">
                  <span className="stat-num">{totalPending}</span>
                  <span className="stat-label">Pending</span>
                </div>
              </div>
            </div>

            {/* Individual Class Breakdown Cards */}
            {classStats.map((cs) => {
              const isSelected = String(selectedClassId) === String(cs.id);
              return (
                <div
                  key={cs.id}
                  className={`class-status-card ${isSelected ? 'selected-class' : ''}`}
                  onClick={() => {
                    setSelectedClassId(isSelected ? '' : String(cs.id));
                    setSelectedSectionId('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedClassId(isSelected ? '' : String(cs.id));
                      setSelectedSectionId('');
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  title={`Filter students to ${cs.name}`}
                >
                  <div className="class-card-top">
                    <span className="class-name-title">{cs.name}</span>
                    <span className="class-total-badge">{cs.total} Students</span>
                  </div>
                  <div className="class-card-status-row">
                    <div className="class-stat-mini approved">
                      <span className="stat-num">{cs.approved || 0}</span>
                      <span className="stat-label">Approved</span>
                    </div>
                    <div className="class-stat-mini printed">
                      <span className="stat-num">{cs.printed || 0}</span>
                      <span className="stat-label">Printed</span>
                    </div>
                    <div className="class-stat-mini pending">
                      <span className="stat-num">{cs.pending || 0}</span>
                      <span className="stat-label">Pending</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* =========================================================================
          FILTERS, SEARCH & CLASS STUDENTS CONTENT (Shown once a class is selected)
          ========================================================================= */}
      {!hasActiveFilter ? (
        <div
          className="glass-card"
          style={{
            padding: '1.5rem',
            textAlign: 'center',
            color: 'var(--text-secondary)',
            fontSize: '0.88rem',
          }}
        >
          Click any class card above to view its student details.
        </div>
      ) : (
        <>
          <div className="glass-card" style={{ padding: '0.62rem 0.85rem', marginBottom: '0.85rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            <Filter size={16} />
            <span style={{ fontWeight: '600' }}>Filters:</span>
          </div>

          {/* Search Input */}
          <div style={{ position: 'relative', flex: '1 1 200px', minWidth: '180px' }}>
            <Search size={15} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Search students by name, admission no, roll..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: '100%', paddingLeft: '2.2rem', paddingRight: '0.75rem', minHeight: '38px', fontSize: '0.85rem' }}
            />
          </div>

          {/* Class Dropdown */}
          <select
            value={selectedClassId}
            onChange={(e) => {
              setSelectedClassId(e.target.value);
              setSelectedSectionId('');
            }}
            style={{ minHeight: '38px', fontSize: '0.85rem', flex: '0 1 160px' }}
          >
            <option value={ALL_CLASSES_ID}>All Students ({totalStudents})</option>
            {classStats.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.total})
              </option>
            ))}
          </select>

          {/* Section Dropdown */}
          <select
            value={selectedSectionId}
            onChange={(e) => setSelectedSectionId(e.target.value)}
            style={{ minHeight: '38px', fontSize: '0.85rem', flex: '0 1 150px' }}
          >
            <option value="">All Sections</option>
            {sections
              .filter(
                (sec) =>
                  !selectedClassId ||
                  selectedClassId === ALL_CLASSES_ID ||
                  String(sec.class_level) === String(selectedClassId)
              )
              .map((sec) => (
                <option key={sec.id} value={sec.id}>
                  {selectedClassId && selectedClassId !== ALL_CLASSES_ID
                    ? sec.name
                    : `${sec.class_name ? `${sec.class_name} - ` : ''}${sec.name}`}
                </option>
              ))}
          </select>

          {/* Card Status Dropdown */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            style={{ minHeight: '38px', fontSize: '0.85rem', flex: '0 1 170px' }}
          >
            <option value="">All Card Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="printed">Printed</option>
            <option value="delivered">Delivered</option>
            {selectedStatus === 'all_printed' && (
              <option value="all_printed">All Printed ({totalPrinted})</option>
            )}
          </select>
        </div>

        {/* Bulk Action Strip (When rows are checked) */}
        {selectedStudentIds.length > 0 && (
          <div
            style={{
              marginTop: '0.85rem',
              paddingTop: '0.75rem',
              borderTop: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '0.5rem',
            }}
          >
            {(() => {
              const canOfferSelectAll =
                totalFilteredCount > PAGE_SIZE ||
                filteredStudents.filter(isSelectableForBulk).length > selectedStudentIds.length;
              return (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.825rem', color: 'var(--text-primary)', fontWeight: '600' }}>
                    {selectedStudentIds.length} students selected
                  </span>
                  {canOfferSelectAll && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={handleSelectAllFiltered}
                      disabled={selectingAllFiltered}
                      style={{ fontSize: '0.72rem', padding: '0.2rem 0.55rem' }}
                    >
                      {selectingAllFiltered ? 'Selecting...' : `Select all ${totalFilteredCount} filtered`}
                    </button>
                  )}
                </div>
              );
            })()}
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {(() => {
                const selectedStudentsList = selectedStudentIds
                  .map((sid) => selectedStudentsMap[sid] || students.find((s) => s.id === sid))
                  .filter(Boolean);
                const approvedSelected = selectedStudentsList.filter(
                  (s) => (s.id_card_status || 'pending').toLowerCase() === 'approved'
                );
                const printedSelected = selectedStudentsList.filter(
                  (s) => (s.id_card_status || 'pending').toLowerCase() === 'printed'
                );
                return (
                  <>
                    {approvedSelected.length > 0 && (
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => setPrintQueue(approvedSelected)}
                        style={{ fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                      >
                        <Printer size={13} /> Printed ({approvedSelected.length})
                      </button>
                    )}
                    {printedSelected.length > 0 && (
                      <button
                        className="btn btn-sm"
                        onClick={() => handleBulkStatus('delivered', printedSelected.map((s) => s.id))}
                        style={{
                          fontSize: '0.78rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          background: '#10b981',
                          color: '#fff',
                          border: 'none',
                          fontWeight: '600'
                        }}
                      >
                        <Truck size={13} /> Deliver ({printedSelected.length})
                      </button>
                    )}
                  </>
                );
              })()}
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setSelectedStudentIds([])}
                style={{ fontSize: '0.78rem' }}
              >
                Deselect All
              </button>
            </div>
          </div>
        )}
      </div>

      {/* =========================================================================
          STUDENTS CONTENT (TABLE VIEW or CARD VIEW, FLAT OR GROUPED BY CLASS)
          ========================================================================= */}
      <div ref={listTopRef} />
      {(() => {
        const renderTable = (rows, { allowPageSelect = true } = {}) => {
          const selectableRows = rows.filter(isSelectableForBulk);
          const allRowsSelected =
            selectableRows.length > 0 && selectableRows.every((s) => selectedStudentIds.includes(s.id));
          const toggleRowsSelection = () => {
            const rowIds = selectableRows.map((s) => s.id);
            if (allRowsSelected) {
              setSelectedStudentIds((prev) => prev.filter((sid) => !rowIds.includes(sid)));
            } else {
              setSelectedStudentIds((prev) => Array.from(new Set([...prev, ...rowIds])));
            }
          };

          return (
            <div className="table-container">
              <div className="table-scroll-wrapper">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th style={{ width: '42px', textAlign: 'center' }}>
                        {selectableRows.length > 0 && (
                          <input
                            type="checkbox"
                            checked={allowPageSelect ? allRowsSelected : false}
                            onChange={toggleRowsSelection}
                            style={{ cursor: 'pointer', transform: 'scale(1.15)' }}
                            title="Select All Approved / Printed Students"
                            aria-label="Select All Approved / Printed Students"
                          />
                        )}
                      </th>
                      <th>STUDENT INFO</th>
                      <th>CLASS &amp; SEC</th>
                      <th>BLOOD GROUP</th>
                      <th>CARD STATUS</th>
                      <th style={{ textAlign: 'center' }}>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((student) => {
                      const canSelect = isSelectableForBulk(student);
                      const isChecked = canSelect && selectedStudentIds.includes(student.id);
                      const isApproved =
                        student.id_card_status === 'printed' ||
                        student.id_card_status === 'delivered' ||
                        student.id_card_status === 'approved';

                      return (
                        <tr key={student.id} style={{ background: isChecked ? 'rgba(79, 70, 229, 0.05)' : undefined }}>
                          <td style={{ textAlign: 'center' }}>
                            {canSelect && (
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleSelectStudent(student.id)}
                                style={{ cursor: 'pointer', transform: 'scale(1.15)' }}
                                aria-label={`Select ${student.full_name}`}
                              />
                            )}
                          </td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                              {student.photo ? (
                                <img
                                  src={student.photo}
                                  alt=""
                                  style={{
                                    width: '32px',
                                    height: '32px',
                                    borderRadius: '50%',
                                    objectFit: 'cover',
                                    border: '1.5px solid var(--border-color)',
                                    flexShrink: 0,
                                  }}
                                />
                              ) : (
                                <div
                                  style={{
                                    width: '32px',
                                    height: '32px',
                                    borderRadius: '50%',
                                    background: 'rgba(79, 70, 229, 0.18)',
                                    color: '#818cf8',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontWeight: '700',
                                    fontSize: '0.84rem',
                                    flexShrink: 0,
                                  }}
                                >
                                  {student.first_name?.[0]?.toUpperCase() || 'S'}
                                </div>
                              )}
                              <div>
                                <div style={{ fontWeight: '700', color: 'var(--text-primary)', fontSize: '0.92rem', lineHeight: 1.25 }}>
                                  {student.full_name}
                                </div>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                                  Adm: <strong style={{ color: '#06b6d4', fontFamily: 'monospace' }}>{student.admission_number}</strong> • Roll - {student.roll_number || 'N/A'}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <strong style={{ color: 'var(--text-primary)', fontSize: '0.88rem' }}>
                              {student.section_name ? `${student.class_name || 'N/A'} - ${student.section_name}` : student.class_name || 'N/A'}
                            </strong>
                          </td>
                          <td>
                            <strong style={{ color: '#e11d48', fontSize: '0.85rem' }}>
                              {student.blood_group || 'N/A'}
                            </strong>
                          </td>
                          <td>
                            <span className={`badge badge-${student.id_card_status || 'pending'}`} style={{ textTransform: 'capitalize' }}>
                              <span
                                className={`pulse-dot ${isApproved ? 'active' : ''}`}
                                style={{ width: '5px', height: '5px' }}
                              />
                              <span>{student.id_card_status || 'Pending'}</span>
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => handleOpenEdit(student)}
                                title="Edit Student Details"
                                aria-label={`Edit ${student.full_name}`}
                                style={{
                                  padding: '0.35rem 0.5rem',
                                  color: 'var(--primary)',
                                  borderColor: 'rgba(var(--primary-rgb, 79, 70, 229), 0.35)',
                                  background: 'rgba(var(--primary-rgb, 79, 70, 229), 0.08)',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                <Edit2 size={14} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => setPreviewStudent(student)}
                                style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.35rem 0.65rem' }}
                                title="Preview and Print ID Card Pass"
                              >
                                <Eye size={14} />
                                <span>ID Card</span>
                              </button>
                              {['delivered', 'completed'].includes(student.id_card_status) ? (
                                <span
                                  className="badge badge-delivered"
                                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.35rem 0.65rem', fontSize: '0.75rem', fontWeight: '600' }}
                                >
                                  <CheckCircle2 size={13} />
                                  <span>{student.id_card_status === 'completed' ? 'Completed' : 'Delivered'}</span>
                                </span>
                              ) : student.id_card_status === 'printed' ? (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => handleUpdateStatus(student.id, 'delivered')}
                                  disabled={statusUpdating === student.id}
                                  style={{
                                    padding: '0.35rem 0.65rem',
                                    fontSize: '0.75rem',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.35rem',
                                    background: '#10b981',
                                    borderColor: '#10b981',
                                    color: '#fff',
                                    fontWeight: '600'
                                  }}
                                  title="Mark ID Card as Delivered"
                                >
                                  {statusUpdating === student.id ? (
                                    'Updating...'
                                  ) : (
                                    <>
                                      <Truck size={13} />
                                      <span>Deliver</span>
                                    </>
                                  )}
                                </button>
                              ) : student.id_card_status === 'approved' ? (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => setPrintQueue([student])}
                                  disabled={statusUpdating === student.id}
                                  style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                                  title="Open Print Sheet & Mark as Printed"
                                >
                                  {statusUpdating === student.id ? (
                                    'Updating...'
                                  ) : (
                                    <>
                                      <Printer size={13} />
                                      <span>Printed</span>
                                    </>
                                  )}
                                </button>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          );
        };

        const renderCards = (rows) => (
          <div className="items-grid student-cards-grid">
            {rows.map((student) => {
              const isApproved =
                student.id_card_status === 'printed' ||
                student.id_card_status === 'delivered' ||
                student.id_card_status === 'approved';
              const displayName =
                student.full_name || `${student.first_name || ''} ${student.last_name || ''}`.trim();

              return (
                <div key={student.id} className="entity-card student-entity-card">
                  <div>
                    <div className="student-card-header">
                      <div className="student-card-identity">
                        {isSelectableForBulk(student) && (
                          <input
                            type="checkbox"
                            checked={selectedStudentIds.includes(student.id)}
                            onChange={() => toggleSelectStudent(student.id)}
                            style={{ cursor: 'pointer', flexShrink: 0 }}
                          />
                        )}
                        {student.photo ? (
                          <img src={student.photo} alt="" className="student-card-avatar" />
                        ) : (
                          <div className="student-card-avatar-fallback">
                            {student.first_name?.[0]?.toUpperCase() || 'S'}
                          </div>
                        )}
                        <div className="student-card-name" title={displayName}>
                          {displayName}
                        </div>
                      </div>
                      <span className={`badge badge-${student.id_card_status || 'pending'} student-card-status`}>
                        <span className={`pulse-dot ${isApproved ? 'active' : ''}`} style={{ width: '5px', height: '5px' }} />
                        <span>{student.id_card_status || 'Pending'}</span>
                      </span>
                    </div>

                    <div className="student-card-adm-row">
                      <span className="student-card-adm-label">Adm:</span>
                      <span className="student-card-adm-chip" title={student.admission_number || 'N/A'}>
                        {student.admission_number || 'N/A'}
                      </span>
                    </div>

                    <div className="student-card-meta-box">
                      <div className="student-card-meta-row">
                        <span style={{ color: 'var(--text-muted)' }}>Class &amp; Sec:</span>
                        <strong style={{ color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {student.section_name ? `${student.class_name || 'N/A'} - ${student.section_name}` : student.class_name || 'N/A'}
                        </strong>
                      </div>
                      <div className="student-card-meta-row">
                        <span style={{ color: 'var(--text-muted)' }}>Roll • Blood:</span>
                        <span style={{ whiteSpace: 'nowrap' }}>
                          <span style={{ color: 'var(--text-primary)' }}>Roll - {student.roll_number || 'N/A'}</span>
                          <span style={{ color: 'var(--text-muted)', margin: '0 3px' }}>•</span>
                          <strong style={{ color: '#fb7185' }}>{student.blood_group || 'N/A'}</strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="student-card-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleOpenEdit(student)}
                      title="Edit Student Details"
                      aria-label={`Edit ${student.full_name}`}
                      style={{
                        color: 'var(--primary)',
                        borderColor: 'rgba(var(--primary-rgb, 79, 70, 229), 0.35)',
                        background: 'rgba(var(--primary-rgb, 79, 70, 229), 0.08)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Edit2 size={13} />
                    </button>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => setPreviewStudent(student)}
                      style={{ flex: 1, minWidth: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.28rem' }}
                    >
                      <Eye size={13} /> ID Card
                    </button>
                    {['delivered', 'completed'].includes(student.id_card_status) ? (
                      <div
                        style={{
                          flex: 1,
                          minWidth: 0,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.25rem',
                          fontSize: '0.7rem',
                          color: '#10b981',
                          fontWeight: '600',
                          background: 'rgba(16, 185, 129, 0.1)',
                          border: '1px solid rgba(16, 185, 129, 0.25)',
                          borderRadius: '6px',
                          padding: '0.22rem 0.4rem',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        <CheckCircle2 size={12} /> {student.id_card_status === 'completed' ? 'Completed' : 'Delivered'}
                      </div>
                    ) : student.id_card_status === 'printed' ? (
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => handleUpdateStatus(student.id, 'delivered')}
                        disabled={statusUpdating === student.id}
                        style={{
                          flex: 1,
                          minWidth: 0,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.25rem',
                          background: '#10b981',
                          borderColor: '#10b981',
                          color: '#fff',
                          fontWeight: '600',
                        }}
                      >
                        <Truck size={12} /> Deliver
                      </button>
                    ) : student.id_card_status === 'approved' ? (
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => setPrintQueue([student])}
                        disabled={statusUpdating === student.id}
                        style={{ flex: 1, minWidth: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem' }}
                      >
                        <Printer size={12} /> Printed
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        );

        if (pageLoading && paginatedStudents.length === 0) {
          return (
            <div className="glass-card" style={{ padding: '2.5rem 1.5rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
              Loading students...
            </div>
          );
        }

        if (paginatedStudents.length === 0) {
          return (
            <div className="glass-card" style={{ padding: '3rem 1.5rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
              <GraduationCap size={40} style={{ margin: '0 auto 0.75rem', color: 'var(--text-muted)' }} />
              <h4 style={{ color: 'var(--text-primary)', marginBottom: '0.35rem' }}>No Students Found</h4>
              <p style={{ fontSize: '0.85rem', maxWidth: '400px', margin: '0 auto' }}>
                No student records match the selected class, section, or card status criteria for this institution.
              </p>
            </div>
          );
        }

        return (
          <>
            {viewMode === 'table' ? renderTable(paginatedStudents) : renderCards(paginatedStudents)}
            <Pagination
              currentPage={safeCurrentPage}
              totalItems={totalFilteredCount}
              pageSize={PAGE_SIZE}
              onPageChange={handlePageChange}
              itemLabel="students"
            />
          </>
        );
      })()}
        </>
      )}

      {/* Flagship ID Card Pass & Batch Print Modal */}
      <IDCardPreviewModal
        isOpen={Boolean(previewStudent || (printQueue && printQueue.length > 0))}
        onClose={() => {
          setPreviewStudent(null);
          setPrintQueue(null);
        }}
        student={previewStudent}
        students={printQueue}
        school={school}
        onMarkPrinted={printQueue ? handleConfirmPrinted : null}
      />

      {/* Bulk Excel Student Import Modal */}
      <BulkStudentImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        school={school}
        onImportComplete={fetchSchoolAndStudents}
      />

      {/* Bulk Student Photo Import Modal (Match Photo No.) */}
      <BulkPhotoImportModal
        isOpen={isPhotoImportModalOpen}
        onClose={() => setIsPhotoImportModalOpen(false)}
        school={school}
        onImportComplete={fetchSchoolAndStudents}
      />

      {/* Edit Student Details Modal */}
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
                <label className="form-label">D.O.B</label>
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

          {/* Card 2: Academic Details & Card Status */}
          <div className="form-card-section">
            <div className="form-card-header">
              <div className="form-card-header-left">
                <GraduationCap size={17} color="#06b6d4" />
                <div>
                  <div className="form-card-title">Academic Details &amp; Card Status</div>
                  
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
                  <div className="form-card-title">Guardian &amp; Contact Information</div>
                  </div>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">F Name</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Guardian name"
                  value={editFormData.father_name}
                  onChange={(e) => setEditFormData({ ...editFormData, father_name: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Mob No.</label>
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

          {/* Card 4: Photo & Photo No. */}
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
                  <Layers size={17} color="#818cf8" />
                  <div>
                    <div className="form-card-title">Custom / Imported Fields</div>
                    <div className="form-card-desc">Extra spreadsheet attributes mapped to custom ID card tokens</div>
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

          <div className="modal-footer" style={{ background: 'transparent', justifyContent: 'space-between' }}>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => handleDeleteStudent(editStudent)}
              disabled={editSubmitting}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
            >
              <Trash2 size={14} /> Delete
            </button>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setIsEditModalOpen(false)} disabled={editSubmitting}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={editSubmitting}>
                {editSubmitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default SchoolStudents;

