import React, { useState, useRef } from 'react';
import { adminApi } from '../api/adminApi';
import { useAuth } from '../context/AuthContext';
import {
  FileSpreadsheet,
  UploadCloud,
  Download,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Layers,
  ArrowRight,
  X,
  RefreshCw,
  Info,
  Check,
  Eye,
} from 'lucide-react';

const formatLocalIsoDate = (dt) => {
  if (!(dt instanceof Date) || Number.isNaN(dt.getTime())) return '';
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const normalizeHeaderKey = (col) =>
  String(col || '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/['’._\-/:()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

const STANDARD_HEADERS = {
  'name': 'full_name',
  'student': 'full_name',
  'student name': 'full_name',
  'students name': 'full_name',
  'student s name': 'full_name',
  'candidate name': 'full_name',
  'pupil name': 'full_name',
  'full name': 'full_name',
  'fullname': 'full_name',
  'first name': 'first_name',
  'firstname': 'first_name',
  'last name': 'last_name',
  'lastname': 'last_name',
  'class': 'class_name',
  'class name': 'class_name',
  'class section': 'class_name',
  'cls': 'class_name',
  'grade': 'class_name',
  'standard': 'class_name',
  'std': 'class_name',
  'section': 'section_name',
  'section name': 'section_name',
  'sec': 'section_name',
  'roll': 'roll_number',
  'roll no': 'roll_number',
  'roll number': 'roll_number',
  'rollno': 'roll_number',
  'r no': 'roll_number',
  'admission no': 'admission_number',
  'admission number': 'admission_number',
  'adm no': 'admission_number',
  'admno': 'admission_number',
  'reg no': 'admission_number',
  'registration no': 'admission_number',
  'student id': 'admission_number',
  'gender': 'gender',
  'sex': 'gender',
  'dob': 'dob',
  'd o b': 'dob',
  'date of birth': 'dob',
  'date of birth dob': 'dob',
  'birth date': 'dob',
  'birthdate': 'dob',
  'blood group': 'blood_group',
  'blood': 'blood_group',
  'b g': 'blood_group',
  'b group': 'blood_group',
  'father name': 'father_name',
  'father s name': 'father_name',
  'fathers name': 'father_name',
  'father': 'father_name',
  'f name': 'father_name',
  'fname': 'father_name',
  'guardian name': 'father_name',
  'guardian': 'father_name',
  'mother name': 'mother_name',
  'mother s name': 'mother_name',
  'mothers name': 'mother_name',
  'mother': 'mother_name',
  'm name': 'mother_name',
  'mname': 'mother_name',
  'emergency phone': 'emergency_contact',
  'emergency contact': 'emergency_contact',
  'emergency': 'emergency_contact',
  'phone': 'emergency_contact',
  'mobile': 'emergency_contact',
  'contact': 'emergency_contact',
  'mobile no': 'emergency_contact',
  'mobile number': 'emergency_contact',
  'mobileno': 'emergency_contact',
  'phone no': 'emergency_contact',
  'phone number': 'emergency_contact',
  'phoneno': 'emergency_contact',
  'mob no': 'emergency_contact',
  'mob number': 'emergency_contact',
  'mobno': 'emergency_contact',
  'mob': 'emergency_contact',
  'tel': 'emergency_contact',
  'contact no': 'emergency_contact',
  'contact number': 'emergency_contact',
  'phone mobile': 'emergency_contact',
  'mobile phone': 'emergency_contact',
  'whatsapp': 'emergency_contact',
  'whatsapp no': 'emergency_contact',
  'photo': 'photo',
  'student photo': 'photo',
  'photo url': 'photo',
  'photo no': 'photo_number',
  'photo number': 'photo_number',
  'photono': 'photo_number',
  'photo id': 'photo_number',
  'image no': 'photo_number',
  'img no': 'photo_number',
  'pic no': 'photo_number',
  'address': 'address',
  'addr': 'address',
  'residential address': 'address',
  'permanent address': 'address',
  'present address': 'address',
  'home address': 'address',
  'full address': 'address',
  'village': 'address',
  'vill': 'address',
};

const extractSheetRecords = (XLSX, worksheet) => {
  const grid = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });
  if (!Array.isArray(grid) || grid.length === 0) {
    return { rows: [], matchedHeaders: 0 };
  }

  let headerRowIdx = -1;
  let bestScore = 0;
  const scanLimit = Math.min(grid.length, 10);

  for (let r = 0; r < scanLimit; r++) {
    const row = Array.isArray(grid[r]) ? grid[r] : [];
    const score = row.reduce((acc, cell) => {
      const key = normalizeHeaderKey(cell);
      return key && STANDARD_HEADERS[key] ? acc + 1 : acc;
    }, 0);
    if (score > bestScore) {
      bestScore = score;
      headerRowIdx = r;
    }
  }

  if (headerRowIdx === -1) {
    headerRowIdx = grid.findIndex(
      (row) => Array.isArray(row) && row.some((cell) => String(cell ?? '').trim() !== '')
    );
  }
  if (headerRowIdx === -1) {
    return { rows: [], matchedHeaders: 0 };
  }

  const rawHeaders = (grid[headerRowIdx] || []).map((h, colIdx) => {
    const cleaned = String(h ?? '')
      .replace(/[\r\n]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return cleaned || `__EMPTY_${colIdx}`;
  });

  const rows = [];
  for (let r = headerRowIdx + 1; r < grid.length; r++) {
    const cells = Array.isArray(grid[r]) ? grid[r] : [];
    const hasValue = cells.some((val) => {
      if (val instanceof Date) return !Number.isNaN(val.getTime());
      return String(val ?? '').trim() !== '';
    });
    if (!hasValue) continue;

    const obj = {};
    rawHeaders.forEach((header, colIdx) => {
      obj[header] = colIdx < cells.length ? cells[colIdx] : '';
    });
    rows.push(obj);
  }

  return { rows, matchedHeaders: bestScore };
};

export const BulkStudentImportModal = ({
  isOpen,
  onClose,
  school,
  onImportComplete,
  onNavigateToStudents,
}) => {
  const { role } = useAuth();
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState('');
  const [parsedStudents, setParsedStudents] = useState([]);
  const [detectedClasses, setDetectedClasses] = useState({});
  const [detectedExtraCols, setDetectedExtraCols] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState('');
  const [importResult, setImportResult] = useState(null);
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  // Generate and download a sample excel template
  const handleDownloadTemplate = async () => {
    const XLSX = await import('xlsx');
    const sampleRows = [
      {
        'Student Name': 'Aarav Sharma',
        'Class': 'Class 10',
        'Section': 'A',
        'Roll No': '101',
        'Admission No': 'ADM-2025-001',
        'Gender': 'Male',
        'DOB': '2010-04-12',
        'Blood Group': 'O+',
        'Father Name': 'Suresh Sharma',
        'Mother Name': 'Pooja Sharma',
        'Emergency Phone': '+91 98765 43210',
        'Address': 'Flat 402, Sunshine Heights, New Delhi',
        'Bus Route': 'Route No. 4 (South Campus)',
        'House': 'Blue Phoenix',
      },
      {
        'Student Name': 'Ananya Verma',
        'Class': 'Class 10',
        'Section': 'B',
        'Roll No': '102',
        'Admission No': 'ADM-2025-002',
        'Gender': 'Female',
        'DOB': '2010-08-25',
        'Blood Group': 'B+',
        'Father Name': 'Rakesh Verma',
        'Mother Name': 'Sunita Verma',
        'Emergency Phone': '+91 98111 22334',
        'Address': 'House 14, Sector 15, Rohini, Delhi',
        'Bus Route': 'Route No. 2 (North Gate)',
        'House': 'Red Dragons',
      },
      {
        'Student Name': 'Kabir Patel',
        'Class': 'Class 9',
        'Section': 'A',
        'Roll No': '201',
        'Admission No': 'ADM-2025-003',
        'Gender': 'Male',
        'DOB': '2011-01-18',
        'Blood Group': 'A+',
        'Father Name': 'Dharmesh Patel',
        'Mother Name': 'Meena Patel',
        'Emergency Phone': '+91 99223 34455',
        'Address': 'Plot 88, Green Park Extension, New Delhi',
        'Bus Route': 'Route No. 7 (West Metro)',
        'House': 'Green Falcons',
      },
      {
        'Student Name': 'Diya Sengupta',
        'Class': 'Class 9',
        'Section': 'B',
        'Roll No': '202',
        'Admission No': 'ADM-2025-004',
        'Gender': 'Female',
        'DOB': '2011-06-30',
        'Blood Group': 'AB+',
        'Father Name': 'Amit Sengupta',
        'Mother Name': 'Rupa Sengupta',
        'Emergency Phone': '+91 97766 55443',
        'Address': 'Block C-12, Vasant Kunj, New Delhi',
        'Bus Route': 'Route No. 4 (South Campus)',
        'House': 'Gold Eagles',
      },
    ];

    const ws = XLSX.utils.json_to_sheet(sampleRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Students_Roster');
    XLSX.writeFile(wb, `Student_Import_Template_${school?.code || 'School'}.xlsx`);
  };

  // Process selected file
  const processSpreadsheet = (uploadedFile) => {
    if (!uploadedFile) return;
    setImportError('');
    setImportResult(null);
    setFileName(uploadedFile.name);
    setFile(uploadedFile);

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const XLSX = await import('xlsx');
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array', cellDates: true });

        const sheetPayloads = workbook.SheetNames.map((name) => ({
          name,
          ...extractSheetRecords(XLSX, workbook.Sheets[name]),
        })).filter((s) => s.rows.length > 0);

        const recognizedSheets = sheetPayloads.filter((s) => s.matchedHeaders > 0);
        const sheetsToImport = recognizedSheets.length > 0 ? recognizedSheets : sheetPayloads.slice(0, 1);
        const rawJson = sheetsToImport.flatMap((s) => s.rows);

        if (!rawJson || rawJson.length === 0) {
          setImportError('No records found in the selected sheet.');
          setParsedStudents([]);
          return;
        }

        const students = rawJson.map((row) => {
          const item = { extra_fields: {} };

          Object.keys(row).forEach((colKey) => {
            const rawCol = String(colKey).replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
            if (!rawCol || rawCol.startsWith('__EMPTY_')) {
              return;
            }
            const mappedStandardKey = STANDARD_HEADERS[normalizeHeaderKey(rawCol)];
            const rawVal = row[colKey];

            if (mappedStandardKey) {
              if (mappedStandardKey === 'dob' && rawVal instanceof Date) {
                item[mappedStandardKey] = formatLocalIsoDate(rawVal);
              } else if (mappedStandardKey === 'photo') {
                const photoText = String(rawVal ?? '').trim();
                if (photoText && !/^(https?:\/\/|data:|\/media\/)/i.test(photoText)) {
                  if (!item.photo_number) item.photo_number = photoText;
                } else {
                  item.photo = photoText;
                }
              } else {
                item[mappedStandardKey] = String(rawVal ?? '').trim();
              }
            } else {
              // Extra custom column (e.g. Bus Route, House, Transport, Category, etc.)
              if (rawVal !== undefined && rawVal !== null && String(rawVal).trim() !== '') {
                item.extra_fields[rawCol] = String(rawVal).trim();
              }
            }
          });

          // Leave missing/placeholder class empty instead of fabricating 'Class 1'
          const rawCls = String(item.class_name || '').trim();
          const lowerCls = rawCls.toLowerCase();
          if (
            !rawCls ||
            ['-', '--', '---', 'na', 'n/a', 'none', 'null', 'nil', 'unassigned', 'unassigned class'].includes(lowerCls)
          ) {
            item.class_name = '';
            item.section_name = '';
          } else {
            item.class_name = rawCls;
            if (!item.section_name) {
              item.section_name = 'A';
            }
          }

          return item;
        });

        // Compute class stats and extra columns
        const classStats = {};
        let unassignedCount = 0;
        const extraCols = new Set();
        students.forEach((s) => {
          if (s.class_name) {
            classStats[s.class_name] = (classStats[s.class_name] || 0) + 1;
          } else {
            unassignedCount += 1;
          }
          Object.keys(s.extra_fields).forEach((k) => extraCols.add(k));
        });
        if (unassignedCount > 0) {
          classStats['Unassigned Class'] = unassignedCount;
        }

        setDetectedClasses(classStats);
        setDetectedExtraCols(Array.from(extraCols));
        setParsedStudents(students);
      } catch (err) {
        console.error('Error parsing file:', err);
        setImportError('Failed to parse file. Please upload a valid .xlsx, .xls, or .csv spreadsheet.');
        setParsedStudents([]);
      }
    };
    reader.readAsArrayBuffer(uploadedFile);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processSpreadsheet(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      processSpreadsheet(e.target.files[0]);
    }
  };

  const handleReset = () => {
    setFile(null);
    setFileName('');
    setParsedStudents([]);
    setDetectedClasses({});
    setDetectedExtraCols([]);
    setImportError('');
    setImportResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleExecuteImport = async () => {
    if (!parsedStudents || parsedStudents.length === 0) return;
    setImporting(true);
    setImportError('');
    try {
      const payload = {
        ...(school?.id ? { school_id: school.id } : {}),
        students: parsedStudents,
      };
      const res = await adminApi.bulkImportStudents(payload);
      setImportResult(res.data);
      if (onImportComplete) {
        await onImportComplete();
      }
    } catch (err) {
      const errMsg =
        err.response?.data?.detail ||
        err.response?.data?.error ||
        err.message ||
        'Import failed. Please verify your file contents.';
      setImportError(Array.isArray(errMsg) ? errMsg.join(' ') : String(errMsg));
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 9999 }}>
      <div
        className="modal-content"
        style={{
          maxWidth: '960px',
          width: '95vw',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          padding: 0,
          overflow: 'hidden',
          borderRadius: '16px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.4)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: '1.25rem 1.5rem',
            borderBottom: '1px solid var(--border-color)',
            background: 'linear-gradient(135deg, rgba(79, 70, 229, 0.08) 0%, rgba(6, 182, 212, 0.04) 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #4f46e5 0%, #06b6d4 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                boxShadow: '0 4px 12px rgba(79, 70, 229, 0.3)',
              }}
            >
              <FileSpreadsheet size={22} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: '700', margin: 0, color: 'var(--text-primary)' }}>
                Bulk Import Students Across All Classes
              </h2>
              <p style={{ fontSize: '0.82rem', margin: '2px 0 0 0', color: 'var(--text-secondary)' }}>
                Auto-groups students class-wise, auto-creates missing classes & sections, and preserves extra columns.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              padding: '0.35rem',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div style={{ padding: '1.5rem', overflowY: 'auto', flex: 1 }}>
          {/* Success View */}
          {importResult ? (
            <div
              style={{
                textAlign: 'center',
                padding: '2rem 1.5rem',
                background: 'rgba(16, 185, 129, 0.05)',
                border: '1px solid rgba(16, 185, 129, 0.25)',
                borderRadius: '12px',
              }}
            >
              <div
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 1.25rem auto',
                  color: '#fff',
                  boxShadow: '0 8px 20px rgba(16, 185, 129, 0.3)',
                }}
              >
                <CheckCircle2 size={36} />
              </div>
              <h3 style={{ fontSize: '1.4rem', fontWeight: '700', color: '#10b981', margin: '0 0 0.5rem 0' }}>
                Import Completed Successfully!
              </h3>
              <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', maxWidth: '580px', margin: '0 auto 1.5rem auto' }}>
                {importResult.message || `Processed ${importResult.total_processed} students.`}
              </p>

              {/* Stats badges */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  flexWrap: 'wrap',
                  gap: '1rem',
                  marginBottom: '2rem',
                }}
              >
                <div
                  style={{
                    background: 'var(--bg-card)',
                    padding: '0.75rem 1.25rem',
                    borderRadius: '10px',
                    border: '1px solid var(--border-color)',
                    minWidth: '130px',
                  }}
                >
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                    Students Created
                  </div>
                  <div style={{ fontSize: '1.4rem', fontWeight: '800', color: '#4f46e5' }}>
                    {importResult.students_created ?? 0}
                  </div>
                </div>

                <div
                  style={{
                    background: 'var(--bg-card)',
                    padding: '0.75rem 1.25rem',
                    borderRadius: '10px',
                    border: '1px solid var(--border-color)',
                    minWidth: '130px',
                  }}
                >
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                    Students Updated
                  </div>
                  <div style={{ fontSize: '1.4rem', fontWeight: '800', color: '#06b6d4' }}>
                    {importResult.students_updated ?? 0}
                  </div>
                </div>

                <div
                  style={{
                    background: 'var(--bg-card)',
                    padding: '0.75rem 1.25rem',
                    borderRadius: '10px',
                    border: '1px solid var(--border-color)',
                    minWidth: '130px',
                  }}
                >
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                    Classes Created
                  </div>
                  <div style={{ fontSize: '1.4rem', fontWeight: '800', color: '#10b981' }}>
                    {importResult.classes_created ?? 0}
                  </div>
                </div>

                <div
                  style={{
                    background: 'var(--bg-card)',
                    padding: '0.75rem 1.25rem',
                    borderRadius: '10px',
                    border: '1px solid var(--border-color)',
                    minWidth: '130px',
                  }}
                >
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                    Sections Created
                  </div>
                  <div style={{ fontSize: '1.4rem', fontWeight: '800', color: '#8b5cf6' }}>
                    {importResult.sections_created ?? 0}
                  </div>
                </div>
              </div>

              {/* Warnings for duplicate explicit admission numbers */}
              {Array.isArray(importResult.warnings) && importResult.warnings.length > 0 && (
                <div
                  style={{
                    background: 'rgba(245, 158, 11, 0.12)',
                    border: '1px solid rgba(245, 158, 11, 0.35)',
                    color: '#d97706',
                    borderRadius: '10px',
                    padding: '0.75rem 1rem',
                    marginBottom: '1.5rem',
                    textAlign: 'left',
                    fontSize: '0.83rem',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.5rem',
                  }}
                >
                  <AlertCircle size={17} style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div>
                    {importResult.warnings.map((w, idx) => (
                      <div key={idx}>{w}</div>
                    ))}
                  </div>
                </div>
              )}

              {/* Extra details chips */}
              {importResult.extra_fields_detected && importResult.extra_fields_detected.length > 0 && (
                <div style={{ marginBottom: '1.75rem' }}>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                    Dynamic Extra Fields Saved:
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '0.4rem' }}>
                    {importResult.extra_fields_detected.map((field) => (
                      <span
                        key={field}
                        style={{
                          fontSize: '0.75rem',
                          background: 'rgba(79, 70, 229, 0.1)',
                          color: '#6366f1',
                          padding: '0.25rem 0.65rem',
                          borderRadius: '999px',
                          fontWeight: '600',
                          border: '1px solid rgba(79, 70, 229, 0.25)',
                        }}
                      >
                        ✓ {field}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                <button className="btn btn-secondary" onClick={handleReset}>
                  <RefreshCw size={16} /> Import Another File
                </button>
                {onNavigateToStudents && (
                  <button className="btn btn-primary" onClick={onNavigateToStudents}>
                    <Eye size={16} /> View Students Roster <ArrowRight size={16} />
                  </button>
                )}
                <button className="btn btn-secondary" onClick={onClose}>
                  Done
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Step 1: Template Download Banner */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: 'rgba(79, 70, 229, 0.05)',
                  border: '1px dashed rgba(79, 70, 229, 0.3)',
                  borderRadius: '12px',
                  padding: '1rem 1.25rem',
                  marginBottom: '1.5rem',
                  flexWrap: 'wrap',
                  gap: '1rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '8px',
                      background: 'rgba(79, 70, 229, 0.12)',
                      color: '#4f46e5',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Download size={18} />
                  </div>
                  <div>
                    <div style={{ fontWeight: '600', fontSize: '0.92rem', color: 'var(--text-primary)' }}>
                      Download Sample Multi-Class Excel Template
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      Pre-filled with multi-class sample rows (Class 9, Class 10), standard fields, and custom columns (Bus Route, House).
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleDownloadTemplate}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    background: 'var(--bg-card)',
                    fontWeight: '600',
                    color: '#4f46e5',
                    borderColor: 'rgba(79, 70, 229, 0.3)',
                  }}
                >
                  <FileSpreadsheet size={15} />
                  <span>Download .XLSX Template</span>
                </button>
              </div>

              {/* Step 2: Dropzone */}
              {!parsedStudents.length ? (
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current && fileInputRef.current.click()}
                  style={{
                    border: `2px dashed ${isDragging ? '#4f46e5' : 'var(--border-color)'}`,
                    borderRadius: '14px',
                    padding: '2.5rem 1.5rem',
                    textAlign: 'center',
                    cursor: 'pointer',
                    background: isDragging
                      ? 'rgba(79, 70, 229, 0.08)'
                      : 'rgba(255, 255, 255, 0.02)',
                    transition: 'all 0.2s ease',
                    marginBottom: '1rem',
                  }}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept=".xlsx, .xls, .csv"
                    style={{ display: 'none' }}
                  />
                  <div
                    style={{
                      width: '56px',
                      height: '56px',
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, rgba(79, 70, 229, 0.15) 0%, rgba(6, 182, 212, 0.15) 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 1rem auto',
                      color: '#4f46e5',
                    }}
                  >
                    <UploadCloud size={28} />
                  </div>
                  <h4 style={{ fontSize: '1.05rem', fontWeight: '700', margin: '0 0 0.35rem 0', color: 'var(--text-primary)' }}>
                    Drop your student Excel / CSV file here
                  </h4>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 1rem 0' }}>
                    or click to browse your desktop gallery (.xlsx, .xls, .csv)
                  </p>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    <Info size={14} /> Supports single sheet with multiple classes & sections
                  </div>
                </div>
              ) : (
                /* Parsed Summary and Preview */
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '1rem',
                      padding: '0.75rem 1rem',
                      background: 'rgba(79, 70, 229, 0.06)',
                      borderRadius: '10px',
                      border: '1px solid rgba(79, 70, 229, 0.15)',
                      flexWrap: 'wrap',
                      gap: '0.5rem',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <FileSpreadsheet size={18} color="#4f46e5" />
                      <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{fileName}</span>
                      <span
                        style={{
                          fontSize: '0.75rem',
                          background: '#10b981',
                          color: '#fff',
                          padding: '0.15rem 0.5rem',
                          borderRadius: '999px',
                          fontWeight: '700',
                        }}
                      >
                        {parsedStudents.length} Students Ready
                      </span>
                    </div>

                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={handleReset}
                      style={{ fontSize: '0.78rem', padding: '0.25rem 0.6rem' }}
                    >
                      <X size={14} /> Change File
                    </button>
                  </div>

                  {/* Auto-Creation & Intelligence Badges */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                      gap: '0.85rem',
                      marginBottom: '1.25rem',
                    }}
                  >
                    {/* Classes Detected */}
                    <div
                      style={{
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '10px',
                        padding: '0.85rem 1rem',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                          fontSize: '0.82rem',
                          fontWeight: '700',
                          color: '#06b6d4',
                          marginBottom: '0.5rem',
                        }}
                      >
                        <Layers size={15} /> Classes Detected ({Object.keys(detectedClasses).filter((k) => k !== 'Unassigned Class').length})
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                        {Object.entries(detectedClasses).map(([cName, count]) => {
                          const isUnassigned = cName === 'Unassigned Class';
                          return (
                            <span
                              key={cName}
                              style={{
                                fontSize: '0.75rem',
                                background: isUnassigned ? 'rgba(245, 158, 11, 0.12)' : 'rgba(6, 182, 212, 0.1)',
                                color: isUnassigned ? '#d97706' : '#0891b2',
                                padding: '0.2rem 0.55rem',
                                borderRadius: '6px',
                                fontWeight: '600',
                                border: isUnassigned
                                  ? '1px solid rgba(245, 158, 11, 0.35)'
                                  : '1px solid rgba(6, 182, 212, 0.25)',
                              }}
                            >
                              {cName}: <strong>{count}</strong>
                            </span>
                          );
                        })}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>
                        * Missing named classes are auto-created; students without a class stay in Unassigned Class.
                      </div>
                    </div>

                    {/* Extra Columns Detected */}
                    <div
                      style={{
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '10px',
                        padding: '0.85rem 1rem',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.4rem',
                          fontSize: '0.82rem',
                          fontWeight: '700',
                          color: '#8b5cf6',
                          marginBottom: '0.5rem',
                        }}
                      >
                        <Sparkles size={15} /> Extra Custom Fields ({detectedExtraCols.length})
                      </div>
                      {detectedExtraCols.length > 0 ? (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                          {detectedExtraCols.map((col) => (
                            <span
                              key={col}
                              style={{
                                fontSize: '0.75rem',
                                background: 'rgba(139, 92, 246, 0.1)',
                                color: '#7c3aed',
                                padding: '0.2rem 0.55rem',
                                borderRadius: '6px',
                                fontWeight: '600',
                                border: '1px solid rgba(139, 92, 246, 0.25)',
                              }}
                            >
                              + {col}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          Standard student columns detected (no custom fields).
                        </div>
                      )}
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>
                        * Dynamically saved in student profiles & available on ID cards.
                      </div>
                    </div>
                  </div>

                  {/* Preview Table */}
                  <div
                    style={{
                      border: '1px solid var(--border-color)',
                      borderRadius: '10px',
                      overflow: 'hidden',
                      marginBottom: '1rem',
                    }}
                  >
                    <div
                      style={{
                        padding: '0.6rem 1rem',
                        background: 'var(--bg-card)',
                        borderBottom: '1px solid var(--border-color)',
                        fontSize: '0.82rem',
                        fontWeight: '700',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      Roster Data Preview (First {Math.min(10, parsedStudents.length)} of {parsedStudents.length} Students)
                    </div>
                    <div style={{ maxHeight: '240px', overflowY: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                        <thead>
                          <tr style={{ background: 'rgba(0,0,0,0.02)', borderBottom: '1px solid var(--border-color)' }}>
                            <th style={{ padding: '0.5rem 0.75rem', textAlign: 'left' }}>#</th>
                            <th style={{ padding: '0.5rem 0.75rem', textAlign: 'left' }}>Class & Sec</th>
                            <th style={{ padding: '0.5rem 0.75rem', textAlign: 'left' }}>Roll</th>
                            <th style={{ padding: '0.5rem 0.75rem', textAlign: 'left' }}>Adm No</th>
                            <th style={{ padding: '0.5rem 0.75rem', textAlign: 'left' }}>Student Name</th>
                            <th style={{ padding: '0.5rem 0.75rem', textAlign: 'left' }}>Phone / Emergency</th>
                            {detectedExtraCols.slice(0, 2).map((col) => (
                              <th key={col} style={{ padding: '0.5rem 0.75rem', textAlign: 'left', color: '#8b5cf6' }}>
                                {col}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {parsedStudents.slice(0, 10).map((st, idx) => (
                            <tr
                              key={idx}
                              style={{
                                borderBottom: '1px solid var(--border-color)',
                                background: idx % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.015)',
                              }}
                            >
                              <td style={{ padding: '0.5rem 0.75rem', color: 'var(--text-muted)' }}>{idx + 1}</td>
                              <td style={{ padding: '0.5rem 0.75rem' }}>
                                <span
                                  style={{
                                    fontSize: '0.72rem',
                                    fontWeight: '700',
                                    background: 'rgba(79, 70, 229, 0.08)',
                                    color: '#4f46e5',
                                    padding: '0.15rem 0.4rem',
                                    borderRadius: '4px',
                                  }}
                                >
                                  {st.class_name
                                    ? st.section_name
                                      ? `${st.class_name} • ${st.section_name}`
                                      : st.class_name
                                    : 'Unassigned Class'}
                                </span>
                              </td>
                              <td style={{ padding: '0.5rem 0.75rem', fontWeight: '600' }}>{st.roll_number || '-'}</td>
                              <td style={{ padding: '0.5rem 0.75rem', color: 'var(--text-secondary)' }}>
                                {st.admission_number || <em style={{ color: '#06b6d4' }}>Auto-assign</em>}
                              </td>
                              <td style={{ padding: '0.5rem 0.75rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                                {st.full_name || `${st.first_name || ''} ${st.last_name || ''}`.trim() || 'Student'}
                              </td>
                              <td style={{ padding: '0.5rem 0.75rem', color: 'var(--text-secondary)' }}>
                                {st.emergency_contact || '-'}
                              </td>
                              {detectedExtraCols.slice(0, 2).map((col) => (
                                <td key={col} style={{ padding: '0.5rem 0.75rem', color: '#7c3aed' }}>
                                  {st.extra_fields[col] || '-'}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* Error Message */}
              {importError && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    background: 'rgba(239, 68, 68, 0.1)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    color: '#ef4444',
                    padding: '0.75rem 1rem',
                    borderRadius: '8px',
                    fontSize: '0.85rem',
                    marginTop: '1rem',
                  }}
                >
                  <AlertCircle size={18} />
                  <span>{importError}</span>
                </div>
              )}
            </>
          )}
        </div>

        {/* Modal Footer */}
        {!importResult && (
          <div
            style={{
              padding: '1rem 1.5rem',
              borderTop: '1px solid var(--border-color)',
              background: 'var(--bg-card)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={importing}>
              Cancel
            </button>

            <button
              type="button"
              className="btn btn-primary"
              onClick={handleExecuteImport}
              disabled={!parsedStudents.length || importing}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                minWidth: '200px',
                justifyContent: 'center',
                boxShadow: parsedStudents.length ? '0 4px 14px rgba(79, 70, 229, 0.35)' : 'none',
              }}
            >
              {importing ? (
                <>
                  <RefreshCw size={16} className="spin-icon" />
                  <span>Importing Students...</span>
                </>
              ) : (
                <>
                  <UploadCloud size={17} />
                  <span>
                    Confirm & Import {parsedStudents.length > 0 ? `${parsedStudents.length} Students` : ''}
                  </span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default BulkStudentImportModal;

