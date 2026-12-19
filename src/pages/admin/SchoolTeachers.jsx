import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { adminApi } from '../../api/adminApi';
import { Modal } from '../../components/Modal';
import { IDCardPreviewModal } from '../../components/IDCardPreviewModal';
import { PhotoCaptureInput } from '../../components/PhotoCaptureInput';
import { Pagination, scrollToListTop } from '../../components/Pagination';
import {
  ArrowLeft,
  Building2,
  UserCheck,
  Search,
  Filter,
  LayoutGrid,
  List,
  Layers,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  Clock,
  Printer,
  Truck,
  Eye,
  Edit2,
  Trash2,
  Plus,
  FileSpreadsheet,
  Images,
  Upload,
  Download,
  AlertCircle,
} from 'lucide-react';

const ITEMS_PER_PAGE = 30;

const isSelectableForBulk = (teacher) => {
  const st = (teacher?.id_card_status || 'pending').toLowerCase();
  return st === 'approved' || st === 'printed';
};

const emptyTeacherForm = {
  first_name: '',
  last_name: '',
  employee_id: '',
  designation: 'Teacher',
  qualification: '',
  phone: '',
  email: '',
  blood_group: '',
  dob: '',
  father_name: '',
  address: '',
  username: '',
  password: '',
  is_active: true,
};

const normalizeTeacherHeader = (h) =>
  String(h || '')
    .toLowerCase()
    .replace(/[\r\n]+/g, ' ')
    .replace(/[._-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const TEACHER_HEADER_MAP = {
  'full name': 'full_name',
  'teacher name': 'full_name',
  'name': 'full_name',
  'first name': 'first_name',
  'last name': 'last_name',
  'employee id': 'employee_id',
  'emp id': 'employee_id',
  'teacher id': 'employee_id',
  'id': 'employee_id',
  'designation': 'designation',
  'role': 'designation',
  'post': 'designation',
  'qualification': 'qualification',
  'degree': 'qualification',
  'phone': 'phone',
  'mobile': 'phone',
  'mobile no': 'phone',
  'mob no': 'phone',
  'contact': 'phone',
  'email': 'email',
  'blood group': 'blood_group',
  'blood': 'blood_group',
  'dob': 'dob',
  'date of birth': 'dob',
  'father name': 'father_name',
  "father's name": 'father_name',
  'guardian': 'father_name',
  'address': 'address',
  'username': 'username',
  'password': 'password',
};

export const SchoolTeachers = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [school, setSchool] = useState(null);
  const [teachers, setTeachers] = useState([]);
  const [teacherSummary, setTeacherSummary] = useState({
    total: 0,
    approved: 0,
    printed: 0,
    pending: 0,
    designations: [],
  });
  const [totalTeachersCount, setTotalTeachersCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [pageLoading, setPageLoading] = useState(false);

  // Filters & View Controls
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedDesignation, setSelectedDesignation] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedAccountStatus, setSelectedAccountStatus] = useState('');
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'card'
  const [groupByDesignation, setGroupByDesignation] = useState(false);
  const [showDesignationSummary, setShowDesignationSummary] = useState(false);

  // Selection & Bulk Actions
  const [selectedTeacherIds, setSelectedTeacherIds] = useState([]);
  const [selectedTeachersMap, setSelectedTeachersMap] = useState({});
  const [selectingAllFiltered, setSelectingAllFiltered] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const listTopRef = useRef(null);
  const pendingPageScrollRef = useRef(false);

  // ID Card Preview & Batch Print
  const [previewTeacher, setPreviewTeacher] = useState(null);
  const [printQueue, setPrintQueue] = useState(null);

  // Add / Edit Teacher Modal
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [teacherForm, setTeacherForm] = useState(emptyTeacherForm);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState('');
  const [photoRemoved, setPhotoRemoved] = useState(false);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Excel Bulk Import Modal
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [excelRows, setExcelRows] = useState([]);
  const [excelFileName, setExcelFileName] = useState('');
  const [importingExcel, setImportingExcel] = useState(false);
  const [importFeedback, setImportFeedback] = useState('');
  const [importError, setImportError] = useState('');
  const excelInputRef = useRef(null);

  // Bulk Photo Import Modal
  const [isPhotoImportModalOpen, setIsPhotoImportModalOpen] = useState(false);
  const [photoFilesBatch, setPhotoFilesBatch] = useState([]);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [photoFeedback, setPhotoFeedback] = useState('');
  const [photoError, setPhotoError] = useState('');
  const photoBatchInputRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const buildTeacherQueryParams = (pageOverride = null) => {
    const params = {};
    if (groupByDesignation) {
      params.no_page = 'true';
    } else if (pageOverride) {
      params.page = pageOverride;
      params.page_size = ITEMS_PER_PAGE;
    }
    if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
    if (selectedDesignation) params.designation = selectedDesignation;
    if (selectedStatus) params.id_card_status = selectedStatus;
    if (selectedAccountStatus) params.is_active = selectedAccountStatus;
    return params;
  };

  const fetchTeacherSummary = async () => {
    try {
      const summaryRes = await adminApi.getTeacherSummary(id);
      if (summaryRes?.data) {
        setTeacherSummary(summaryRes.data);
        return summaryRes.data;
      }
    } catch (err) {
      console.error('Failed to load teacher summary:', err);
    }
    return null;
  };

  const fetchTeachersPage = async (page = currentPage) => {
    try {
      setPageLoading(true);
      const res = await adminApi.getSchoolTeachers(id, buildTeacherQueryParams(page));
      const list = Array.isArray(res.data) ? res.data : (res.data?.results || []);
      const count = Array.isArray(res.data) ? list.length : (res.data?.count ?? list.length);
      setTeachers(list);
      setTotalTeachersCount(count);
    } catch (err) {
      console.error('Failed to load paginated teachers:', err);
    } finally {
      setPageLoading(false);
    }
  };

  useEffect(() => {
    fetchSchoolAndTeachers();
  }, [id]);

  useEffect(() => {
    fetchTeachersPage(currentPage);
  }, [id, currentPage, debouncedSearch, selectedDesignation, selectedStatus, selectedAccountStatus, groupByDesignation]);

  const fetchSchoolAndTeachers = async () => {
    try {
      if (!school) setLoading(true);
      const [schoolRes, summaryRes, teachersRes] = await Promise.all([
        adminApi.getSchool(id),
        adminApi.getTeacherSummary(id).catch(() => ({ data: null })),
        adminApi.getSchoolTeachers(id, buildTeacherQueryParams(currentPage)),
      ]);
      setSchool(schoolRes.data);
      if (summaryRes?.data) setTeacherSummary(summaryRes.data);
      const list = Array.isArray(teachersRes.data)
        ? teachersRes.data
        : teachersRes.data?.results || [];
      const count = Array.isArray(teachersRes.data)
        ? list.length
        : (teachersRes.data?.count ?? list.length);
      setTeachers(list);
      setTotalTeachersCount(count);
    } catch (err) {
      console.error('Failed to load school teachers:', err);
    } finally {
      setLoading(false);
    }
  };

  // Designation breakdown stats from backend summary
  const designationStats = teacherSummary.designations || [];
  const totalTeachers = teacherSummary.total || 0;
  const totalApproved = teacherSummary.approved || 0;
  const totalPending = teacherSummary.pending || 0;
  const totalPrinted = teacherSummary.printed || 0;

  const filteredTeachers = teachers;

  useEffect(() => {
    setCurrentPage(1);
    setSelectedTeacherIds([]);
    setSelectedTeachersMap({});
  }, [debouncedSearch, selectedDesignation, selectedStatus, selectedAccountStatus, groupByDesignation]);

  useEffect(() => {
    if (!pageLoading && pendingPageScrollRef.current) {
      pendingPageScrollRef.current = false;
      scrollToListTop(listTopRef.current);
    }
  }, [teachers, pageLoading]);

  const totalPages = Math.max(1, Math.ceil(totalTeachersCount / ITEMS_PER_PAGE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedTeachers = teachers;

  const groupedTeachers = useMemo(() => {
    const groups = {};
    filteredTeachers.forEach((t) => {
      const desig = (t.designation || 'Teacher').trim() || 'Teacher';
      if (!groups[desig]) groups[desig] = [];
      groups[desig].push(t);
    });
    return groups;
  }, [filteredTeachers]);

  const toggleSelectTeacher = (teacherId) => {
    const teacherObj = teachers.find((t) => t.id === teacherId);
    setSelectedTeacherIds((prev) =>
      prev.includes(teacherId) ? prev.filter((tid) => tid !== teacherId) : [...prev, teacherId]
    );
    if (teacherObj) {
      setSelectedTeachersMap((prev) => ({ ...prev, [teacherId]: teacherObj }));
    }
  };

  const handleSelectAllFiltered = async () => {
    try {
      setSelectingAllFiltered(true);
      const res = await adminApi.getSchoolTeachers(id, {
        ...buildTeacherQueryParams(null),
        no_page: 'true',
      });
      const allList = Array.isArray(res.data) ? res.data : (res.data?.results || []);
      const selectable = allList.filter(isSelectableForBulk);
      setSelectedTeacherIds(selectable.map((t) => t.id));
      const map = {};
      selectable.forEach((t) => {
        map[t.id] = t;
      });
      setSelectedTeachersMap(map);
    } catch (err) {
      console.error('Failed to select all filtered teachers:', err);
    } finally {
      setSelectingAllFiltered(false);
    }
  };

  const handlePageChange = (nextPage) => {
    pendingPageScrollRef.current = true;
    setCurrentPage(nextPage);
    scrollToListTop(listTopRef.current);
  };

  const handleUpdateStatus = async (teacherId, newStatus) => {
    setStatusUpdating(teacherId);
    try {
      await adminApi.updateTeacherCardStatus(teacherId, newStatus);
      setTeachers((prev) =>
        prev.map((t) => (t.id === teacherId ? { ...t, id_card_status: newStatus } : t))
      );
      await fetchTeacherSummary();
      await fetchTeachersPage(currentPage);
    } catch (err) {
      console.error('Failed to update teacher card status:', err);
    } finally {
      setStatusUpdating(null);
    }
  };

  const handleBulkStatus = async (newStatus, overrideIds = null) => {
    const targetIds = overrideIds || selectedTeacherIds;
    if (targetIds.length === 0) return;
    try {
      await adminApi.bulkTeacherStatusUpdate({
        teacher_ids: targetIds,
        status: newStatus,
      });
      setTeachers((prev) =>
        prev.map((t) =>
          targetIds.includes(t.id) ? { ...t, id_card_status: newStatus } : t
        )
      );
      setSelectedTeacherIds((prev) => prev.filter((tid) => !targetIds.includes(tid)));
      await fetchTeacherSummary();
      await fetchTeachersPage(currentPage);
    } catch (err) {
      console.error('Failed to bulk update teacher card statuses:', err);
      fetchSchoolAndTeachers();
    }
  };

  const handleConfirmPrinted = async (itemsToPrint) => {
    const idsToMark = (itemsToPrint || [])
      .filter((t) => (t.id_card_status || 'pending').toLowerCase() === 'approved')
      .map((t) => t.id);
    if (idsToMark.length > 0) {
      try {
        if (idsToMark.length === 1) {
          await adminApi.updateTeacherCardStatus(idsToMark[0], 'printed');
        } else {
          await adminApi.bulkTeacherStatusUpdate({
            teacher_ids: idsToMark,
            status: 'printed',
          });
        }
        await fetchTeacherSummary();
        await fetchTeachersPage(currentPage);
      } catch (err) {
        console.error('Failed to mark teacher card printed status:', err);
        fetchSchoolAndTeachers();
      }
    }
    if ((itemsToPrint || []).length > 1) {
      setSelectedTeacherIds((prev) => prev.filter((tid) => !idsToMark.includes(tid)));
    }
    setPrintQueue(null);
  };

  const openAddTeacher = () => {
    setEditingTeacher(null);
    setTeacherForm(emptyTeacherForm);
    setPhotoFile(null);
    setPhotoPreviewUrl('');
    setPhotoRemoved(false);
    setFormError('');
    setIsFormModalOpen(true);
  };

  const openEditTeacher = (teacher) => {
    setEditingTeacher(teacher);
    setTeacherForm({
      first_name: teacher.first_name || '',
      last_name: teacher.last_name || '',
      employee_id: teacher.employee_id || '',
      designation: teacher.designation || 'Teacher',
      qualification: teacher.qualification || '',
      phone: teacher.phone || '',
      email: teacher.email || '',
      blood_group: teacher.blood_group || '',
      dob: teacher.dob || '',
      father_name: teacher.father_name || '',
      address: teacher.address || '',
      username: teacher.username || '',
      password: '',
      is_active: teacher.is_active ?? true,
    });
    setPhotoFile(null);
    setPhotoPreviewUrl(teacher.photo || '');
    setPhotoRemoved(false);
    setFormError('');
    setIsFormModalOpen(true);
  };

  const handleSaveTeacher = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!teacherForm.first_name.trim()) {
      setFormError('First name is required.');
      return;
    }

    setFormSubmitting(true);
    try {
      const fd = new FormData();
      if (!editingTeacher) {
        fd.append('school', String(id));
      }
      fd.append('first_name', teacherForm.first_name.trim());
      fd.append('last_name', (teacherForm.last_name || '').trim());
      fd.append('employee_id', (teacherForm.employee_id || '').trim());
      fd.append('designation', (teacherForm.designation || 'Teacher').trim() || 'Teacher');
      fd.append('qualification', (teacherForm.qualification || '').trim());
      fd.append('phone', (teacherForm.phone || '').trim());
      fd.append('email', (teacherForm.email || '').trim());
      fd.append('blood_group', (teacherForm.blood_group || '').trim().toUpperCase());
      fd.append('dob', teacherForm.dob || '');
      fd.append('father_name', (teacherForm.father_name || '').trim());
      fd.append('address', (teacherForm.address || '').trim());
      fd.append('is_active', teacherForm.is_active ? 'true' : 'false');

      if (teacherForm.username.trim()) {
        fd.append('username', teacherForm.username.trim());
      }
      if (teacherForm.password.trim()) {
        fd.append('password', teacherForm.password.trim());
      }
      if (photoFile) {
        fd.append('photo', photoFile);
      } else if (photoRemoved && editingTeacher) {
        fd.append('clear_photo', 'true');
      }

      if (editingTeacher) {
        await adminApi.updateTeacher(editingTeacher.id, fd);
      } else {
        await adminApi.createTeacher(fd);
      }

      setIsFormModalOpen(false);
      setEditingTeacher(null);
      setPhotoFile(null);
      setPhotoRemoved(false);
      await fetchTeacherSummary();
      await fetchTeachersPage(currentPage);
    } catch (err) {
      const d = err.response?.data;
      const msg =
        d?.username?.[0] ||
        d?.password?.[0] ||
        d?.first_name?.[0] ||
        d?.employee_id?.[0] ||
        d?.photo?.[0] ||
        d?.detail ||
        (d && typeof d === 'object' ? Object.values(d).flat().join(' ') : '') ||
        'Failed to save teacher details.';
      setFormError(String(msg));
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleDeleteTeacher = async (teacher) => {
    if (!teacher?.id) return;
    setFormSubmitting(true);
    setFormError('');
    try {
      await adminApi.deleteTeacher(teacher.id);
      setSelectedTeacherIds((prev) => prev.filter((tid) => tid !== teacher.id));
      setSelectedTeachersMap((prev) => {
        const next = { ...prev };
        delete next[teacher.id];
        return next;
      });
      setIsFormModalOpen(false);
      setEditingTeacher(null);
      await fetchTeacherSummary();
      await fetchTeachersPage(currentPage);
    } catch (err) {
      setFormError(err.response?.data?.detail || 'Failed to delete teacher.');
    } finally {
      setFormSubmitting(false);
    }
  };

  // Excel Parsing for Teachers
  const handleExcelFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError('');
    setImportFeedback('');
    try {
      const XLSX = await import('xlsx');
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array', cellDates: true });
      const sheetName = wb.SheetNames[0];
      const sheet = wb.Sheets[sheetName];
      const rawJson = XLSX.utils.sheet_to_json(sheet, { defval: '' });
      const mappedRows = rawJson
        .map((raw) => {
          const obj = {};
          Object.entries(raw).forEach(([k, v]) => {
            const key = TEACHER_HEADER_MAP[normalizeTeacherHeader(k)];
            if (key) {
              obj[key] = v instanceof Date ? v.toISOString().split('T')[0] : String(v ?? '').trim();
            }
          });
          return obj;
        })
        .filter((r) => r.first_name || r.full_name || r.employee_id);

      setExcelRows(mappedRows);
      setExcelFileName(file.name);
      if (mappedRows.length === 0) {
        setImportError('No valid teacher rows detected in this Excel file.');
      }
    } catch {
      setImportError('Could not read Excel file. Please upload a valid .xlsx / .csv file.');
    }
    e.target.value = '';
  };

  const downloadSampleTeacherExcel = async () => {
    const XLSX = await import('xlsx');
    const sample = [
      {
        'Employee ID': 'TCH-001',
        'Full Name': 'Rajesh Sharma',
        'Designation': 'Senior PGT',
        'Qualification': 'M.Sc, B.Ed',
        'Phone': '9876543210',
        'Blood Group': 'O+',
        'DOB': '1988-04-15',
        'Father Name': 'Mahesh Sharma',
        'Address': 'Sector 4, Bokaro',
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Teachers');
    XLSX.writeFile(wb, 'sample_teachers_import.xlsx');
  };

  const handleTeacherExcelImport = async () => {
    if (excelRows.length === 0) return;
    setImportingExcel(true);
    setImportError('');
    setImportFeedback('');
    try {
      const res = await adminApi.bulkImportTeachers({
        school_id: id,
        teachers: excelRows,
      });
      setImportFeedback(res.data?.message || `Imported ${excelRows.length} teacher(s).`);
      setExcelRows([]);
      await fetchSchoolAndTeachers();
    } catch (err) {
      setImportError(err.response?.data?.detail || 'Failed to import teachers.');
    } finally {
      setImportingExcel(false);
    }
  };

  const handleTeacherPhotosImport = async () => {
    if (photoFilesBatch.length === 0) return;
    setUploadingPhotos(true);
    setPhotoError('');
    setPhotoFeedback('');
    try {
      const fd = new FormData();
      fd.append('school_id', String(id));
      photoFilesBatch.forEach((f) => fd.append('photos', f));
      const res = await adminApi.bulkImportTeacherPhotos(fd);
      setPhotoFeedback(res.data?.message || 'Teacher photos uploaded.');
      setPhotoFilesBatch([]);
      await fetchSchoolAndTeachers();
    } catch (err) {
      setPhotoError(err.response?.data?.detail || 'Failed to upload teacher photos.');
    } finally {
      setUploadingPhotos(false);
    }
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
          </div>
          <div className="page-header" style={{ alignItems: 'flex-start' }}>
            <div>
              <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <UserCheck size={28} color="#10b981" />
                <span>Teacher Details</span>
              </h1>
              <p className="page-subtitle">Preparing faculty teachers roster...</p>
            </div>
          </div>
        </div>
        <div className="glass-card" style={{ padding: '1.5rem', opacity: 0.72 }}>
          <div style={{ width: '40%', height: '18px', borderRadius: '6px', background: 'var(--bg-card-subtle)', marginBottom: '0.85rem' }} />
          <div style={{ width: '100%', height: '48px', borderRadius: '8px', background: 'var(--bg-card-subtle)' }} />
        </div>
      </div>
    );
  }

  return (
    <div className="school-students-page">
      {/* Sticky Top Navbar: Back Navigation + Teacher Details Header & Actions */}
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
        </div>

        {/* Page Header */}
        <div className="page-header" style={{ alignItems: 'center' }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <UserCheck size={28} color="#10b981" />
            <span>Teacher Details</span>
          </h1>
          <p className="page-subtitle">
            School: <strong style={{ color: 'var(--text-primary)' }}>{school?.name}</strong> • Principal:{' '}
            <span style={{ color: '#06b6d4' }}>{school?.principal_name || 'Not assigned'}</span>
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => navigate(`/admin/schools/${id}/teacher-template`)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontWeight: 600,
              borderColor: 'rgba(108, 92, 231, 0.35)',
              color: 'var(--primary)',
            }}
            title="Configure Teacher ID Card Template"
          >
            <Upload size={15} /> Teacher Template
          </button>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={openAddTeacher}
            style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600 }}
          >
            <Plus size={15} /> Add Teacher
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setImportError('');
              setImportFeedback('');
              setIsImportModalOpen(true);
            }}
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

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setPhotoError('');
              setPhotoFeedback('');
              setIsPhotoImportModalOpen(true);
            }}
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

      {/* Collapsible Designation-Wise Summary Strip */}
      <div className="class-wise-summary-section" style={{ marginBottom: '0.85rem' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: showDesignationSummary ? '0.55rem' : 0,
            flexWrap: 'wrap',
            gap: '0.45rem',
          }}
        >
          <button
            type="button"
            onClick={() => setShowDesignationSummary((prev) => !prev)}
            aria-expanded={showDesignationSummary}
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
              Designation-Wise Details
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
              {showDesignationSummary ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              <span>{designationStats.length} Designations</span>
            </span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', fontSize: '0.78rem', flexWrap: 'wrap' }}>
            {selectedDesignation && (
              <button
                type="button"
                onClick={() => setSelectedDesignation('')}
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
                ✕ Show All Designations
              </button>
            )}
            <span style={{ color: 'var(--text-secondary)' }}>
              Total: <strong>{totalTeachers}</strong>
            </span>
            <button
              type="button"
              onClick={() => setSelectedStatus((prev) => (prev === 'all_approved' ? '' : 'all_approved'))}
              className="badge badge-printed"
              title="Click to filter all Approved teachers"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem',
                cursor: 'pointer',
                boxShadow: selectedStatus === 'all_approved' ? '0 0 0 2px #00BFA6' : 'none',
                fontWeight: selectedStatus === 'all_approved' ? 800 : 600,
              }}
            >
              <CheckCircle2 size={12} /> {totalApproved} Approved
            </button>
            <button
              type="button"
              onClick={() => setSelectedStatus((prev) => (prev === 'all_printed' ? '' : 'all_printed'))}
              className="badge"
              title="Click to filter Printed teachers"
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
              title="Click to filter Pending teachers"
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

        {showDesignationSummary && (
          <div className="class-cards-grid">
            {designationStats.map((ds) => {
              const isSelected = selectedDesignation === ds.name;
              return (
                <div
                  key={ds.name}
                  className={`class-status-card ${isSelected ? 'selected-class' : ''}`}
                  onClick={() => setSelectedDesignation(isSelected ? '' : ds.name)}
                  role="button"
                  tabIndex={0}
                >
                  <div className="class-card-top">
                    <span className="class-name-title">{ds.name}</span>
                    <span className="class-total-badge">{ds.total} Teachers</span>
                  </div>
                  <div className="class-card-status-row">
                    <div className="class-stat-mini approved">
                      <span className="stat-num">{ds.approved}</span>
                      <span className="stat-label">Approved</span>
                    </div>
                    <div className="class-stat-mini pending">
                      <span className="stat-num">{ds.pending}</span>
                      <span className="stat-label">Pending</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Filters & Search Bar */}
      <div className="glass-card" style={{ padding: '0.62rem 0.85rem', marginBottom: '0.85rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            <Filter size={16} />
            <span style={{ fontWeight: '600' }}>Filters:</span>
          </div>

          <div style={{ position: 'relative', flex: '1 1 200px', minWidth: '180px' }}>
            <Search size={15} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Search teachers by name, employee ID, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: '100%', paddingLeft: '2.2rem', paddingRight: '0.75rem', minHeight: '38px', fontSize: '0.85rem' }}
            />
          </div>

          <select
            value={selectedDesignation}
            onChange={(e) => setSelectedDesignation(e.target.value)}
            style={{ minHeight: '38px', fontSize: '0.85rem', flex: '0 1 170px' }}
          >
            <option value="">All Designations</option>
            {designationStats.map((d) => (
              <option key={d.name} value={d.name}>
                {d.name} ({d.total})
              </option>
            ))}
          </select>

          <select
            value={selectedAccountStatus}
            onChange={(e) => setSelectedAccountStatus(e.target.value)}
            style={{ minHeight: '38px', fontSize: '0.85rem', flex: '0 1 150px' }}
          >
            <option value="">All Accounts</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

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
            {selectedStatus === 'all_approved' && (
              <option value="all_approved">All Approved ({totalApproved})</option>
            )}
            {selectedStatus === 'all_printed' && (
              <option value="all_printed">All Printed ({totalPrinted})</option>
            )}
          </select>

          <button
            type="button"
            className={`btn btn-secondary btn-sm ${groupByDesignation ? 'btn-primary' : ''}`}
            onClick={() => setGroupByDesignation(!groupByDesignation)}
            style={{ minHeight: '38px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
          >
            <Layers size={14} />
            <span>{groupByDesignation ? 'Ungroup' : 'Group by Designation'}</span>
          </button>

          {(search || selectedDesignation || selectedStatus || selectedAccountStatus) && (
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setSearch('');
                setSelectedDesignation('');
                setSelectedStatus('');
                setSelectedAccountStatus('');
              }}
              style={{ minHeight: '38px', fontSize: '0.8rem' }}
            >
              Reset Filters
            </button>
          )}
        </div>

        {selectedTeacherIds.length > 0 && (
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
                totalTeachersCount > ITEMS_PER_PAGE ||
                filteredTeachers.filter(isSelectableForBulk).length > selectedTeacherIds.length;
              return (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.825rem', color: 'var(--text-primary)', fontWeight: '600' }}>
                    {selectedTeacherIds.length} teachers selected
                  </span>
                  {canOfferSelectAll && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={handleSelectAllFiltered}
                      disabled={selectingAllFiltered}
                      style={{ fontSize: '0.72rem', padding: '0.2rem 0.55rem' }}
                    >
                      {selectingAllFiltered ? 'Selecting...' : `Select all ${totalTeachersCount} filtered`}
                    </button>
                  )}
                </div>
              );
            })()}
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {(() => {
                const selectedTeachersList = selectedTeacherIds
                  .map((tid) => selectedTeachersMap[tid] || teachers.find((t) => t.id === tid))
                  .filter(Boolean);
                const approvedSelected = selectedTeachersList.filter(
                  (t) => (t.id_card_status || 'pending').toLowerCase() === 'approved'
                );
                const printedSelected = selectedTeachersList.filter(
                  (t) => (t.id_card_status || 'pending').toLowerCase() === 'printed'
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
                        onClick={() => handleBulkStatus('delivered', printedSelected.map((t) => t.id))}
                        style={{
                          fontSize: '0.78rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          background: '#10b981',
                          color: '#fff',
                          border: 'none',
                          fontWeight: '600',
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
                onClick={() => setSelectedTeacherIds([])}
                style={{ fontSize: '0.78rem' }}
              >
                Deselect All
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Teachers Roster Table / Card View */}
      <div ref={listTopRef} />
      {(() => {
        const renderTable = (rows, { allowPageSelect = true } = {}) => {
          const selectableRows = rows.filter(isSelectableForBulk);
          const allRowsSelected =
            selectableRows.length > 0 && selectableRows.every((t) => selectedTeacherIds.includes(t.id));
          const toggleRowsSelection = () => {
            const rowIds = selectableRows.map((t) => t.id);
            if (allRowsSelected) {
              setSelectedTeacherIds((prev) => prev.filter((tid) => !rowIds.includes(tid)));
            } else {
              setSelectedTeacherIds((prev) => Array.from(new Set([...prev, ...rowIds])));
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
                            title="Select All Approved / Printed Teachers"
                            aria-label="Select All Approved / Printed Teachers"
                          />
                        )}
                      </th>
                      <th>TEACHER INFO</th>
                      <th>DESIGNATION</th>
                      <th>BLOOD GROUP</th>
                      <th>CARD STATUS</th>
                      <th style={{ textAlign: 'center' }}>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((teacher) => {
                      const canSelect = isSelectableForBulk(teacher);
                      const isChecked = canSelect && selectedTeacherIds.includes(teacher.id);
                      const isApproved =
                        teacher.id_card_status === 'printed' ||
                        teacher.id_card_status === 'delivered' ||
                        teacher.id_card_status === 'approved';
                      const fullName =
                        teacher.full_name ||
                        `${teacher.first_name || ''} ${teacher.last_name || ''}`.trim() ||
                        teacher.username;

                      return (
                        <tr key={teacher.id} style={{ background: isChecked ? 'rgba(79, 70, 229, 0.05)' : undefined }}>
                          <td style={{ textAlign: 'center' }}>
                            {canSelect && (
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleSelectTeacher(teacher.id)}
                                style={{ cursor: 'pointer', transform: 'scale(1.15)' }}
                                aria-label={`Select ${fullName}`}
                              />
                            )}
                          </td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                              {teacher.photo ? (
                                <img
                                  src={teacher.photo}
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
                                    background: 'rgba(16, 185, 129, 0.16)',
                                    color: '#10b981',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontWeight: '700',
                                    fontSize: '0.84rem',
                                    flexShrink: 0,
                                  }}
                                >
                                  {fullName?.[0]?.toUpperCase() || 'T'}
                                </div>
                              )}
                              <div>
                                <div style={{ fontWeight: '700', color: 'var(--text-primary)', fontSize: '0.92rem', lineHeight: 1.25 }}>
                                  {fullName}
                                </div>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                                  Emp ID: <strong style={{ color: '#06b6d4', fontFamily: 'monospace' }}>{teacher.employee_id}</strong>
                                  {teacher.phone ? ` • Ph: ${teacher.phone}` : ''}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <strong style={{ color: 'var(--text-primary)', fontSize: '0.88rem' }}>
                              {teacher.designation || 'Teacher'}
                            </strong>
                            {teacher.qualification && (
                              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                                {teacher.qualification}
                              </div>
                            )}
                          </td>
                          <td>
                            <strong style={{ color: '#e11d48', fontSize: '0.85rem' }}>
                              {teacher.blood_group || 'N/A'}
                            </strong>
                          </td>
                          <td>
                            <span className={`badge badge-${teacher.id_card_status || 'pending'}`} style={{ textTransform: 'capitalize' }}>
                              <span
                                className={`pulse-dot ${isApproved ? 'active' : ''}`}
                                style={{ width: '5px', height: '5px' }}
                              />
                              <span>{teacher.id_card_status || 'Pending'}</span>
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => openEditTeacher(teacher)}
                                title="Edit Teacher Details"
                                style={{
                                  padding: '0.35rem 0.5rem',
                                  color: 'var(--primary)',
                                  borderColor: 'rgba(var(--primary-rgb, 79, 70, 229), 0.35)',
                                  background: 'rgba(var(--primary-rgb, 79, 70, 229), 0.08)',
                                }}
                              >
                                <Edit2 size={14} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => setPreviewTeacher(teacher)}
                                style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.35rem 0.65rem' }}
                                title="Preview and Print Teacher ID Card"
                              >
                                <Eye size={14} />
                                <span>ID Card</span>
                              </button>
                              {['delivered', 'completed'].includes(teacher.id_card_status) ? (
                                <span
                                  className="badge badge-delivered"
                                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', padding: '0.35rem 0.65rem', fontSize: '0.75rem', fontWeight: '600' }}
                                >
                                  <CheckCircle2 size={13} />
                                  <span>{teacher.id_card_status === 'completed' ? 'Completed' : 'Delivered'}</span>
                                </span>
                              ) : teacher.id_card_status === 'printed' ? (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => handleUpdateStatus(teacher.id, 'delivered')}
                                  disabled={statusUpdating === teacher.id}
                                  style={{
                                    padding: '0.35rem 0.65rem',
                                    fontSize: '0.75rem',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.35rem',
                                    background: '#10b981',
                                    borderColor: '#10b981',
                                    color: '#fff',
                                    fontWeight: '600',
                                  }}
                                >
                                  {statusUpdating === teacher.id ? (
                                    'Updating...'
                                  ) : (
                                    <>
                                      <Truck size={13} />
                                      <span>Deliver</span>
                                    </>
                                  )}
                                </button>
                              ) : teacher.id_card_status === 'approved' ? (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => setPrintQueue([teacher])}
                                  disabled={statusUpdating === teacher.id}
                                  style={{ padding: '0.35rem 0.65rem', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                                >
                                  {statusUpdating === teacher.id ? (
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
          <div className="items-grid">
            {rows.map((teacher) => {
              const isApproved =
                teacher.id_card_status === 'printed' ||
                teacher.id_card_status === 'delivered' ||
                teacher.id_card_status === 'approved';
              const fullName =
                teacher.full_name ||
                `${teacher.first_name || ''} ${teacher.last_name || ''}`.trim() ||
                teacher.username;

              return (
                <div key={teacher.id} className="entity-card">
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      width: '34px',
                      height: '3px',
                      background: 'linear-gradient(90deg, transparent, rgba(16, 185, 129, 0.65), transparent)',
                      borderRadius: '0 0 3px 3px',
                    }}
                  />

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.45rem', gap: '0.4rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                        {isSelectableForBulk(teacher) && (
                          <input
                            type="checkbox"
                            checked={selectedTeacherIds.includes(teacher.id)}
                            onChange={() => toggleSelectTeacher(teacher.id)}
                            style={{ cursor: 'pointer', transform: 'scale(1.1)' }}
                          />
                        )}
                        {teacher.photo ? (
                          <img
                            src={teacher.photo}
                            alt=""
                            style={{
                              width: '36px',
                              height: '38px',
                              borderRadius: '8px',
                              objectFit: 'cover',
                              border: '1.5px solid rgba(16, 185, 129, 0.4)',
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
                              background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.22), rgba(6, 182, 212, 0.2))',
                              border: '1.5px solid rgba(16, 185, 129, 0.3)',
                              color: '#10b981',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: '800',
                              fontSize: '0.95rem',
                              flexShrink: 0,
                            }}
                          >
                            {fullName?.[0]?.toUpperCase() || 'T'}
                          </div>
                        )}
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: '700', fontSize: '0.88rem', color: 'var(--text-primary)', wordBreak: 'break-word', lineHeight: 1.2 }}>
                            {fullName}
                          </div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '0.3rem', flexWrap: 'wrap' }}>
                            <span>Emp ID:</span>
                            <span style={{ fontFamily: 'monospace', fontSize: '0.68rem', background: 'rgba(6, 182, 212, 0.1)', color: '#06b6d4', padding: '1px 5px', borderRadius: '4px', border: '1px solid rgba(6, 182, 212, 0.25)', fontWeight: '700' }}>
                              {teacher.employee_id}
                            </span>
                          </div>
                        </div>
                      </div>
                      <span className={`badge badge-${teacher.id_card_status || 'pending'}`} style={{ flexShrink: 0 }}>
                        <span className={`pulse-dot ${isApproved ? 'active' : ''}`} style={{ width: '5px', height: '5px' }} />
                        <span>{teacher.id_card_status || 'Pending'}</span>
                      </span>
                    </div>

                    <div style={{ background: 'var(--bg-glass)', borderRadius: 'var(--radius-sm)', padding: '0.42rem 0.6rem', marginBottom: '0.5rem', fontSize: '0.74rem', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Designation:</span>
                        <strong style={{ color: 'var(--text-primary)' }}>{teacher.designation || 'Teacher'}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Phone • Blood:</span>
                        <span>
                          <span style={{ color: 'var(--text-primary)' }}>{teacher.phone || 'N/A'}</span>
                          <span style={{ color: 'var(--text-muted)', margin: '0 4px' }}>•</span>
                          <strong style={{ color: '#e11d48' }}>{teacher.blood_group || 'N/A'}</strong>
                        </span>
                      </div>
                      {teacher.qualification && (
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: 'var(--text-muted)' }}>Qualification:</span>
                          <span style={{ color: 'var(--text-primary)' }}>{teacher.qualification}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => openEditTeacher(teacher)}
                      title="Edit Teacher Details"
                      style={{ padding: '0.35rem 0.5rem' }}
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setPreviewTeacher(teacher)}
                      style={{ flex: 1, justifyContent: 'center', gap: '0.35rem' }}
                    >
                      <Eye size={14} /> ID Card
                    </button>
                    {['delivered', 'completed'].includes(teacher.id_card_status) ? (
                      <div
                        style={{
                          flex: 1,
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
                          padding: '0.35rem 0.5rem',
                        }}
                      >
                        <CheckCircle2 size={13} /> {teacher.id_card_status === 'completed' ? 'Completed' : 'Delivered'}
                      </div>
                    ) : teacher.id_card_status === 'printed' ? (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => handleUpdateStatus(teacher.id, 'delivered')}
                        disabled={statusUpdating === teacher.id}
                        style={{
                          flex: 1,
                          justifyContent: 'center',
                          gap: '0.35rem',
                          background: '#10b981',
                          color: '#fff',
                          border: 'none',
                          fontWeight: '600',
                        }}
                      >
                        <Truck size={13} /> Deliver
                      </button>
                    ) : teacher.id_card_status === 'approved' ? (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => setPrintQueue([teacher])}
                        disabled={statusUpdating === teacher.id}
                        style={{ flex: 1, justifyContent: 'center', gap: '0.35rem' }}
                      >
                        <Printer size={13} /> Printed
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        );

        if (pageLoading && paginatedTeachers.length === 0) {
          return (
            <div className="glass-card" style={{ textAlign: 'center', padding: '2.5rem 1.5rem', color: 'var(--text-secondary)' }}>
              Loading teachers...
            </div>
          );
        }

        if (paginatedTeachers.length === 0) {
          return (
            <div className="glass-card" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
              <UserCheck size={42} color="var(--text-muted)" style={{ margin: '0 auto 0.75rem', opacity: 0.45 }} />
              <div style={{ fontSize: '1.02rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                No faculty teachers found
              </div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.35rem', marginBottom: '1rem' }}>
                {totalTeachers === 0
                  ? 'Add teachers manually or import from Excel to manage their profiles and ID cards.'
                  : 'Try adjusting your search or filter criteria.'}
              </p>
              <button type="button" className="btn btn-primary btn-sm" onClick={openAddTeacher}>
                <Plus size={15} /> Add First Teacher
              </button>
            </div>
          );
        }

        if (groupByDesignation) {
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {Object.entries(groupedTeachers).map(([desig, groupRows]) => (
                <div key={desig}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.65rem' }}>
                    <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                      {desig} <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 500 }}>({groupRows.length})</span>
                    </h3>
                  </div>
                  {viewMode === 'table' ? renderTable(groupRows, { allowPageSelect: false }) : renderCards(groupRows)}
                </div>
              ))}
            </div>
          );
        }

        return (
          <>
            {viewMode === 'table' ? renderTable(paginatedTeachers) : renderCards(paginatedTeachers)}

            {totalTeachersCount > 0 && (
              <Pagination
                currentPage={safeCurrentPage}
                totalItems={totalTeachersCount}
                pageSize={ITEMS_PER_PAGE}
                onPageChange={handlePageChange}
                itemLabel="teachers"
              />
            )}
          </>
        );
      })()}

      {/* Teacher ID Card Preview & Batch Print Modal */}
      <IDCardPreviewModal
        isOpen={Boolean(previewTeacher || (printQueue && printQueue.length > 0))}
        onClose={() => {
          setPreviewTeacher(null);
          setPrintQueue(null);
        }}
        student={previewTeacher}
        students={printQueue}
        school={school}
        targetType="teacher"
        onMarkPrinted={printQueue ? handleConfirmPrinted : null}
      />

      {/* Add / Edit Teacher Modal */}
      <Modal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        title={editingTeacher ? `Edit Teacher: ${editingTeacher.full_name || editingTeacher.username}` : 'Add Faculty Teacher'}
        maxWidth="700px"
      >
        <form onSubmit={handleSaveTeacher}>
          {formError && (
            <div style={{ marginBottom: '1rem', padding: '0.75rem', borderRadius: 'var(--radius-md)', background: 'rgba(239, 68, 68, 0.14)', color: '#f87171', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertCircle size={16} />
              <span>{formError}</span>
            </div>
          )}

          <div style={{ marginBottom: '1rem' }}>
            <PhotoCaptureInput
              photoPreview={photoPreviewUrl}
              onPhotoSelected={(file, dataUrl) => {
                setPhotoFile(file);
                setPhotoPreviewUrl(dataUrl);
                setPhotoRemoved(false);
              }}
              onPhotoRemoved={() => {
                setPhotoFile(null);
                setPhotoPreviewUrl('');
                setPhotoRemoved(true);
              }}
            />
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">First Name *</label>
              <input
                type="text"
                className="form-control"
                value={teacherForm.first_name}
                onChange={(e) => setTeacherForm({ ...teacherForm, first_name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Last Name</label>
              <input
                type="text"
                className="form-control"
                value={teacherForm.last_name}
                onChange={(e) => setTeacherForm({ ...teacherForm, last_name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Employee ID</label>
              <input
                type="text"
                className="form-control"
                placeholder="Auto-generated if blank (e.g. TCH-001)"
                value={teacherForm.employee_id}
                onChange={(e) => setTeacherForm({ ...teacherForm, employee_id: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Designation</label>
              <input
                type="text"
                className="form-control"
                placeholder="Teacher / PGT / HOD"
                value={teacherForm.designation}
                onChange={(e) => setTeacherForm({ ...teacherForm, designation: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Qualification</label>
              <input
                type="text"
                className="form-control"
                placeholder="M.Sc, B.Ed"
                value={teacherForm.qualification}
                onChange={(e) => setTeacherForm({ ...teacherForm, qualification: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Phone / Mobile</label>
              <input
                type="text"
                className="form-control"
                placeholder="+91 9876543210"
                value={teacherForm.phone}
                onChange={(e) => setTeacherForm({ ...teacherForm, phone: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Blood Group</label>
              <input
                type="text"
                className="form-control"
                placeholder="O+, A+, B+"
                value={teacherForm.blood_group}
                onChange={(e) => setTeacherForm({ ...teacherForm, blood_group: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Date of Birth</label>
              <input
                type="date"
                className="form-control"
                value={teacherForm.dob || ''}
                onChange={(e) => setTeacherForm({ ...teacherForm, dob: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Father / Guardian Name</label>
              <input
                type="text"
                className="form-control"
                value={teacherForm.father_name}
                onChange={(e) => setTeacherForm({ ...teacherForm, father_name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-control"
                value={teacherForm.email}
                onChange={(e) => setTeacherForm({ ...teacherForm, email: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Login Username</label>
              <input
                type="text"
                className="form-control"
                placeholder="Auto-generated if blank"
                value={teacherForm.username}
                onChange={(e) => setTeacherForm({ ...teacherForm, username: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">{editingTeacher ? 'New Password (optional)' : 'Login Password'}</label>
              <input
                type="text"
                className="form-control"
                placeholder={editingTeacher ? 'Leave blank to keep existing' : 'Default: teacher123'}
                value={teacherForm.password}
                onChange={(e) => setTeacherForm({ ...teacherForm, password: e.target.value })}
              />
            </div>
            <div className="form-group form-grid-full">
              <label className="form-label">Address</label>
              <input
                type="text"
                className="form-control"
                value={teacherForm.address}
                onChange={(e) => setTeacherForm({ ...teacherForm, address: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Account Status</label>
              <select
                className="form-control"
                value={teacherForm.is_active ? 'true' : 'false'}
                onChange={(e) => setTeacherForm({ ...teacherForm, is_active: e.target.value === 'true' })}
              >
                <option value="true">Active (Can log in)</option>
                <option value="false">Inactive (Login disabled)</option>
              </select>
            </div>
          </div>

          <div className="modal-footer" style={{ background: 'transparent', justifyContent: 'space-between' }}>
            <div>
              {editingTeacher && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={formSubmitting}
                  onClick={() => handleDeleteTeacher(editingTeacher)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                >
                  <Trash2 size={14} /> Delete Teacher
                </button>
              )}
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setIsFormModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={formSubmitting}>
                {formSubmitting ? 'Saving...' : editingTeacher ? 'Update Teacher' : 'Save Teacher'}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Bulk Excel Teacher Import Modal */}
      <Modal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        title={`Bulk Import Teachers — ${school?.name || ''}`}
        maxWidth="560px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {importError && (
            <div style={{ padding: '0.75rem', borderRadius: '8px', background: 'rgba(239,68,68,0.14)', color: '#f87171', fontSize: '0.84rem' }}>
              {importError}
            </div>
          )}
          {importFeedback && (
            <div style={{ padding: '0.75rem', borderRadius: '8px', background: 'rgba(16,185,129,0.14)', color: '#10b981', fontSize: '0.84rem', fontWeight: 600 }}>
              {importFeedback}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              Upload Excel (.xlsx / .csv) with Employee ID, Full Name, Designation, Phone, Blood Group, DOB, Address.
            </span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={downloadSampleTeacherExcel} style={{ gap: '0.35rem' }}>
              <Download size={14} /> Sample Excel
            </button>
          </div>

          <input
            ref={excelInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleExcelFileSelect}
            style={{ display: 'none' }}
          />

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => excelInputRef.current?.click()}
            style={{ justifyContent: 'center', padding: '1.25rem', borderStyle: 'dashed', gap: '0.5rem' }}
          >
            <Upload size={18} />
            <span>{excelFileName ? `${excelFileName} (${excelRows.length} rows ready)` : 'Choose Teacher Excel File'}</span>
          </button>

          <div className="modal-footer" style={{ background: 'transparent' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsImportModalOpen(false)}>
              Close
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={importingExcel || excelRows.length === 0}
              onClick={handleTeacherExcelImport}
            >
              {importingExcel ? 'Importing...' : `Import ${excelRows.length || ''} Teachers`}
            </button>
          </div>
        </div>
      </Modal>

      {/* Bulk Photo Import Modal */}
      <Modal
        isOpen={isPhotoImportModalOpen}
        onClose={() => setIsPhotoImportModalOpen(false)}
        title={`Bulk Import Teacher Photos — ${school?.name || ''}`}
        maxWidth="540px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {photoError && (
            <div style={{ padding: '0.75rem', borderRadius: '8px', background: 'rgba(239,68,68,0.14)', color: '#f87171', fontSize: '0.84rem' }}>
              {photoError}
            </div>
          )}
          {photoFeedback && (
            <div style={{ padding: '0.75rem', borderRadius: '8px', background: 'rgba(16,185,129,0.14)', color: '#10b981', fontSize: '0.84rem', fontWeight: 600 }}>
              {photoFeedback}
            </div>
          )}

          <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Name each image file after the teacher&apos;s <strong>Employee ID</strong> (e.g. <code>TCH-001.jpg</code>) and select them below.
          </p>

          <input
            ref={photoBatchInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple
            onChange={(e) => {
              const files = Array.from(e.target.files || []);
              setPhotoFilesBatch(files);
              setPhotoError('');
              setPhotoFeedback('');
              e.target.value = '';
            }}
            style={{ display: 'none' }}
          />

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => photoBatchInputRef.current?.click()}
            style={{ justifyContent: 'center', padding: '1.25rem', borderStyle: 'dashed', gap: '0.5rem' }}
          >
            <Images size={18} />
            <span>
              {photoFilesBatch.length > 0
                ? `${photoFilesBatch.length} image(s) selected`
                : 'Select Teacher Photo Files'}
            </span>
          </button>

          <div className="modal-footer" style={{ background: 'transparent' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsPhotoImportModalOpen(false)}>
              Close
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={uploadingPhotos || photoFilesBatch.length === 0}
              onClick={handleTeacherPhotosImport}
            >
              {uploadingPhotos ? 'Uploading...' : `Upload ${photoFilesBatch.length || ''} Photos`}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default SchoolTeachers;
