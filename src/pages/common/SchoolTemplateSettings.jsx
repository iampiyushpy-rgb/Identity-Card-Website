import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { adminApi } from '../../api/adminApi';
import { schoolApi } from '../../api/schoolApi';
import { idcardApi, pickSchoolTemplate } from '../../api/idcardApi';
import { TemplateCardRenderer } from '../../components/TemplateCardRenderer';
import {
  STUDENT_FIELD_OPTIONS,
  detectSvgTemplateFields,
} from '../../utils/svgTemplateParser';
import {
  ArrowLeft,
  Upload,
  Sparkles,
  CheckCircle2,
  Trash2,
  Plus,
  Image as ImageIcon,
  Save,
  RefreshCw,
  UserCheck,
  AlertCircle,
  ScanSearch,
} from 'lucide-react';

const EMPTY_SIDE_MAPPING = {
  aspectRatio: 0.6538,
  photoBox: null,
  fields: [],
};

const makeDefaultMappings = () => ({
  front: { ...EMPTY_SIDE_MAPPING, fields: [] },
  back: { ...EMPTY_SIDE_MAPPING, fields: [] },
});

export const SchoolTemplateSettings = () => {
  const { id: paramSchoolId } = useParams();
  const navigate = useNavigate();
  const { user, role } = useAuth();

  const effectiveSchoolId = paramSchoolId || user?.school || '';

  const [school, setSchool] = useState(null);
  const [students, setStudents] = useState([]);
  const [previewStudentId, setPreviewStudentId] = useState('');
  const [activeSide, setActiveSide] = useState('front');
  const [loading, setLoading] = useState(true);
  const [detecting, setDetecting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  // Saved DB template record (if school already has one)
  const [existingTemplate, setExistingTemplate] = useState(null);

  // Draft files & SVG contents for each side
  const [sideFiles, setSideFiles] = useState({ front: null, back: null });
  const [sidePreviewUrls, setSidePreviewUrls] = useState({ front: '', back: '' });
  const [sideSvgContents, setSideSvgContents] = useState({ front: '', back: '' });
  const [clearedSides, setClearedSides] = useState({ front: false, back: false });
  const [fieldMappings, setFieldMappings] = useState(makeDefaultMappings);
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [newFieldKey, setNewFieldKey] = useState('full_name');
  const [detectedSummary, setDetectedSummary] = useState({ front: '', back: '' });

  const frontInputRef = useRef(null);
  const backInputRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    const loadInitial = async () => {
      try {
        setLoading(true);
        setErrorMsg('');

        let schoolData = null;
        let studentList = [];

        if (role === 'admin' && effectiveSchoolId) {
          const [schRes, stuRes] = await Promise.all([
            adminApi.getSchool(effectiveSchoolId).catch(() => ({ data: null })),
            adminApi.getSchoolStudents(effectiveSchoolId).catch(() => ({ data: [] })),
          ]);
          schoolData = schRes?.data || null;
          studentList = Array.isArray(stuRes?.data)
            ? stuRes.data
            : stuRes?.data?.results || [];
        } else {
          const [profRes, stuRes] = await Promise.all([
            schoolApi.getSchoolProfile().catch(() => ({ data: null })),
            schoolApi.getStudents().catch(() => ({ data: [] })),
          ]);
          schoolData = profRes?.data?.school || null;
          studentList = Array.isArray(stuRes?.data)
            ? stuRes.data
            : stuRes?.data?.results || [];
        }

        const tplParams = effectiveSchoolId ? { school_id: effectiveSchoolId } : {};
        const tplRes = await idcardApi.getTemplates(tplParams).catch(() => ({ data: [] }));
        const matched = pickSchoolTemplate(tplRes?.data, effectiveSchoolId || schoolData?.id);

        if (cancelled) return;

        setSchool(schoolData);
        setStudents(studentList);

        const defaultStudent =
          studentList.find((s) => Boolean(s.photo)) || studentList[0] || null;
        if (defaultStudent) {
          setPreviewStudentId(String(defaultStudent.id));
        }

        if (matched) {
          setExistingTemplate(matched);
          setSidePreviewUrls({
            front: matched.front_template || '',
            back: matched.back_template || '',
          });
          setSideSvgContents({
            front: matched.front_svg_content || '',
            back: matched.back_svg_content || '',
          });
          setFieldMappings({
            front: {
              ...EMPTY_SIDE_MAPPING,
              ...(matched.field_mappings?.front || {}),
              fields: Array.isArray(matched.field_mappings?.front?.fields)
                ? matched.field_mappings.front.fields
                : [],
            },
            back: {
              ...EMPTY_SIDE_MAPPING,
              ...(matched.field_mappings?.back || {}),
              fields: Array.isArray(matched.field_mappings?.back?.fields)
                ? matched.field_mappings.back.fields
                : [],
            },
          });
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg('Failed to load school template configuration.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadInitial();
    return () => {
      cancelled = true;
    };
  }, [effectiveSchoolId, role]);

  const previewStudent =
    students.find((s) => String(s.id) === String(previewStudentId)) ||
    students[0] || {
      first_name: 'Anshika',
      last_name: 'Kumari',
      full_name: 'Anshika Kumari',
      class_name: 'Class 10',
      section_name: 'A',
      roll_number: '1',
      admission_number: 'ADM-2026-001',
      father_name: 'Rajesh Kumar',
      mother_name: 'Sunita Devi',
      dob: '2012-05-14',
      blood_group: 'O+',
      emergency_contact: '9876543210',
      address: 'Gopaldih, Giridih',
      session_name: '2025-2026',
    };

  const readImageAspectRatio = (file) =>
    new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const ratio = img.naturalHeight ? Number((img.naturalWidth / img.naturalHeight).toFixed(4)) : 0.6538;
        URL.revokeObjectURL(url);
        resolve(ratio);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(0.6538);
      };
      img.src = url;
    });

  const runDetectionForFile = async (side, file) => {
    const lowerName = (file.name || '').toLowerCase();
    const isSvg = lowerName.endsWith('.svg') || (file.type || '').includes('svg');

    if (isSvg) {
      const rawText = await file.text();
      const svgMeta = detectSvgTemplateFields(rawText);
      let finalMeta = svgMeta;

      // Also ask backend detector if SVG DOM yielded nothing
      if (!svgMeta.fields?.length && !svgMeta.tokenCount && !svgMeta.photoBox) {
        const fd = new FormData();
        fd.append('file', file);
        const res = await idcardApi.detectFields(fd).catch(() => null);
        if (res?.data) {
          finalMeta = { ...svgMeta, ...res.data };
        }
      }

      setSideSvgContents((prev) => ({ ...prev, [side]: finalMeta.svgContent || rawText }));
      setFieldMappings((prev) => ({
        ...prev,
        [side]: {
          aspectRatio: finalMeta.aspectRatio || 0.6538,
          photoBox: finalMeta.photoBox || null,
          fields: finalMeta.fields || [],
        },
      }));

      const parts = [];
      if (finalMeta.fields?.length) parts.push(`${finalMeta.fields.length} label field(s)`);
      if (finalMeta.tokenCount) parts.push(`${finalMeta.tokenCount} SVG placeholder token(s)`);
      if (finalMeta.photoBox) parts.push('Photo Box');
      setDetectedSummary((prev) => ({
        ...prev,
        [side]: parts.length
          ? `Detected ${parts.join(' + ')}`
          : 'SVG loaded. Add or drag fields on the preview to map custom text slots.',
      }));
      return;
    }

    // Raster image (PNG, JPG, WEBP)
    const [browserAspect, detectRes] = await Promise.all([
      readImageAspectRatio(file),
      (() => {
        const fd = new FormData();
        fd.append('file', file);
        return idcardApi.detectFields(fd).catch(() => null);
      })(),
    ]);

    const detected = detectRes?.data || {};
    const fields = Array.isArray(detected.fields) ? detected.fields : [];
    const photoBox = detected.photoBox || null;
    const aspectRatio = Number(detected.aspectRatio) || browserAspect || 0.6538;

    setSideSvgContents((prev) => ({ ...prev, [side]: '' }));
    setFieldMappings((prev) => ({
      ...prev,
      [side]: {
        aspectRatio,
        photoBox,
        fields,
      },
    }));

    const summaryParts = [];
    if (fields.length) summaryParts.push(`${fields.length} field(s)`);
    if (photoBox) summaryParts.push('Photo Box');
    setDetectedSummary((prev) => ({
      ...prev,
      [side]: summaryParts.length
        ? `Auto-detected ${summaryParts.join(' + ')} and filled with student data`
        : 'Template uploaded. No text labels detected automatically—use "+ Add Field" or "Add Photo Box" below.',
    }));
  };

  const handleTemplateSelect = async (side, event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = '';

    const ext = (file.name || '').toLowerCase();
    const isValid =
      ext.endsWith('.svg') ||
      file.type.startsWith('image/') ||
      ['.png', '.jpg', '.jpeg', '.webp'].some((s) => ext.endsWith(s));

    if (!isValid) {
      setErrorMsg('Please select a valid SVG, PNG, JPG, JPEG, or WEBP template file.');
      return;
    }

    setErrorMsg('');
    setStatusMsg('');
    setActiveSide(side);
    setDetecting(true);

    const objectUrl = URL.createObjectURL(file);
    setSideFiles((prev) => ({ ...prev, [side]: file }));
    setSidePreviewUrls((prev) => ({ ...prev, [side]: objectUrl }));
    setClearedSides((prev) => ({ ...prev, [side]: false }));

    try {
      await runDetectionForFile(side, file);
    } catch {
      setErrorMsg('Could not analyze fields from this template file.');
    } finally {
      setDetecting(false);
    }
  };

  const handleClearSide = (side) => {
    setSideFiles((prev) => ({ ...prev, [side]: null }));
    setSidePreviewUrls((prev) => ({ ...prev, [side]: '' }));
    setSideSvgContents((prev) => ({ ...prev, [side]: '' }));
    setClearedSides((prev) => ({ ...prev, [side]: true }));
    setFieldMappings((prev) => ({
      ...prev,
      [side]: { ...EMPTY_SIDE_MAPPING, fields: [] },
    }));
    setDetectedSummary((prev) => ({ ...prev, [side]: '' }));
    setSelectedItemId(null);
  };

  const updateCurrentSide = (updater) => {
    setFieldMappings((prev) => ({
      ...prev,
      [activeSide]: updater(prev[activeSide] || EMPTY_SIDE_MAPPING),
    }));
  };

  const handleUpdateField = (fieldId, patch) => {
    updateCurrentSide((sideMap) => ({
      ...sideMap,
      fields: sideMap.fields.map((f) => (f.id === fieldId ? { ...f, ...patch } : f)),
    }));
  };

  const handleDeleteField = (fieldId) => {
    updateCurrentSide((sideMap) => ({
      ...sideMap,
      fields: sideMap.fields.filter((f) => f.id !== fieldId),
    }));
    if (selectedItemId === fieldId) setSelectedItemId(null);
  };

  const handleAddField = () => {
    const opt = STUDENT_FIELD_OPTIONS.find((o) => o.key === newFieldKey) || STUDENT_FIELD_OPTIONS[0];
    updateCurrentSide((sideMap) => {
      const idx = sideMap.fields.length;
      const newField = {
        id: `field_${opt.key}_${Date.now()}`,
        fieldKey: opt.key,
        label: opt.label,
        xPct: 26,
        yPct: Math.min(86, 52 + (idx % 6) * 6),
        maxWidthPct: 64,
        fontSizePct: 2.9,
        color: '#111827',
        fontWeight: 700,
        align: 'left',
      };
      setSelectedItemId(newField.id);
      return {
        ...sideMap,
        fields: [...sideMap.fields, newField],
      };
    });
  };

  const handleTogglePhotoBox = () => {
    updateCurrentSide((sideMap) => {
      if (sideMap.photoBox) {
        if (selectedItemId === 'photoBox') setSelectedItemId(null);
        return { ...sideMap, photoBox: null };
      }
      setSelectedItemId('photoBox');
      return {
        ...sideMap,
        photoBox: {
          xPct: 32,
          yPct: 26,
          widthPct: 35,
          heightPct: 26,
          borderRadius: 4,
        },
      };
    });
  };

  const handleUpdatePhotoBox = (patch) => {
    updateCurrentSide((sideMap) => ({
      ...sideMap,
      photoBox: sideMap.photoBox ? { ...sideMap.photoBox, ...patch } : null,
    }));
  };

  const handleSaveTemplate = async () => {
    try {
      setSaving(true);
      setErrorMsg('');
      setStatusMsg('');

      const frontHasTemplate = Boolean(sideFiles.front || sidePreviewUrls.front || sideSvgContents.front);
      const backHasTemplate = Boolean(sideFiles.back || sidePreviewUrls.back || sideSvgContents.back);

      if (!frontHasTemplate && !backHasTemplate && existingTemplate?.id) {
        await idcardApi.deleteTemplate(existingTemplate.id);
        setExistingTemplate(null);
        setStatusMsg('Custom template removed. Students will now use the default ID card layout.');
        return;
      }

      if (!frontHasTemplate && !backHasTemplate) {
        setErrorMsg('Please upload at least a Front ID card template before saving.');
        return;
      }

      const targetSchoolId = effectiveSchoolId || school?.id;
      const frontRatio = fieldMappings.front?.aspectRatio || 0.6538;
      const inferredLayout = frontRatio > 1.05 ? 'horizontal' : 'vertical';

      const formData = new FormData();
      if (role === 'admin' && targetSchoolId) {
        formData.append('school_id', String(targetSchoolId));
      }
      formData.append('name', `${school?.name || 'School'} Custom Template`);
      formData.append('layout', inferredLayout);
      formData.append('is_default', 'true');
      formData.append('field_mappings', JSON.stringify(fieldMappings));
      formData.append('front_svg_content', sideSvgContents.front || '');
      formData.append('back_svg_content', sideSvgContents.back || '');

      if (sideFiles.front) {
        formData.append('front_template', sideFiles.front);
      } else if (clearedSides.front) {
        formData.append('clear_front_template', 'true');
      }

      if (sideFiles.back) {
        formData.append('back_template', sideFiles.back);
      } else if (clearedSides.back) {
        formData.append('clear_back_template', 'true');
      }

      const res = existingTemplate?.id
        ? await idcardApi.updateTemplate(existingTemplate.id, formData)
        : await idcardApi.createTemplate(formData);

      setExistingTemplate(res.data);
      setSideFiles({ front: null, back: null });
      setClearedSides({ front: false, back: false });
      setSidePreviewUrls({
        front: res.data.front_template || '',
        back: res.data.back_template || '',
      });
      setStatusMsg('Template saved! Every student ID card preview for this school will now auto-fill using this template.');
    } catch (err) {
      setErrorMsg(
        err.response?.data?.detail ||
          err.response?.data?.error ||
          'Failed to save school ID card template.'
      );
    } finally {
      setSaving(false);
    }
  };

  const currentMap = fieldMappings[activeSide] || EMPTY_SIDE_MAPPING;
  const currentFields = currentMap.fields || [];
  const selectedField = currentFields.find((f) => f.id === selectedItemId) || null;
  const hasCurrentTemplate = Boolean(
    sidePreviewUrls[activeSide] || sideSvgContents[activeSide]
  );

  const handleGoBack = () => {
    if (role === 'admin' && effectiveSchoolId) {
      navigate(`/admin/schools/${effectiveSchoolId}/students`);
    } else {
      navigate('/school/students');
    }
  };

  if (loading) {
    return (
      <div className="glass-card" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
        Loading school ID card template setup...
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Header */}
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleGoBack}
            style={{ marginBottom: '0.6rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
          >
            <ArrowLeft size={15} /> Back to Students
          </button>
          <h1 className="page-title" style={{ marginBottom: '0.2rem' }}>
            {school?.name ? `${school.name} — ID Card Template` : 'School ID Card Template'}
          </h1>
          <p className="page-subtitle" style={{ margin: 0 }}>
            Upload an SVG, PNG, JPG, or WEBP ID card design. Printed fields and photo box are automatically detected and filled with student details.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={handleSaveTemplate}
          disabled={saving || detecting}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', alignSelf: 'flex-start' }}
        >
          {saving ? <RefreshCw size={16} className="spin-icon" /> : <Save size={16} />}
          <span>{saving ? 'Saving Template...' : 'Save & Apply Template'}</span>
        </button>
      </div>

      {errorMsg && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            padding: '0.8rem 1rem',
            borderRadius: '10px',
            background: 'rgba(244, 63, 94, 0.12)',
            border: '1px solid rgba(244, 63, 94, 0.3)',
            color: '#e11d48',
            fontSize: '0.85rem',
            fontWeight: 600,
          }}
        >
          <AlertCircle size={18} style={{ flexShrink: 0 }} />
          <span>{errorMsg}</span>
        </div>
      )}

      {statusMsg && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            padding: '0.8rem 1rem',
            borderRadius: '10px',
            background: 'rgba(16, 185, 129, 0.12)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            color: '#059669',
            fontSize: '0.85rem',
            fontWeight: 600,
          }}
        >
          <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Main Split Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
          gap: '1.25rem',
          alignItems: 'start',
        }}
      >
        {/* Left: Upload & Auto-Detected Field Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Upload Cards */}
          <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Upload size={18} style={{ color: 'var(--primary)' }} /> Upload School Template
              </h3>
              <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                SVG, PNG, JPG, WEBP
              </span>
            </div>

            <input
              ref={frontInputRef}
              type="file"
              accept=".svg,image/svg+xml,image/png,image/jpeg,image/webp,image/*"
              onChange={(e) => handleTemplateSelect('front', e)}
              style={{ display: 'none' }}
            />
            <input
              ref={backInputRef}
              type="file"
              accept=".svg,image/svg+xml,image/png,image/jpeg,image/webp,image/*"
              onChange={(e) => handleTemplateSelect('back', e)}
              style={{ display: 'none' }}
            />

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '0.75rem' }}>
              {/* Front Side Upload Box */}
              <div
                style={{
                  border: `1.5px dashed ${activeSide === 'front' ? 'var(--primary)' : 'var(--border-color)'}`,
                  borderRadius: '12px',
                  padding: '0.9rem',
                  background: 'var(--bg-glass)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.55rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-primary)' }}>Front Side</span>
                  {(sidePreviewUrls.front || sideSvgContents.front) && (
                    <button
                      type="button"
                      onClick={() => handleClearSide('front')}
                      style={{ fontSize: '0.72rem', fontWeight: 600, color: '#e11d48', cursor: 'pointer' }}
                    >
                      Remove
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={detecting}
                  onClick={() => frontInputRef.current?.click()}
                  style={{ width: '100%', justifyContent: 'center', gap: '0.4rem' }}
                >
                  <Upload size={14} />
                  <span>{sidePreviewUrls.front || sideSvgContents.front ? 'Replace Front Template' : 'Upload Front Template'}</span>
                </button>
                {detectedSummary.front && (
                  <div style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 600, display: 'flex', alignItems: 'flex-start', gap: '0.3rem' }}>
                    <Sparkles size={13} style={{ flexShrink: 0, marginTop: '2px' }} />
                    <span>{detectedSummary.front}</span>
                  </div>
                )}
              </div>

              {/* Back Side Upload Box */}
              <div
                style={{
                  border: `1.5px dashed ${activeSide === 'back' ? 'var(--primary)' : 'var(--border-color)'}`,
                  borderRadius: '12px',
                  padding: '0.9rem',
                  background: 'var(--bg-glass)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.55rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-primary)' }}>Back Side (Optional)</span>
                  {(sidePreviewUrls.back || sideSvgContents.back) && (
                    <button
                      type="button"
                      onClick={() => handleClearSide('back')}
                      style={{ fontSize: '0.72rem', fontWeight: 600, color: '#e11d48', cursor: 'pointer' }}
                    >
                      Remove
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={detecting}
                  onClick={() => backInputRef.current?.click()}
                  style={{ width: '100%', justifyContent: 'center', gap: '0.4rem' }}
                >
                  <Upload size={14} />
                  <span>{sidePreviewUrls.back || sideSvgContents.back ? 'Replace Back Template' : 'Upload Back Template'}</span>
                </button>
                {detectedSummary.back && (
                  <div style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 600, display: 'flex', alignItems: 'flex-start', gap: '0.3rem' }}>
                    <Sparkles size={13} style={{ flexShrink: 0, marginTop: '2px' }} />
                    <span>{detectedSummary.back}</span>
                  </div>
                )}
              </div>
            </div>

            {detecting && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.82rem', fontWeight: 600, color: 'var(--primary)' }}>
                <ScanSearch size={16} className="spin-icon" />
                <span>Scanning template labels & photo box automatically...</span>
              </div>
            )}
          </div>

          {/* Detected & Adjustable Fields Panel */}
          <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 700 }}>
                {activeSide === 'front' ? 'Front Side' : 'Back Side'} Fields ({currentFields.length})
              </h3>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleTogglePhotoBox}
                disabled={!hasCurrentTemplate}
                style={{ fontSize: '0.76rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
              >
                <ImageIcon size={14} />
                <span>{currentMap.photoBox ? 'Remove Photo Box' : 'Add Photo Box'}</span>
              </button>
            </div>

            <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
              Drag any value or photo box directly on the preview card to fine-tune position.
            </div>

            {/* Add Student Field Row */}
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <select
                value={newFieldKey}
                onChange={(e) => setNewFieldKey(e.target.value)}
                disabled={!hasCurrentTemplate}
                style={{ flex: '1 1 170px', padding: '0.45rem 0.7rem', fontSize: '0.82rem' }}
              >
                {STUDENT_FIELD_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleAddField}
                disabled={!hasCurrentTemplate}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
              >
                <Plus size={14} /> Add Field
              </button>
            </div>

            {/* Field Pills */}
            {currentFields.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', maxHeight: '260px', overflowY: 'auto' }}>
                {currentFields.map((field) => {
                  const isSelected = selectedItemId === field.id;
                  return (
                    <div
                      key={field.id}
                      onClick={() => setSelectedItemId(field.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                        padding: '0.45rem 0.65rem',
                        borderRadius: '8px',
                        border: `1px solid ${isSelected ? 'var(--primary)' : 'var(--border-color)'}`,
                        background: isSelected ? 'var(--primary-light)' : 'var(--bg-glass)',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                          {field.label}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                          X: {field.xPct}% • Y: {field.yPct}% • Size: {field.fontSizePct}%
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteField(field.id);
                        }}
                        title="Remove Field"
                        style={{ color: '#e11d48', padding: '4px' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Selected Field Typography Controls */}
            {selectedField && (
              <div
                style={{
                  borderTop: '1px solid var(--border-color)',
                  paddingTop: '0.75rem',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                  gap: '0.6rem',
                }}
              >
                <div>
                  <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '2px' }}>
                    Font Size ({selectedField.fontSizePct}%)
                  </label>
                  <input
                    type="range"
                    min="1.8"
                    max="6"
                    step="0.1"
                    value={selectedField.fontSizePct || 2.8}
                    onChange={(e) => handleUpdateField(selectedField.id, { fontSizePct: Number(e.target.value) })}
                    style={{ width: '100%', padding: 0 }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '2px' }}>
                    Max Width ({selectedField.maxWidthPct || 65}%)
                  </label>
                  <input
                    type="range"
                    min="12"
                    max="90"
                    step="1"
                    value={selectedField.maxWidthPct || 65}
                    onChange={(e) => handleUpdateField(selectedField.id, { maxWidthPct: Number(e.target.value) })}
                    style={{ width: '100%', padding: 0 }}
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '2px' }}>
                      Ink Color
                    </label>
                    <input
                      type="color"
                      value={selectedField.color?.startsWith('#') ? selectedField.color : '#111827'}
                      onChange={(e) => handleUpdateField(selectedField.id, { color: e.target.value })}
                      style={{ width: '38px', height: '30px', padding: '2px' }}
                    />
                  </div>
                  <button
                    type="button"
                    className={`btn btn-sm ${(selectedField.fontWeight || 700) >= 700 ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() =>
                      handleUpdateField(selectedField.id, {
                        fontWeight: (selectedField.fontWeight || 700) >= 700 ? 500 : 700,
                      })
                    }
                    style={{ marginTop: '14px' }}
                  >
                    Bold
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Live Auto-Filled Preview Stage */}
        <div className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'center' }}>
          <div style={{ width: '100%', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.6rem' }}>
            <div style={{ display: 'inline-flex', gap: '0.35rem', background: 'var(--bg-glass)', padding: '3px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
              <button
                type="button"
                className={`id-card-pill ${activeSide === 'front' ? 'active' : ''}`}
                onClick={() => {
                  setActiveSide('front');
                  setSelectedItemId(null);
                }}
              >
                Front Side
              </button>
              <button
                type="button"
                className={`id-card-pill ${activeSide === 'back' ? 'active' : ''}`}
                onClick={() => {
                  setActiveSide('back');
                  setSelectedItemId(null);
                }}
              >
                Back Side
              </button>
            </div>

            {students.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flex: '1 1 200px', maxWidth: '280px' }}>
                <UserCheck size={15} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                <select
                  value={previewStudentId}
                  onChange={(e) => setPreviewStudentId(e.target.value)}
                  style={{ width: '100%', padding: '0.38rem 0.65rem', fontSize: '0.8rem' }}
                  title="Preview filled template with a student"
                >
                  {students.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.full_name || st.first_name} ({st.class_name || 'Student'}{st.roll_number ? ` • #${st.roll_number}` : ''})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {hasCurrentTemplate ? (
            <div style={{ padding: '0.75rem 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.65rem' }}>
              <TemplateCardRenderer
                side={activeSide}
                student={previewStudent}
                school={school}
                width={340}
                overrideMapping={currentMap}
                overrideBackgroundUrl={sidePreviewUrls[activeSide]}
                overrideSvgContent={sideSvgContents[activeSide]}
                showPlaceholders
                interactive
                selectedId={selectedItemId}
                onSelectItem={setSelectedItemId}
                onUpdateField={handleUpdateField}
                onUpdatePhotoBox={handleUpdatePhotoBox}
              />
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                Showing live preview filled with <strong>{previewStudent.full_name || previewStudent.first_name}</strong>
              </div>
            </div>
          ) : (
            <div
              onClick={() => (activeSide === 'front' ? frontInputRef.current?.click() : backInputRef.current?.click())}
              style={{
                width: '100%',
                minHeight: '360px',
                borderRadius: '14px',
                border: '2px dashed var(--border-color)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.65rem',
                padding: '2rem',
                textAlign: 'center',
                cursor: 'pointer',
                color: 'var(--text-secondary)',
              }}
            >
              <Upload size={34} style={{ color: 'var(--primary)' }} />
              <div style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--text-primary)' }}>
                No {activeSide} template uploaded yet
              </div>
              <div style={{ fontSize: '0.8rem', maxWidth: '320px' }}>
                Click here to upload an SVG, PNG, JPG, or WEBP template for {school?.name || 'this school'}. Detected fields will fill automatically.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SchoolTemplateSettings;

