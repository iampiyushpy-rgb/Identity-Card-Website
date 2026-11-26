import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { adminApi } from '../../api/adminApi';
import { IDCardPreviewModal } from '../../components/IDCardPreviewModal';
import { BulkStudentImportModal } from '../../components/BulkStudentImportModal';
import { BulkPhotoImportModal } from '../../components/BulkPhotoImportModal';
import { Modal } from '../../components/Modal';
import { PhotoCaptureInput } from '../../components/PhotoCaptureInput';
import { Pagination } from '../../components/Pagination';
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
} from 'lucide-react';

export const SchoolStudents = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [school, setSchool] = useState(null);
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters & Views
  const [search, setSearch] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedSectionId, setSelectedSectionId] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [viewMode, setViewMode] = useState('table'); // 'table' or 'card'
  const [groupByClass, setGroupByClass] = useState(false);
  const [showClassWiseDetails, setShowClassWiseDetails] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 20;
  const listTopRef = useRef(null);

  // Selection & Actions
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isPhotoImportModalOpen, setIsPhotoImportModalOpen] = useState(false);
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [previewStudent, setPreviewStudent] = useState(null);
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
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editFormError, setEditFormError] = useState('');

  useEffect(() => {
    fetchSchoolAndStudents();
  }, [id]);

  const fetchSchoolAndStudents = async () => {
    try {
      setLoading(true);
      const [schoolRes, studentsRes, classesRes, sectionsRes, sessionsRes] = await Promise.all([
        adminApi.getSchool(id),
        adminApi.getSchoolStudents(id),
        adminApi.getSchoolClasses(id).catch(() => ({ data: [] })),
        adminApi.getSchoolSections(id).catch(() => ({ data: [] })),
        adminApi.getSchoolSessions(id).catch(() => ({ data: [] })),
      ]);

      setSchool(schoolRes.data);
      const studentsData = Array.isArray(studentsRes.data)
        ? studentsRes.data
        : (studentsRes.data.results || []);
      setStudents(studentsData);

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
    } catch (err) {
      console.error('Failed to load school students:', err);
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
      id_card_status: student.id_card_status || 'pending',
    });
    setEditPhotoFile(null);
    setEditPhotoPreview(student.photo || null);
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
      }

      await adminApi.updateStudent(editStudent.id, data);
      setIsEditModalOpen(false);
      setEditStudent(null);
      setEditPhotoFile(null);
      fetchSchoolAndStudents();
    } catch (err) {
      setEditFormError(
        err.response?.data?.first_name?.[0] ||
        err.response?.data?.current_class?.[0] ||
        err.response?.data?.admission_number?.[0] ||
        err.response?.data?.current_section?.[0] ||
        err.response?.data?.detail ||
        'Error updating student details. Please verify your inputs.'
      );
    } finally {
      setEditSubmitting(false);
    }
  };

  // Class-wise statistics computation
  const classStats = useMemo(() => {
    const statsMap = {};

    // Initialize with all existing classes in school
    classes.forEach((c) => {
      statsMap[c.id] = {
        id: c.id,
        name: c.name,
        total: 0,
        pending: 0,
        approved: 0, // printed or delivered
        order: c.order ?? 99,
      };
    });

    // Populate counts from students
    students.forEach((s) => {
      const cId = s.current_class || s.current_class_id || (s.class_name ? `class_${s.class_name}` : 'unknown');
      const cName = s.class_name || (statsMap[cId] ? statsMap[cId].name : 'Unassigned Class');

      if (!statsMap[cId]) {
        statsMap[cId] = {
          id: cId,
          name: cName,
          total: 0,
          pending: 0,
          approved: 0,
          order: 99,
        };
      }

      statsMap[cId].total += 1;
      const status = (s.id_card_status || '').toLowerCase();
      if (status === 'printed' || status === 'delivered' || status === 'approved') {
        statsMap[cId].approved += 1;
      } else {
        statsMap[cId].pending += 1;
      }
    });

    return Object.values(statsMap).sort((a, b) => {
      if ((a.order ?? 99) !== (b.order ?? 99)) {
        return (a.order ?? 99) - (b.order ?? 99);
      }
      return b.total - a.total;
    });
  }, [classes, students]);

  // Overall totals
  const totalStudents = students.length;
  const totalApproved = students.filter(
    (s) => s.id_card_status === 'printed' || s.id_card_status === 'delivered' || s.id_card_status === 'approved'
  ).length;
  const totalPending = totalStudents - totalApproved;

  // Filtered Students List
  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      // Search filter
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesName = (s.full_name || `${s.first_name || ''} ${s.last_name || ''}`).toLowerCase().includes(q);
        const matchesAdm = (s.admission_number || '').toLowerCase().includes(q);
        const matchesRoll = (s.roll_number || '').toLowerCase().includes(q);
        if (!matchesName && !matchesAdm && !matchesRoll) return false;
      }

      // Class filter
      if (selectedClassId) {
        const studentClassId = String(s.current_class || s.current_class_id || '');
        const studentClassName = (s.class_name || '').trim().toLowerCase();
        const targetClass = classes.find((c) => String(c.id) === String(selectedClassId));
        const targetClassName = targetClass ? targetClass.name.trim().toLowerCase() : '';

        if (
          studentClassId !== String(selectedClassId) &&
          (!targetClassName || studentClassName !== targetClassName)
        ) {
          return false;
        }
      }

      // Card status filter
      if (selectedStatus) {
        const status = (s.id_card_status || 'pending').toLowerCase();
        if (selectedStatus === 'pending') {
          if (status !== 'pending') return false;
        } else if (status !== selectedStatus.toLowerCase()) {
          return false;
        }
      }

      return true;
    });
  }, [students, search, selectedClassId, selectedStatus, classes]);

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / PAGE_SIZE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedStudents = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * PAGE_SIZE;
    return filteredStudents.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredStudents, safeCurrentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedClassId, selectedSectionId, selectedStatus]);

  const handlePageChange = (nextPage) => {
    setCurrentPage(nextPage);
    listTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Grouped by Class
  const groupedStudents = useMemo(() => {
    const groups = {};
    filteredStudents.forEach((student) => {
      const cName = student.class_name || 'Unassigned Class';
      if (!groups[cName]) {
        groups[cName] = [];
      }
      groups[cName].push(student);
    });
    return groups;
  }, [filteredStudents]);

  const isCurrentPageAllSelected =
    paginatedStudents.length > 0 &&
    paginatedStudents.every((s) => selectedStudentIds.includes(s.id));

  // Toggle Single Student Checkbox
  const toggleSelectStudent = (studentId) => {
    setSelectedStudentIds((prev) =>
      prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId]
    );
  };

  // Toggle Select All on Current Page
  const toggleSelectAll = () => {
    const pageIds = paginatedStudents.map((s) => s.id);
    if (isCurrentPageAllSelected) {
      setSelectedStudentIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedStudentIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  // Quick Card Status Update (Single or Bulk)
  const handleUpdateStatus = async (studentId, newStatus) => {
    setStatusUpdating(studentId);
    try {
      await adminApi.updateStudentCardStatus(studentId, newStatus);
      setStudents((prev) =>
        prev.map((s) => (s.id === studentId ? { ...s, id_card_status: newStatus } : s))
      );
    } catch (err) {
      console.error('Failed to update student card status:', err);
      alert('Failed to update status. Please try again.');
    } finally {
      setStatusUpdating(null);
    }
  };

  // Bulk Approve / Mark Printed
  const handleBulkStatus = async (newStatus) => {
    if (selectedStudentIds.length === 0) return;
    try {
      await Promise.all(
        selectedStudentIds.map((sId) => adminApi.updateStudentCardStatus(sId, newStatus))
      );
      setStudents((prev) =>
        prev.map((s) =>
          selectedStudentIds.includes(s.id) ? { ...s, id_card_status: newStatus } : s
        )
      );
      setSelectedStudentIds([]);
    } catch (err) {
      console.error('Failed to bulk update status:', err);
      alert('Some updates failed. Refreshing data...');
      fetchSchoolAndStudents();
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '3rem 1.5rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
        <RefreshCw size={24} className="spin-icon" style={{ margin: '0 auto 1rem', display: 'block', color: 'var(--primary)' }} />
        Loading school student roster and class-wise ID card metrics...
      </div>
    );
  }

  return (
    <div className="school-students-page">
      {/* Back Navigation Bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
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
      </div>

      {/* Page Header */}
      <div className="page-header" style={{ alignItems: 'flex-start' }}>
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

      {/* =========================================================================
          CLASS-WISE STATUS SUMMARY CARDS (Hidden by default, toggle on click)
          ========================================================================= */}
      <div className="class-wise-summary-section" style={{ marginBottom: '1.5rem' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: showClassWiseDetails ? '0.85rem' : 0,
            flexWrap: 'wrap',
            gap: '0.5rem',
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
                onClick={() => setSelectedClassId('')}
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
                title="Clear class filter and view all students"
              >
                ✕ Show All Classes
              </button>
            )}
            <span style={{ color: 'var(--text-secondary)' }}>
              Total: <strong>{totalStudents}</strong>
            </span>
            <span className="badge badge-printed" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <CheckCircle2 size={12} /> {totalApproved} Approved / Printed
            </span>
            <span className="badge badge-pending" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <Clock size={12} /> {totalPending} Pending
            </span>
          </div>
        </div>

        {/* Class Cards Grid (Shown when Class-Wise Details is clicked) */}
        {showClassWiseDetails && (
          <div className="class-cards-grid">
            {/* Individual Class Breakdown Cards */}
            {classStats.map((cs) => {
              const isSelected = String(selectedClassId) === String(cs.id);
              return (
                <div
                  key={cs.id}
                  className={`class-status-card ${isSelected ? 'selected-class' : ''}`}
                  onClick={() => setSelectedClassId(isSelected ? '' : String(cs.id))}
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

      {/* =========================================================================
          FILTERS & SEARCH BAR (Matching Image 1)
          ========================================================================= */}
      <div className="glass-card" style={{ padding: '0.9rem 1.15rem', marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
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
            onChange={(e) => setSelectedClassId(e.target.value)}
            style={{ minHeight: '38px', fontSize: '0.85rem', flex: '0 1 160px' }}
          >
            <option value="">All Classes</option>
            {classStats.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.total})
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
          </select>

          {/* Group by Class Toggle */}
          <button
            type="button"
            className={`btn btn-secondary btn-sm ${groupByClass ? 'btn-primary' : ''}`}
            onClick={() => setGroupByClass(!groupByClass)}
            style={{ minHeight: '38px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
            title="Group by Class Sections"
          >
            <Layers size={14} />
            <span>{groupByClass ? 'Ungroup' : 'Group by Class'}</span>
          </button>

          {/* Reset Filters if Active */}
          {(search || selectedClassId || selectedStatus) && (
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setSearch('');
                setSelectedClassId('');
                setSelectedStatus('');
              }}
              style={{ minHeight: '38px', fontSize: '0.8rem' }}
            >
              Reset Filters
            </button>
          )}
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
            <div style={{ fontSize: '0.825rem', color: 'var(--text-primary)', fontWeight: '600' }}>
              {selectedStudentIds.length} students selected
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => handleBulkStatus('printed')}
                style={{ fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
              >
                <Printer size={13} /> Printed ({selectedStudentIds.length})
              </button>
              <button
                className="btn btn-sm"
                onClick={() => handleBulkStatus('delivered')}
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
                <Truck size={13} /> Deliver ({selectedStudentIds.length})
              </button>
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
          STUDENTS CONTENT (TABLE VIEW or CARD VIEW)
          ========================================================================= */}
      <div ref={listTopRef} />
      {filteredStudents.length === 0 ? (
        <div className="glass-card" style={{ padding: '3rem 1.5rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
          <GraduationCap size={40} style={{ margin: '0 auto 0.75rem', color: 'var(--text-muted)' }} />
          <h4 style={{ color: 'var(--text-primary)', marginBottom: '0.35rem' }}>No Students Found</h4>
          <p style={{ fontSize: '0.85rem', maxWidth: '400px', margin: '0 auto' }}>
            No student records match the selected class or card status criteria for this institution.
          </p>
        </div>
      ) : viewMode === 'table' ? (
        /* TABLE VIEW (Exact layout as User's Image 1) */
        <div className="table-container">
          <div className="table-scroll-wrapper">
            <table className="custom-table">
              <thead>
                <tr>
                  <th style={{ width: '42px', textAlign: 'center' }}>
                    <input
                      type="checkbox"
                      checked={isCurrentPageAllSelected}
                      onChange={toggleSelectAll}
                      style={{ cursor: 'pointer', transform: 'scale(1.15)' }}
                      title="Select All Students on This Page"
                      aria-label="Select All Students on This Page"
                    />
                  </th>
                  <th>STUDENT INFO</th>
                  <th>CLASS & SEC</th>
                  <th>BLOOD GROUP</th>
                  <th>CARD STATUS</th>
                  <th style={{ textAlign: 'center' }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {paginatedStudents.map((student) => {
                  const isChecked = selectedStudentIds.includes(student.id);
                  const isApproved =
                    student.id_card_status === 'printed' ||
                    student.id_card_status === 'delivered' ||
                    student.id_card_status === 'approved';

                  return (
                    <tr key={student.id} style={{ background: isChecked ? 'rgba(79, 70, 229, 0.05)' : undefined }}>
                      {/* Checkbox */}
                      <td style={{ textAlign: 'center' }}>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectStudent(student.id)}
                          style={{ cursor: 'pointer', transform: 'scale(1.15)' }}
                          aria-label={`Select ${student.full_name}`}
                        />
                      </td>

                      {/* Student Info (Avatar + Name + Adm + Roll) */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          {student.photo ? (
                            <img
                              src={student.photo}
                              alt=""
                              style={{
                                width: '38px',
                                height: '38px',
                                borderRadius: '50%',
                                objectFit: 'cover',
                                border: '1.5px solid var(--border-color)',
                                flexShrink: 0,
                              }}
                            />
                          ) : (
                            <div
                              style={{
                                width: '38px',
                                height: '38px',
                                borderRadius: '50%',
                                background: 'rgba(79, 70, 229, 0.18)',
                                color: '#818cf8',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: '700',
                                fontSize: '0.95rem',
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
                              Adm: <strong style={{ color: '#06b6d4', fontFamily: 'monospace' }}>{student.admission_number}</strong> • Roll: {student.roll_number || 'N/A'}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Class & Section */}
                      <td>
                        <strong style={{ color: 'var(--text-primary)', fontSize: '0.88rem' }}>
                          {student.section_name ? `${student.class_name || 'N/A'} - ${student.section_name}` : student.class_name || 'N/A'}
                        </strong>
                      </td>

                      {/* Blood Group */}
                      <td>
                        <strong style={{ color: '#e11d48', fontSize: '0.85rem' }}>
                          {student.blood_group || 'N/A'}
                        </strong>
                      </td>

                      {/* Card Status */}
                      <td>
                        <span className={`badge badge-${student.id_card_status || 'pending'}`} style={{ textTransform: 'capitalize' }}>
                          <span
                            className={`pulse-dot ${isApproved ? 'active' : ''}`}
                            style={{ width: '5px', height: '5px' }}
                          />
                          <span>{student.id_card_status || 'Pending'}</span>
                        </span>
                      </td>

                      {/* Actions */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                          {/* Edit Student Details Icon Button */}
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

                          {/* ID Card Modal Button */}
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

                          {/* Status Actions */}
                          {student.id_card_status === 'delivered' ? (
                            <span
                              className="badge badge-delivered"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.35rem 0.65rem', fontSize: '0.75rem', fontWeight: '600' }}
                            >
                              <CheckCircle2 size={13} />
                              <span>Delivered</span>
                            </span>
                          ) : (
                            <>
                              {student.id_card_status !== 'printed' && (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => handleUpdateStatus(student.id, 'printed')}
                                  disabled={statusUpdating === student.id}
                                  style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                                  title="Mark ID Card as Printed"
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
                              )}
                              <button
                                type="button"
                                className={`btn btn-sm ${student.id_card_status === 'printed' ? 'btn-primary' : 'btn-secondary'}`}
                                onClick={() => handleUpdateStatus(student.id, 'delivered')}
                                disabled={statusUpdating === student.id}
                                style={{
                                  padding: '0.35rem 0.65rem',
                                  fontSize: '0.75rem',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.35rem',
                                  ...(student.id_card_status === 'printed'
                                    ? { background: '#10b981', borderColor: '#10b981', color: '#fff', fontWeight: '600' }
                                    : { color: '#10b981', borderColor: 'rgba(16, 185, 129, 0.4)' })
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
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* CARD GRID VIEW (Mini Smart Badges) */
        <div className="items-grid">
          {paginatedStudents.map((student) => {
            const isApproved =
              student.id_card_status === 'printed' ||
              student.id_card_status === 'delivered' ||
              student.id_card_status === 'approved';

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
                          {student.first_name?.[0]?.toUpperCase() || 'S'}
                        </div>
                      )}
                      <div>
                        <div style={{ fontWeight: '700', fontSize: '0.98rem', color: 'var(--text-primary)', wordBreak: 'break-word', lineHeight: 1.2 }}>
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
                    <span className={`badge badge-${student.id_card_status || 'pending'}`}>
                      <span className={`pulse-dot ${isApproved ? 'active' : ''}`} style={{ width: '5px', height: '5px' }} />
                      <span>{student.id_card_status || 'Pending'}</span>
                    </span>
                  </div>

                  {/* Attributes Box */}
                  <div style={{ background: 'var(--bg-glass)', borderRadius: 'var(--radius-md)', padding: '0.65rem 0.85rem', marginBottom: '0.85rem', fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Class & Section:</span>
                      <strong style={{ color: 'var(--text-primary)' }}>
                        {student.section_name ? `${student.class_name || 'N/A'} - ${student.section_name}` : student.class_name || 'N/A'}
                      </strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Roll Number:</span>
                      <span style={{ color: 'var(--text-primary)' }}>#{student.roll_number || 'N/A'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Blood Group:</span>
                      <strong style={{ color: '#fb7185' }}>{student.blood_group || 'N/A'}</strong>
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div style={{ display: 'flex', gap: '0.45rem', marginTop: '0.5rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-subtle)', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleOpenEdit(student)}
                    title="Edit Student Details"
                    aria-label={`Edit ${student.full_name}`}
                    style={{
                      padding: '0.35rem 0.55rem',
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
                    className="btn btn-secondary btn-sm"
                    onClick={() => setPreviewStudent(student)}
                    style={{ flex: 1, minWidth: '85px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem' }}
                  >
                    <Eye size={14} /> ID Card
                  </button>
                  {student.id_card_status === 'delivered' ? (
                    <div
                      style={{
                        flex: 1,
                        minWidth: '85px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.35rem',
                        fontSize: '0.75rem',
                        color: '#10b981',
                        fontWeight: '600',
                        background: 'rgba(16, 185, 129, 0.1)',
                        border: '1px solid rgba(16, 185, 129, 0.25)',
                        borderRadius: '6px',
                        padding: '0.35rem 0.5rem'
                      }}
                    >
                      <CheckCircle2 size={13} /> Delivered
                    </div>
                  ) : (
                    <>
                      {student.id_card_status !== 'printed' && (
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => handleUpdateStatus(student.id, 'printed')}
                          disabled={statusUpdating === student.id}
                          style={{ flex: 1, minWidth: '75px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem', fontSize: '0.78rem' }}
                        >
                          <Printer size={13} /> Printed
                        </button>
                      )}
                      <button
                        className={`btn btn-sm ${student.id_card_status === 'printed' ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => handleUpdateStatus(student.id, 'delivered')}
                        disabled={statusUpdating === student.id}
                        style={{
                          flex: 1,
                          minWidth: '75px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.35rem',
                          fontSize: '0.78rem',
                          ...(student.id_card_status === 'printed'
                            ? { background: '#10b981', borderColor: '#10b981', color: '#fff', fontWeight: '600' }
                            : { color: '#10b981', borderColor: 'rgba(16, 185, 129, 0.4)' })
                        }}
                      >
                        <Truck size={13} /> Deliver
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {filteredStudents.length > 0 && (
        <Pagination
          currentPage={safeCurrentPage}
          totalItems={filteredStudents.length}
          pageSize={PAGE_SIZE}
          onPageChange={handlePageChange}
          itemLabel="students"
        />
      )}

      {/* Flagship ID Card Pass Modal */}
      <IDCardPreviewModal
        isOpen={Boolean(previewStudent)}
        onClose={() => setPreviewStudent(null)}
        student={previewStudent}
        school={school}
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

export default SchoolStudents;

