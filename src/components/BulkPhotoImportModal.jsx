import React, { useState, useRef, useEffect, useMemo } from 'react';
import { adminApi } from '../api/adminApi';
import { useAuth } from '../context/AuthContext';
import {
  Images,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  X,
  RefreshCw,
  Info,
  Eye,
  ArrowRight,
  FolderOpen,
  UserCheck,
  UserX,
} from 'lucide-react';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_PHOTO_EXT_RE = /\.(jpe?g|png|webp|gif|bmp)$/i;
const MAX_BATCH_FILES = 5;
const MAX_BATCH_BYTES = 4 * 1024 * 1024;

const normalizePhotoKey = (val) =>
  String(val || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

const stripLeadingZerosIfNumeric = (val) => {
  const norm = normalizePhotoKey(val);
  return /^\d+$/.test(norm) ? norm.replace(/^0+(?=\d)/, '') : '';
};

const extractStem = (filename) => {
  const base = String(filename || '').split(/[\\/]/).pop() || '';
  return base.replace(/\.[^/.]+$/, '').trim();
};

const chunkPhotoBatches = (items) => {
  const batches = [];
  let current = [];
  let currentBytes = 0;

  for (const item of items) {
    const fileSize = item.file?.size || 0;
    const wouldExceedCount = current.length >= MAX_BATCH_FILES;
    const wouldExceedBytes = current.length > 0 && currentBytes + fileSize > MAX_BATCH_BYTES;

    if (wouldExceedCount || wouldExceedBytes) {
      batches.push(current);
      current = [];
      currentBytes = 0;
    }

    current.push(item);
    currentBytes += fileSize;
  }

  if (current.length > 0) {
    batches.push(current);
  }
  return batches;
};

export const BulkPhotoImportModal = ({
  isOpen,
  onClose,
  school,
  onImportComplete,
  onNavigateToStudents,
}) => {
  const { role } = useAuth();
  const [students, setStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [photoItems, setPhotoItems] = useState([]); // [{ id, file, previewUrl, filename, detectedPhotoNo, matchedStudentId, matchType }]
  const [filterTab, setFilterTab] = useState('all'); // 'all' | 'matched' | 'unmatched'
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({ current: 0, total: 0 });
  const [uploadError, setUploadError] = useState('');
  const [uploadResult, setUploadResult] = useState(null);

  const fileInputRef = useRef(null);
  const folderInputRef = useRef(null);
  const itemsRef = useRef([]);

  useEffect(() => {
    itemsRef.current = photoItems;
  }, [photoItems]);

  useEffect(() => {
    return () => {
      itemsRef.current.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
    };
  }, []);

  useEffect(() => {
    if (isOpen && (school?.id || role === 'school')) {
      loadSchoolStudents();
    }
  }, [isOpen, school?.id, role]);

  const loadSchoolStudents = async () => {
    try {
      setLoadingStudents(true);
      const res = school?.id
        ? await adminApi.getSchoolStudents(school.id)
        : { data: [] };
      const list = Array.isArray(res.data) ? res.data : res.data?.results || [];
      setStudents(list);
    } catch (err) {
      console.error('Failed to load school students for photo matching:', err);
      setUploadError('Could not load student roster for matching.');
    } finally {
      setLoadingStudents(false);
    }
  };

  // Build quick lookup maps by student.photo_number
  const studentLookup = useMemo(() => {
    const exactMap = new Map();
    const normMap = new Map();
    const numericBuckets = new Map();

    students.forEach((s) => {
      const pn = (s.photo_number || '').trim();
      if (!pn) return;
      const lower = pn.toLowerCase();
      if (!exactMap.has(lower)) exactMap.set(lower, s);
      const norm = normalizePhotoKey(pn);
      if (norm && !normMap.has(norm)) normMap.set(norm, s);
      const numKey = stripLeadingZerosIfNumeric(pn);
      if (numKey) {
        if (!numericBuckets.has(numKey)) numericBuckets.set(numKey, []);
        numericBuckets.get(numKey).push(s);
      }
    });

    const uniqueNumericMap = new Map();
    numericBuckets.forEach((matches, key) => {
      if (matches.length === 1) {
        uniqueNumericMap.set(key, matches[0]);
      }
    });

    return { exactMap, normMap, uniqueNumericMap };
  }, [students]);

  const studentsWithPhotoNoCount = useMemo(
    () => students.filter((s) => (s.photo_number || '').trim() !== '').length,
    [students]
  );

  const studentsById = useMemo(() => {
    const map = new Map();
    students.forEach((s) => map.set(String(s.id), s));
    return map;
  }, [students]);

  const findStudentMatch = (stem) => {
    const clean = (stem || '').trim();
    if (!clean) return { student: null, matchType: 'unmatched' };

    const exact = studentLookup.exactMap.get(clean.toLowerCase());
    if (exact) return { student: exact, matchType: 'exact' };

    const norm = normalizePhotoKey(clean);
    if (norm) {
      const normHit = studentLookup.normMap.get(norm);
      if (normHit) return { student: normHit, matchType: 'normalized' };
    }

    const numKey = stripLeadingZerosIfNumeric(clean);
    if (numKey) {
      const numHit = studentLookup.uniqueNumericMap.get(numKey);
      if (numHit) return { student: numHit, matchType: 'normalized' };
    }

    return { student: null, matchType: 'unmatched' };
  };

  useEffect(() => {
    if (students.length === 0) return;
    setPhotoItems((prev) => {
      let changed = false;
      const updated = prev.map((item) => {
        if (item.validationError || item.matchedStudentId || item.matchType === 'manual-cleared') {
          return item;
        }
        const { student, matchType } = findStudentMatch(item.detectedPhotoNo);
        if (!student) return item;
        changed = true;
        return {
          ...item,
          matchedStudentId: String(student.id),
          matchType,
        };
      });
      return changed ? updated : prev;
    });
  }, [students, studentLookup]);

  if (!isOpen) return null;

  const processSelectedFiles = (fileList) => {
    if (!fileList || fileList.length === 0) return;
    setUploadError('');
    setUploadResult(null);

    const imageFiles = Array.from(fileList).filter((f) => {
      if (f.type && f.type.startsWith('image/')) return true;
      return /\.(jpe?g|png|webp|gif|bmp)$/i.test(f.name);
    });

    if (imageFiles.length === 0) {
      setUploadError('No valid image files found. Supported formats: JPG, PNG, WEBP.');
      return;
    }

    const newItems = imageFiles.map((file, idx) => {
      const stem = extractStem(file.name);
      let validationError = '';
      if (!ALLOWED_PHOTO_EXT_RE.test(file.name)) {
        validationError = 'Unsupported format (use JPG, PNG, WEBP, GIF, BMP)';
      } else if (file.size > MAX_PHOTO_BYTES) {
        validationError = `File size ${(file.size / (1024 * 1024)).toFixed(1)}MB exceeds 5MB limit`;
      }

      const { student, matchType } = validationError
        ? { student: null, matchType: 'unmatched' }
        : findStudentMatch(stem);

      return {
        id: `${Date.now()}-${idx}-${file.name}`,
        file,
        previewUrl: URL.createObjectURL(file),
        filename: file.name,
        detectedPhotoNo: stem,
        matchedStudentId: student ? String(student.id) : '',
        matchType,
        validationError,
      };
    });

    setPhotoItems((prev) => {
      prev.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
      return newItems;
    });
    setFilterTab('all');
  };

  const handleRemoveItem = (id) => {
    setPhotoItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const handleManualStudentChange = (itemId, studentId) => {
    setPhotoItems((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? {
              ...item,
              matchedStudentId: studentId,
              matchType: studentId ? 'manual' : 'manual-cleared',
            }
          : item
      )
    );
  };

  const handleReset = () => {
    photoItems.forEach((item) => {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    });
    setPhotoItems([]);
    setFilterTab('all');
    setUploadError('');
    setUploadResult(null);
    setUploadProgress({ current: 0, total: 0 });
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (folderInputRef.current) folderInputRef.current.value = '';
  };

  const matchedItems = photoItems.filter((item) => !!item.matchedStudentId && !item.validationError);
  const unmatchedItems = photoItems.filter((item) => !item.matchedStudentId || !!item.validationError);

  const visibleItems =
    filterTab === 'matched'
      ? matchedItems
      : filterTab === 'unmatched'
      ? unmatchedItems
      : photoItems;

  const uploadBatchRequest = async (batch) => {
    const formData = new FormData();
    if (school?.id) {
      formData.append('school_id', school.id);
    }

    const mappings = batch.map((item, idx) => ({
      index: idx,
      student_id: Number(item.matchedStudentId),
      photo_number: item.detectedPhotoNo,
    }));
    formData.append('mappings', JSON.stringify(mappings));

    batch.forEach((item) => {
      formData.append('photos', item.file, item.filename);
    });

    return adminApi.bulkImportStudentPhotos(formData);
  };

  const handleUploadPhotos = async () => {
    if (matchedItems.length === 0) {
      setUploadError('No valid matched photos to upload. Rename files to match student Photo No. or assign students manually.');
      return;
    }

    setUploading(true);
    setUploadError('');
    setUploadProgress({ current: 0, total: matchedItems.length });

    const batches = chunkPhotoBatches(matchedItems);
    const updatedStudentIds = new Set();
    const allMatched = [];
    const allFailures = photoItems
      .filter((item) => !!item.validationError)
      .map((item) => ({ filename: item.filename, reason: item.validationError }));

    let processedCount = 0;

    const recordSuccessResponse = (data) => {
      if (Array.isArray(data?.matched)) {
        data.matched.forEach((m) => {
          allMatched.push(m);
          if (m?.student_id) updatedStudentIds.add(m.student_id);
        });
      }
      if (Array.isArray(data?.unmatched)) {
        data.unmatched.forEach((u) => {
          allFailures.push({
            filename: u?.filename || 'Unknown file',
            reason: u?.reason || 'Rejected by server',
          });
        });
      }
    };

    try {
      for (const batch of batches) {
        try {
          const res = await uploadBatchRequest(batch);
          recordSuccessResponse(res.data);
          processedCount += batch.length;
          setUploadProgress({ current: processedCount, total: matchedItems.length });
        } catch (batchErr) {
          if (batch.length > 1) {
            // Retry individually so one problematic photo never drops the rest of the batch
            for (const singleItem of batch) {
              try {
                const singleRes = await uploadBatchRequest([singleItem]);
                recordSuccessResponse(singleRes.data);
              } catch (singleErr) {
                const reason =
                  singleErr.response?.data?.detail ||
                  singleErr.response?.data?.error ||
                  singleErr.message ||
                  'Upload failed';
                allFailures.push({
                  filename: singleItem.filename,
                  reason: Array.isArray(reason) ? reason.join(' ') : String(reason),
                });
              } finally {
                processedCount += 1;
                setUploadProgress({ current: processedCount, total: matchedItems.length });
              }
            }
          } else {
            const reason =
              batchErr.response?.data?.detail ||
              batchErr.response?.data?.error ||
              batchErr.message ||
              'Upload failed';
            allFailures.push({
              filename: batch[0].filename,
              reason: Array.isArray(reason) ? reason.join(' ') : String(reason),
            });
            processedCount += 1;
            setUploadProgress({ current: processedCount, total: matchedItems.length });
          }
        }
      }

      const unmappedCount = photoItems.filter((item) => !item.matchedStudentId && !item.validationError).length;
      setUploadResult({
        updated_count: updatedStudentIds.size,
        matched: allMatched,
        failed_items: allFailures,
        unmatched_skipped: unmappedCount + allFailures.length,
      });
    } catch (err) {
      const msg =
        err.response?.data?.detail ||
        err.response?.data?.error ||
        err.message ||
        'Failed to upload student photos.';
      setUploadError(Array.isArray(msg) ? msg.join(' ') : String(msg));
    } finally {
      if (updatedStudentIds.size > 0) {
        if (onImportComplete) {
          await onImportComplete();
        }
        await loadSchoolStudents();
      }
      setUploading(false);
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
        {/* Header */}
        <div
          style={{
            padding: '1.25rem 1.5rem',
            borderBottom: '1px solid var(--border-color)',
            background: 'linear-gradient(135deg, rgba(var(--primary-rgb, 79, 70, 229), 0.08) 0%, rgba(var(--secondary-rgb, 6, 182, 212), 0.05) 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, var(--primary), var(--accent-secondary, #06b6d4))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                flexShrink: 0,
                boxShadow: '0 4px 12px rgba(var(--primary-rgb, 79, 70, 229), 0.3)',
              }}
            >
              <Images size={22} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.2rem', fontWeight: '700', margin: 0, color: 'var(--text-primary)' }}>
                Bulk Student Photo Import (Match Photo No.)
              </h2>
              <p style={{ fontSize: '0.8rem', margin: '2px 0 0 0', color: 'var(--text-secondary)' }}>
                Upload multiple photos at once — filenames automatically match each student&apos;s Photo No.
              </p>
            </div>
          </div>
          <button
            type="button"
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
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '1.5rem', overflowY: 'auto', flex: 1 }}>
          {uploadResult ? (
            <div
              style={{
                textAlign: 'center',
                padding: '2rem 1.5rem',
                background: 'rgba(16, 185, 129, 0.06)',
                border: '1px solid rgba(16, 185, 129, 0.28)',
                borderRadius: '12px',
              }}
            >
              <div
                style={{
                  width: '62px',
                  height: '62px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 1rem auto',
                  color: '#fff',
                  boxShadow: '0 8px 20px rgba(16, 185, 129, 0.3)',
                }}
              >
                <CheckCircle2 size={34} />
              </div>
              <h3 style={{ fontSize: '1.35rem', fontWeight: '700', color: '#10b981', margin: '0 0 0.4rem 0' }}>
                Photos Assigned Successfully!
              </h3>
              <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', margin: '0 auto 1.5rem auto', maxWidth: '520px' }}>
                Matched and updated profile photos for <strong>{uploadResult.updated_count}</strong> student(s) in {school?.name}.
              </p>

              <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.75rem' }}>
                <div style={{ background: 'var(--bg-card)', padding: '0.75rem 1.25rem', borderRadius: '10px', border: '1px solid var(--border-color)', minWidth: '140px' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Photos Assigned</div>
                  <div style={{ fontSize: '1.45rem', fontWeight: '800', color: '#10b981' }}>{uploadResult.updated_count}</div>
                </div>
                <div style={{ background: 'var(--bg-card)', padding: '0.75rem 1.25rem', borderRadius: '10px', border: '1px solid var(--border-color)', minWidth: '140px' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Unmatched / Failed</div>
                  <div style={{ fontSize: '1.45rem', fontWeight: '800', color: '#f59e0b' }}>{uploadResult.unmatched_skipped}</div>
                </div>
              </div>

              {Array.isArray(uploadResult.failed_items) && uploadResult.failed_items.length > 0 && (
                <div
                  style={{
                    textAlign: 'left',
                    maxWidth: '640px',
                    margin: '0 auto 1.5rem auto',
                    padding: '0.85rem 1rem',
                    borderRadius: '10px',
                    background: 'rgba(245, 158, 11, 0.1)',
                    border: '1px solid rgba(245, 158, 11, 0.35)',
                    fontSize: '0.8rem',
                    color: '#d97706',
                    maxHeight: '150px',
                    overflowY: 'auto',
                  }}
                >
                  <div style={{ fontWeight: '700', marginBottom: '0.35rem' }}>
                    Skipped / Failed Files ({uploadResult.failed_items.length}):
                  </div>
                  {uploadResult.failed_items.map((f, i) => (
                    <div key={i}>
                      <strong>{f.filename}</strong>: {f.reason}
                    </div>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-secondary" onClick={handleReset}>
                  <RefreshCw size={15} /> Import More Photos
                </button>
                {onNavigateToStudents && (
                  <button type="button" className="btn btn-primary" onClick={onNavigateToStudents}>
                    <Eye size={15} /> View Students Roster <ArrowRight size={15} />
                  </button>
                )}
                <button type="button" className="btn btn-secondary" onClick={onClose}>
                  Done
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* How matching works banner */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: 'rgba(var(--primary-rgb, 79, 70, 229), 0.06)',
                  border: '1px dashed rgba(var(--primary-rgb, 79, 70, 229), 0.35)',
                  borderRadius: '12px',
                  padding: '0.9rem 1.15rem',
                  marginBottom: '1.25rem',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                  <Info size={18} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    <strong style={{ color: 'var(--text-primary)' }}>How Photo Matching Works:</strong> Name image files using each student&apos;s{' '}
                    <strong>Photo No.</strong> (e.g., <code>PH-101.jpg</code> or <code>101.png</code>).{' '}
                    <span>
                      ({loadingStudents ? 'Loading students...' : `${studentsWithPhotoNoCount} of ${students.length} students have a Photo No.`})
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => folderInputRef.current?.click()}
                  >
                    <FolderOpen size={14} /> Select Folder
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <UploadCloud size={14} /> Select Images
                  </button>
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                style={{ display: 'none' }}
                onChange={(e) => processSelectedFiles(e.target.files)}
              />
              <input
                ref={folderInputRef}
                type="file"
                accept="image/*"
                multiple
                webkitdirectory=""
                directory=""
                style={{ display: 'none' }}
                onChange={(e) => processSelectedFiles(e.target.files)}
              />

              {photoItems.length === 0 ? (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    processSelectedFiles(e.dataTransfer.files);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    border: `2px dashed ${isDragging ? 'var(--primary)' : 'var(--border-color)'}`,
                    borderRadius: '14px',
                    padding: '2.75rem 1.5rem',
                    textAlign: 'center',
                    cursor: 'pointer',
                    background: isDragging ? 'rgba(var(--primary-rgb, 79, 70, 229), 0.08)' : 'rgba(255, 255, 255, 0.02)',
                    transition: 'all 0.2s ease',
                  }}
                >
                  <div
                    style={{
                      width: '56px',
                      height: '56px',
                      borderRadius: '50%',
                      background: 'rgba(var(--primary-rgb, 79, 70, 229), 0.14)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 1rem auto',
                      color: 'var(--primary)',
                    }}
                  >
                    <Images size={28} />
                  </div>
                  <h4 style={{ fontSize: '1.05rem', fontWeight: '700', margin: '0 0 0.35rem 0', color: 'var(--text-primary)' }}>
                    Drop all student photos here at once
                  </h4>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0 0 0.75rem 0' }}>
                    or click to select multiple JPG, PNG, or WEBP student portrait images
                  </p>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Example: <code>101.jpg</code> matches Photo No. <code>101</code> • <code>PH-205.png</code> matches Photo No. <code>PH-205</code>
                  </div>
                </div>
              ) : (
                <div>
                  {/* Stats & Filter Tabs */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '0.75rem',
                      marginBottom: '1rem',
                    }}
                  >
                    <div className="view-toggle">
                      <button
                        type="button"
                        className={`view-toggle-btn ${filterTab === 'all' ? 'active' : ''}`}
                        onClick={() => setFilterTab('all')}
                      >
                        All ({photoItems.length})
                      </button>
                      <button
                        type="button"
                        className={`view-toggle-btn ${filterTab === 'matched' ? 'active' : ''}`}
                        onClick={() => setFilterTab('matched')}
                      >
                        <UserCheck size={14} /> Matched ({matchedItems.length})
                      </button>
                      <button
                        type="button"
                        className={`view-toggle-btn ${filterTab === 'unmatched' ? 'active' : ''}`}
                        onClick={() => setFilterTab('unmatched')}
                      >
                        <UserX size={14} /> Unmatched ({unmatchedItems.length})
                      </button>
                    </div>

                    <button type="button" className="btn btn-secondary btn-sm" onClick={handleReset} disabled={uploading}>
                      <RefreshCw size={13} /> Clear & Choose Again
                    </button>
                  </div>

                  {/* Preview Match List */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 275px), 1fr))',
                      gap: '0.75rem',
                      maxHeight: '380px',
                      overflowY: 'auto',
                      paddingRight: '0.25rem',
                    }}
                  >
                    {visibleItems.map((item) => {
                      const matchedStudent = item.matchedStudentId
                        ? studentsById.get(item.matchedStudentId)
                        : null;
                      return (
                        <div
                          key={item.id}
                          style={{
                            display: 'flex',
                            gap: '0.75rem',
                            padding: '0.7rem',
                            borderRadius: '10px',
                            background: 'var(--bg-card)',
                            border: `1px solid ${
                              item.validationError
                                ? 'rgba(244, 63, 94, 0.5)'
                                : matchedStudent
                                ? 'rgba(16, 185, 129, 0.45)'
                                : 'rgba(245, 158, 11, 0.4)'
                            }`,
                            alignItems: 'flex-start',
                            position: 'relative',
                          }}
                        >
                          <img
                            src={item.previewUrl}
                            alt={item.filename}
                            style={{
                              width: '50px',
                              height: '60px',
                              borderRadius: '8px',
                              objectFit: 'cover',
                              flexShrink: 0,
                              border: '1px solid var(--border-color)',
                            }}
                          />

                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div
                              style={{
                                fontSize: '0.76rem',
                                fontWeight: '700',
                                color: 'var(--text-primary)',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                paddingRight: '1.25rem',
                              }}
                              title={item.filename}
                            >
                              {item.filename}
                            </div>

                            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                              File Photo No: <code style={{ fontWeight: '700' }}>{item.detectedPhotoNo || 'N/A'}</code>
                            </div>

                            {item.validationError ? (
                              <div
                                style={{
                                  marginTop: '0.35rem',
                                  padding: '0.3rem 0.45rem',
                                  borderRadius: '6px',
                                  background: 'rgba(244, 63, 94, 0.12)',
                                  fontSize: '0.7rem',
                                  color: '#fb7185',
                                  fontWeight: '600',
                                }}
                              >
                                ✕ {item.validationError}
                              </div>
                            ) : matchedStudent ? (
                              <div
                                style={{
                                  marginTop: '0.35rem',
                                  padding: '0.3rem 0.45rem',
                                  borderRadius: '6px',
                                  background: 'rgba(16, 185, 129, 0.12)',
                                  fontSize: '0.72rem',
                                  color: '#10b981',
                                  fontWeight: '600',
                                }}
                              >
                                ✓ {matchedStudent.full_name}
                                <div style={{ fontSize: '0.66rem', color: 'var(--text-secondary)', fontWeight: '500' }}>
                                  {matchedStudent.class_name || 'Class'}{matchedStudent.section_name ? ` - ${matchedStudent.section_name}` : ''} • Adm: {matchedStudent.admission_number}
                                </div>
                              </div>
                            ) : (
                              <div style={{ marginTop: '0.35rem' }}>
                                <select
                                  className="form-control"
                                  value={item.matchedStudentId}
                                  onChange={(e) => handleManualStudentChange(item.id, e.target.value)}
                                  style={{ padding: '0.25rem 0.45rem', fontSize: '0.72rem', minHeight: '30px' }}
                                >
                                  <option value="">Unmatched — Pick student...</option>
                                  {students.map((s) => (
                                    <option key={s.id} value={s.id}>
                                      {s.full_name} ({s.photo_number ? `Photo: ${s.photo_number}` : s.admission_number})
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRemoveItem(item.id)}
                            title="Remove file"
                            style={{
                              position: 'absolute',
                              top: '6px',
                              right: '6px',
                              color: 'var(--text-muted)',
                              background: 'transparent',
                              border: 'none',
                              cursor: 'pointer',
                              padding: '2px',
                            }}
                          >
                            <X size={14} />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {uploading && (
                    <div
                      style={{
                        marginTop: '1rem',
                        padding: '0.75rem 1rem',
                        borderRadius: '10px',
                        background: 'rgba(var(--primary-rgb, 79, 70, 229), 0.1)',
                        fontSize: '0.82rem',
                        color: 'var(--text-primary)',
                        fontWeight: '600',
                      }}
                    >
                      Uploading &amp; matching photos... ({uploadProgress.current} / {uploadProgress.total})
                    </div>
                  )}
                </div>
              )}

              {uploadError && (
                <div
                  style={{
                    marginTop: '1rem',
                    padding: '0.75rem 1rem',
                    borderRadius: '10px',
                    background: 'rgba(244, 63, 94, 0.14)',
                    border: '1px solid rgba(244, 63, 94, 0.35)',
                    color: '#fb7185',
                    fontSize: '0.84rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                  }}
                >
                  <AlertCircle size={16} style={{ flexShrink: 0 }} />
                  <span>{uploadError}</span>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        {!uploadResult && (
          <div className="modal-footer" style={{ background: 'transparent' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={uploading}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleUploadPhotos}
              disabled={uploading || matchedItems.length === 0}
            >
              {uploading
                ? `Uploading (${uploadProgress.current}/${uploadProgress.total})...`
                : `Assign Matched Photos (${matchedItems.length})`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default BulkPhotoImportModal;

