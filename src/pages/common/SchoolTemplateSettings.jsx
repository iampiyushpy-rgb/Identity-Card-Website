import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { adminApi } from '../../api/adminApi';
import { schoolApi } from '../../api/schoolApi';
import { idcardApi, pickSchoolTemplate, pickSampleTemplates } from '../../api/idcardApi';
import { TemplateCardRenderer } from '../../components/TemplateCardRenderer';
import { NavbarProfileBadge } from '../../components/NavbarProfileBadge';
import {
  STUDENT_FIELD_OPTIONS,
  TEACHER_FIELD_OPTIONS,
  ID_CARD_FONT_OPTIONS,
  detectSvgTemplateFields,
  loadCustomSystemFonts,
  saveCustomSystemFonts,
  ensureCustomFontsLoaded,
} from '../../utils/svgTemplateParser';
import {
  ArrowLeft,
  Upload,
  FolderUp,
  Layers,
  Sparkles,
  CheckCircle2,
  Check,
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

const CR80_LONG_SIDE_PT = 243;

const pctToPt = (pct, totalPt, decimals = 1) => {
  const raw = ((Number(pct) || 0) / 100) * totalPt;
  const factor = 10 ** decimals;
  return Math.round(raw * factor) / factor;
};

const ptToPct = (pt, totalPt) => Number((((Number(pt) || 0) / totalPt) * 100).toFixed(3));

const FontPtInput = ({ value, onCommit, style }) => {
  const [draft, setDraft] = useState(String(value));
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!editing) {
      setDraft(String(value));
    }
  }, [value, editing]);

  return (
    <input
      type="number"
      min="3"
      max="24"
      step="0.5"
      value={editing ? draft : value}
      onFocus={() => {
        setEditing(true);
        setDraft(String(value));
      }}
      onChange={(e) => {
        const raw = e.target.value;
        setDraft(raw);
        const parsed = parseFloat(raw);
        if (!Number.isNaN(parsed) && parsed >= 3 && parsed <= 24) {
          onCommit(parsed);
        }
      }}
      onBlur={() => {
        setEditing(false);
        const parsed = parseFloat(draft);
        if (!Number.isNaN(parsed) && parsed >= 3 && parsed <= 24) {
          onCommit(parsed);
        } else {
          setDraft(String(value));
        }
      }}
      style={style}
    />
  );
};

const QUICK_INK_COLORS = ['#ffffff', '#111827', '#1e3a8a', '#991b1b', '#047857'];

const makeDefaultMappings = () => ({
  front: { ...EMPTY_SIDE_MAPPING, fields: [] },
  back: { ...EMPTY_SIDE_MAPPING, fields: [] },
});

export const SchoolTemplateSettings = ({ targetType: propTargetType = null }) => {
  const { id: paramSchoolId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, role } = useAuth();

  const effectiveTarget =
    propTargetType || (searchParams.get('target') === 'teacher' ? 'teacher' : 'student');
  const requestedPersonId = searchParams.get('personId') || searchParams.get('studentId') || '';
  const isTeacherMode = effectiveTarget === 'teacher';
  const fieldOptions = isTeacherMode ? TEACHER_FIELD_OPTIONS : STUDENT_FIELD_OPTIONS;
  const effectiveSchoolId = paramSchoolId || user?.school_id || user?.school || '';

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
  const [sampleTemplates, setSampleTemplates] = useState([]);
  const [selectedSamples, setSelectedSamples] = useState({ front: null, back: null });
  const [uploadingSamples, setUploadingSamples] = useState(false);
  const [sampleUploadProgress, setSampleUploadProgress] = useState({ current: 0, total: 0 });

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
  const sampleFolderInputRef = useRef(null);
  const sampleFilesInputRef = useRef(null);
  const previewStageRef = useRef(null);
  const customFontFileRef = useRef(null);
  const [previewStageWidth, setPreviewStageWidth] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight : 900
  );
  const [customFonts, setCustomFonts] = useState(() => loadCustomSystemFonts());
  const [showAddFontBox, setShowAddFontBox] = useState(false);
  const [customFontName, setCustomFontName] = useState('');
  const [localPcFonts, setLocalPcFonts] = useState([]);
  const [loadingLocalFonts, setLoadingLocalFonts] = useState(false);
  const blobUrlsRef = useRef({ front: null, back: null });

  const revokeSideBlobUrl = (side) => {
    const prevUrl = blobUrlsRef.current[side];
    if (prevUrl && prevUrl.startsWith('blob:')) {
      URL.revokeObjectURL(prevUrl);
    }
    blobUrlsRef.current[side] = null;
  };

  useEffect(() => {
    return () => {
      revokeSideBlobUrl('front');
      revokeSideBlobUrl('back');
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadInitial = async () => {
      try {
        if (!school && !existingTemplate) setLoading(true);
        setErrorMsg('');

        let schoolData = null;
        let personList = [];

        if (role === 'admin' && effectiveSchoolId) {
          const [schRes, peopleRes] = await Promise.all([
            adminApi.getSchool(effectiveSchoolId).catch(() => ({ data: null })),
            (isTeacherMode
              ? adminApi.getSchoolTeachers(effectiveSchoolId)
              : adminApi.getSchoolStudents(effectiveSchoolId)
            ).catch(() => ({ data: [] })),
          ]);
          schoolData = schRes?.data || null;
          personList = Array.isArray(peopleRes?.data)
            ? peopleRes.data
            : peopleRes?.data?.results || [];
        } else {
          const [profRes, peopleRes] = await Promise.all([
            schoolApi.getSchoolProfile().catch(() => ({ data: null })),
            (isTeacherMode ? schoolApi.getTeachers() : schoolApi.getStudents()).catch(() => ({ data: [] })),
          ]);
          const resolvedId =
            effectiveSchoolId || profRes?.data?.school_id || profRes?.data?.school || '';
          const schRes = resolvedId
            ? await schoolApi.getSchool(resolvedId).catch(() => ({ data: null }))
            : { data: null };
          schoolData =
            schRes?.data ||
            (profRes?.data?.school_name
              ? { id: resolvedId, name: profRes.data.school_name }
              : null);
          personList = Array.isArray(peopleRes?.data)
            ? peopleRes.data
            : peopleRes?.data?.results || [];
        }

        const tplSchoolId = effectiveSchoolId || schoolData?.id || '';
        const tplParams = tplSchoolId
          ? { school_id: tplSchoolId, target_type: effectiveTarget }
          : { target_type: effectiveTarget };
        const tplRes = await idcardApi.getTemplates(tplParams).catch(() => ({ data: [] }));
        const matched = pickSchoolTemplate(tplRes?.data, tplSchoolId, effectiveTarget);
        const samples = pickSampleTemplates(tplRes?.data);

        if (cancelled) return;

        setSchool(schoolData);
        setStudents(personList);
        setSampleTemplates(samples);

        const requestedPerson = requestedPersonId
          ? personList.find((s) => String(s.id) === String(requestedPersonId))
          : null;
        const defaultPerson =
          requestedPerson || personList.find((s) => Boolean(s.photo)) || personList[0] || null;
        if (defaultPerson) {
          setPreviewStudentId(String(defaultPerson.id));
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
        } else {
          setExistingTemplate(null);
          setSidePreviewUrls({ front: '', back: '' });
          setSideSvgContents({ front: '', back: '' });
          setFieldMappings(makeDefaultMappings());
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
  }, [effectiveSchoolId, role, effectiveTarget, isTeacherMode]);

  useEffect(() => {
    if (!requestedPersonId || students.length === 0) return;
    const match = students.find((s) => String(s.id) === String(requestedPersonId));
    if (match) {
      setPreviewStudentId(String(match.id));
    }
  }, [requestedPersonId, students]);

  const previewStudent =
    students.find((s) => String(s.id) === String(previewStudentId)) ||
    students[0] ||
    (isTeacherMode
      ? {
          first_name: 'Piyush',
          last_name: 'Raj',
          full_name: 'Piyush Raj',
          employee_id: 'TCH-001',
          designation: 'Faculty Teacher',
          qualification: 'M.Sc, B.Ed',
          dob: '1990-05-14',
          blood_group: 'O+',
          phone: '9876543210',
          address: 'Gopaldih, Giridih',
        }
      : {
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
        });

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

  const isSupportedTemplateFile = (file) => {
    if (!file || !file.name) return false;
    const baseName = file.name.split('/').pop().split('\\').pop();
    if (!baseName || baseName.startsWith('.')) return false;
    const ext = baseName.toLowerCase();
    return (
      ext.endsWith('.svg') ||
      ['.png', '.jpg', '.jpeg', '.webp'].some((s) => ext.endsWith(s)) ||
      (file.type || '').startsWith('image/')
    );
  };

  const detectFileMetadata = async (file) => {
    const lowerName = (file.name || '').toLowerCase();
    const isSvg = lowerName.endsWith('.svg') || (file.type || '').includes('svg');

    if (isSvg) {
      const rawText = await file.text();
      const svgMeta = detectSvgTemplateFields(rawText);
      let finalMeta = svgMeta;

      if (!svgMeta.fields?.length && !svgMeta.tokenCount && !svgMeta.photoBox) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('target_type', effectiveTarget);
        const res = await idcardApi.detectFields(fd).catch(() => null);
        if (res?.data) {
          finalMeta = { ...svgMeta, ...res.data };
        }
      }

      const aspectRatio = finalMeta.aspectRatio || 0.6538;
      const parts = [];
      if (finalMeta.fields?.length) parts.push(`${finalMeta.fields.length} label field(s)`);
      if (finalMeta.tokenCount) parts.push(`${finalMeta.tokenCount} SVG placeholder token(s)`);
      if (finalMeta.photoBox) parts.push('Photo Box');

      return {
        svgContent: finalMeta.svgContent || rawText,
        sideMapping: {
          aspectRatio,
          photoBox: finalMeta.photoBox || null,
          fields: finalMeta.fields || [],
        },
        layout: aspectRatio > 1.05 ? 'horizontal' : 'vertical',
        summary: parts.length
          ? `Detected ${parts.join(' + ')}`
          : 'SVG loaded. Add or drag fields on the preview to map custom text slots.',
      };
    }

    const [browserAspect, detectRes] = await Promise.all([
      readImageAspectRatio(file),
      (() => {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('target_type', effectiveTarget);
        return idcardApi.detectFields(fd).catch(() => null);
      })(),
    ]);

    const detected = detectRes?.data || {};
    const fields = Array.isArray(detected.fields) ? detected.fields : [];
    const photoBox = detected.photoBox || null;
    const aspectRatio = Number(detected.aspectRatio) || browserAspect || 0.6538;
    const summaryParts = [];
    if (fields.length) summaryParts.push(`${fields.length} field(s)`);
    if (photoBox) summaryParts.push('Photo Box');

    return {
      svgContent: '',
      sideMapping: {
        aspectRatio,
        photoBox,
        fields,
      },
      layout: aspectRatio > 1.05 ? 'horizontal' : 'vertical',
      summary: summaryParts.length
        ? `Auto-detected ${summaryParts.join(' + ')} and filled with student data`
        : 'Template uploaded. No text labels detected automatically—use "+ Add Field" or "Add Photo Box" below.',
    };
  };

  const runDetectionForFile = async (side, file) => {
    const meta = await detectFileMetadata(file);
    setSideSvgContents((prev) => ({ ...prev, [side]: meta.svgContent }));
    setFieldMappings((prev) => ({
      ...prev,
      [side]: meta.sideMapping,
    }));
    setDetectedSummary((prev) => ({
      ...prev,
      [side]: meta.summary,
    }));
  };

  const handleSampleFilesUpload = async (event) => {
    const allFiles = Array.from(event.target.files || []);
    event.target.value = '';
    const validFiles = allFiles.filter(isSupportedTemplateFile);
    if (validFiles.length === 0) {
      setErrorMsg('No supported SVG, PNG, JPG, or WEBP sample images found in selection.');
      return;
    }

    setErrorMsg('');
    setStatusMsg('');
    setUploadingSamples(true);
    setSampleUploadProgress({ current: 0, total: validFiles.length });

    let savedCount = 0;
    const newlySaved = [];

    for (let idx = 0; idx < validFiles.length; idx += 1) {
      const file = validFiles[idx];
      setSampleUploadProgress({ current: idx + 1, total: validFiles.length });
      try {
        const meta = await detectFileMetadata(file);
        const cleanName = file.name.replace(/\.[^/.]+$/, '').slice(0, 95) || `Sample ${idx + 1}`;
        const formData = new FormData();
        formData.append('name', cleanName);
        formData.append('layout', meta.layout);
        formData.append('is_sample', 'true');
        formData.append('is_default', 'false');
        formData.append(
          'field_mappings',
          JSON.stringify({ front: meta.sideMapping, back: { ...EMPTY_SIDE_MAPPING, fields: [] } })
        );
        formData.append('front_svg_content', meta.svgContent || '');
        formData.append('front_template', file);

        const res = await idcardApi.createTemplate(formData);
        if (res?.data) {
          newlySaved.push(res.data);
          savedCount += 1;
        }
      } catch (err) {
        console.warn(`Skipped sample ${file.name}:`, err);
      }
    }

    if (newlySaved.length > 0) {
      setSampleTemplates((prev) => [...newlySaved.reverse(), ...prev]);
      setStatusMsg(
        `Saved ${savedCount} sample template(s)! Click any sample to preview, then click "Save & Apply Template" to apply.`
      );
    } else {
      setErrorMsg('Could not upload sample templates. Please verify the selected image files.');
    }

    setUploadingSamples(false);
    setSampleUploadProgress({ current: 0, total: 0 });
  };

  const handleSelectSampleTemplate = (sample) => {
    if (!sample) return;
    const targetSide = activeSide === 'back' ? 'back' : 'front';
    setErrorMsg('');
    revokeSideBlobUrl(targetSide);
    setSideFiles((prev) => ({ ...prev, [targetSide]: null }));
    setClearedSides((prev) => ({ ...prev, [targetSide]: false }));
    setSelectedSamples((prev) => ({ ...prev, [targetSide]: sample.id }));

    const sampleUrl =
      targetSide === 'back'
        ? sample.back_template || sample.front_template || ''
        : sample.front_template || '';
    const sampleSvg =
      targetSide === 'back'
        ? sample.back_svg_content || sample.front_svg_content || ''
        : sample.front_svg_content || '';

    setSidePreviewUrls((prev) => ({
      ...prev,
      [targetSide]: sampleUrl,
    }));
    setSideSvgContents((prev) => ({
      ...prev,
      [targetSide]: sampleSvg,
    }));

    const sourceSideMap =
      targetSide === 'back' &&
      (sample.field_mappings?.back?.fields?.length || sample.field_mappings?.back?.photoBox)
        ? sample.field_mappings.back
        : sample.field_mappings?.front || {};

    const nextSideMap = {
      ...EMPTY_SIDE_MAPPING,
      ...sourceSideMap,
      fields: Array.isArray(sourceSideMap.fields) ? sourceSideMap.fields : [],
    };

    setFieldMappings((prev) => ({
      ...prev,
      [targetSide]: nextSideMap,
    }));
    setSelectedItemId(nextSideMap.fields[0]?.id || null);

    setDetectedSummary((prev) => ({
      ...prev,
      [targetSide]: `Sample "${sample.name}" selected for ${targetSide === 'front' ? 'Front Side' : 'Back Side'} (${nextSideMap.fields.length} field(s)).`,
    }));
    setStatusMsg(
      `Selected sample "${sample.name}" for ${targetSide === 'front' ? 'Front Side' : 'Back Side'}. Click "Save & Apply Template" when ready.`
    );
  };

  const handleDeleteSampleTemplate = async (sample, event) => {
    event?.stopPropagation();
    if (!sample?.id) return;
    if (!window.confirm(`Delete saved sample "${sample.name}"?`)) return;
    try {
      await idcardApi.deleteTemplate(sample.id);
      setSampleTemplates((prev) => prev.filter((item) => item.id !== sample.id));
      setSelectedSamples((prev) => ({
        front: prev.front === sample.id ? null : prev.front,
        back: prev.back === sample.id ? null : prev.back,
      }));
      setStatusMsg(`Removed sample "${sample.name}" from saved samples.`);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to delete sample template.');
    }
  };

  const handleTemplateSelect = async (side, event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = '';

    if (!isSupportedTemplateFile(file)) {
      setErrorMsg('Please select a valid SVG, PNG, JPG, JPEG, or WEBP template file.');
      return;
    }

    setErrorMsg('');
    setStatusMsg('');
    setSelectedSamples((prev) => ({ ...prev, [side]: null }));
    setActiveSide(side);
    setDetecting(true);

    revokeSideBlobUrl(side);
    const objectUrl = URL.createObjectURL(file);
    blobUrlsRef.current[side] = objectUrl;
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
    revokeSideBlobUrl(side);
    setSelectedSamples((prev) => ({ ...prev, [side]: null }));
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

  const handleUpdateFieldForSide = (side, fieldId, patch) => {
    setFieldMappings((prev) => {
      const sideMap = prev[side] || EMPTY_SIDE_MAPPING;
      return {
        ...prev,
        [side]: {
          ...sideMap,
          fields: (sideMap.fields || []).map((f) => (f.id === fieldId ? { ...f, ...patch } : f)),
        },
      };
    });
  };

  const handleUpdateField = (fieldId, patch) => {
    handleUpdateFieldForSide(activeSide, fieldId, patch);
  };

  const handleUpdateAllFieldsStyle = (patch) => {
    updateCurrentSide((sideMap) => ({
      ...sideMap,
      ...(patch.fontFamily !== undefined ? { fontFamily: patch.fontFamily } : {}),
      fields: sideMap.fields.map((f) => ({ ...f, ...patch })),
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
    const opt = fieldOptions.find((o) => o.key === newFieldKey) || fieldOptions[0];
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
        fontFamily: sideMap.fontFamily || sideMap.fields[0]?.fontFamily || '',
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

  const handleUpdatePhotoBoxForSide = (side, patch) => {
    setFieldMappings((prev) => {
      const sideMap = prev[side] || EMPTY_SIDE_MAPPING;
      return {
        ...prev,
        [side]: {
          ...sideMap,
          photoBox: sideMap.photoBox ? { ...sideMap.photoBox, ...patch } : null,
        },
      };
    });
  };

  const handleUpdatePhotoBox = (patch) => {
    handleUpdatePhotoBoxForSide(activeSide, patch);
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
      if (selectedSamples.front && !sideFiles.front && !clearedSides.front) {
        formData.append('source_front_template_id', String(selectedSamples.front));
      }
      if (selectedSamples.back && !sideFiles.back && !clearedSides.back) {
        formData.append('source_back_template_id', String(selectedSamples.back));
      }
      formData.append('name', `${school?.name || 'School'} Custom ${isTeacherMode ? 'Teacher' : 'Student'} Template`);
      formData.append('target_type', effectiveTarget);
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
      setSelectedSamples({ front: null, back: null });
      setSideFiles({ front: null, back: null });
      setClearedSides({ front: false, back: false });
      setSidePreviewUrls({
        front: res.data.front_template || '',
        back: res.data.back_template || '',
      });
      setStatusMsg(
        `Template saved! Every ${isTeacherMode ? 'teacher' : 'student'} ID card preview for this school will now auto-fill using this template.`
      );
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
  const currentAspectRatio = Number(currentMap.aspectRatio) || 0.6538;
  const cardHeightPt =
    currentAspectRatio > 1
      ? Math.round(CR80_LONG_SIDE_PT / currentAspectRatio)
      : CR80_LONG_SIDE_PT;
  const cardWidthPt =
    currentAspectRatio > 1
      ? CR80_LONG_SIDE_PT
      : Math.round(CR80_LONG_SIDE_PT * currentAspectRatio);
  const selectedField =
    selectedItemId === 'photoBox'
      ? null
      : currentFields.find((f) => f.id === selectedItemId) || currentFields[0] || null;
  const currentCardFont = currentMap.fontFamily || selectedField?.fontFamily || ID_CARD_FONT_OPTIONS[0].value;
  const hasCurrentTemplate = Boolean(
    sidePreviewUrls[activeSide] || sideSvgContents[activeSide]
  );

  useEffect(() => {
    ensureCustomFontsLoaded(customFonts);
  }, [customFonts]);

  useEffect(() => {
    const el = previewStageRef.current;
    const updateMetrics = () => {
      if (el) {
        const nextWidth = el.clientWidth || el.getBoundingClientRect().width || 0;
        setPreviewStageWidth(nextWidth);
      }
      setViewportHeight(window.innerHeight || 900);
    };
    updateMetrics();
    window.addEventListener('resize', updateMetrics);
    if (el && typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateMetrics);
      observer.observe(el);
      return () => {
        observer.disconnect();
        window.removeEventListener('resize', updateMetrics);
      };
    }
    return () => window.removeEventListener('resize', updateMetrics);
  }, [hasCurrentTemplate, activeSide, loading]);

  const maxCardHeightByScreen = Math.max(250, viewportHeight - 215);
  const maxWidthByScreenHeight = Math.floor(maxCardHeightByScreen * currentAspectRatio);
  const responsivePreviewWidth =
    previewStageWidth > 0
      ? Math.max(
          190,
          Math.min(
            currentAspectRatio >= 1 ? 520 : 400,
            Math.floor(previewStageWidth - 8),
            maxWidthByScreenHeight
          )
        )
      : Math.min(340, maxWidthByScreenHeight);

  const allFontOptions = [...ID_CARD_FONT_OPTIONS, ...customFonts];

  const addAndApplyCustomFont = (newEntry) => {
    const nextList = [
      ...customFonts.filter((f) => f.value !== newEntry.value && f.label !== newEntry.label),
      newEntry,
    ];
    setCustomFonts(nextList);
    saveCustomSystemFonts(nextList);
    if (hasCurrentTemplate) {
      handleUpdateAllFieldsStyle({ fontFamily: newEntry.value });
    }
  };

  const handleAddSystemFontName = () => {
    const cleaned = customFontName.trim().replace(/['"]/g, '');
    if (!cleaned) return;
    addAndApplyCustomFont({
      label: `${cleaned} (System)`,
      value: `"${cleaned}", sans-serif`,
      familyName: cleaned,
    });
    setCustomFontName('');
    setShowAddFontBox(false);
  };

  const handleUploadCustomFontFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const baseName = file.name.replace(/\.[^.]+$/, '').replace(/['"]/g, '').trim() || 'CustomSystemFont';
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      addAndApplyCustomFont({
        label: `${baseName} (Custom)`,
        value: `"${baseName}", sans-serif`,
        familyName: baseName,
        dataUrl,
      });
      setShowAddFontBox(false);
    };
    reader.readAsDataURL(file);
  };

  const handleBrowseLocalPcFonts = async () => {
    if (typeof window === 'undefined' || typeof window.queryLocalFonts !== 'function') return;
    try {
      setLoadingLocalFonts(true);
      const fonts = await window.queryLocalFonts();
      const uniqueFamilies = Array.from(
        new Set(fonts.map((f) => f.family).filter(Boolean))
      ).sort((a, b) => a.localeCompare(b));
      setLocalPcFonts(uniqueFamilies);
    } catch {
      setErrorMsg('Browser denied access to PC local fonts. You can type a font name or upload a .ttf/.otf file.');
    } finally {
      setLoadingLocalFonts(false);
    }
  };

  const handleRemoveCustomFont = (fontValue) => {
    const nextList = customFonts.filter((f) => f.value !== fontValue);
    setCustomFonts(nextList);
    saveCustomSystemFonts(nextList);
  };

  const handleGoBack = () => {
    if (isTeacherMode) {
      if (role === 'admin' && effectiveSchoolId) {
        navigate(`/admin/schools/${effectiveSchoolId}/teachers`);
      } else {
        navigate('/school/teachers');
      }
      return;
    }
    if (role === 'admin' && effectiveSchoolId) {
      navigate(`/admin/schools/${effectiveSchoolId}/students`);
    } else {
      navigate('/school/students');
    }
  };

  if (loading && !school && !existingTemplate) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleGoBack}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <ArrowLeft size={16} /> Back
            </button>
            <div>
              <h1 className="page-title" style={{ margin: 0 }}>
                ID Card Template Setup
              </h1>
              <p className="page-subtitle" style={{ margin: 0 }}>
                Preparing saved templates and live preview...
              </p>
            </div>
          </div>
          <NavbarProfileBadge />
        </div>
        <div className="glass-card" style={{ padding: '2rem', opacity: 0.72 }}>
          <div style={{ width: '45%', height: '20px', borderRadius: '6px', background: 'var(--bg-card-subtle)', marginBottom: '0.85rem' }} />
          <div style={{ width: '100%', height: '220px', borderRadius: '12px', background: 'var(--bg-card-subtle)' }} />
        </div>
      </div>
    );
  }

  return (
    <div className="template-studio-shell">
      {/* Compact Sticky Header */}
      <div className="page-header template-studio-header" style={{ marginBottom: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', minWidth: 0 }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleGoBack}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', flexShrink: 0 }}
          >
            <ArrowLeft size={14} /> {isTeacherMode ? 'Back to Teachers' : 'Back to Students'}
          </button>
          <h1 className="page-title" style={{ margin: 0 }}>
            {school?.name
              ? `${school.name} — ${isTeacherMode ? 'Teacher ID Card Template' : 'Student ID Card Template'}`
              : isTeacherMode
              ? 'Teacher ID Card Template'
              : 'School ID Card Template'}
          </h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', flexShrink: 0 }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleSaveTemplate}
            disabled={saving || detecting}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}
          >
            {saving ? <RefreshCw size={15} className="spin-icon" /> : <Save size={15} />}
            <span>{saving ? 'Saving...' : 'Save & Apply Template'}</span>
          </button>
          <NavbarProfileBadge />
        </div>
      </div>

      {errorMsg && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            padding: '0.65rem 0.9rem',
            borderRadius: '10px',
            background: 'rgba(244, 63, 94, 0.12)',
            border: '1px solid rgba(244, 63, 94, 0.3)',
            color: '#e11d48',
            fontSize: '0.82rem',
            fontWeight: 600,
          }}
        >
          <AlertCircle size={16} style={{ flexShrink: 0 }} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Responsive Desktop-Fit Studio Grid */}
      <div className="template-studio-grid">
        {/* Column 1: Upload & Sample Templates */}
        <div className="template-col-upload">
          {/* Upload Cards */}
          <div className="glass-card template-studio-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.35rem' }}>
              <h3 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Upload size={16} style={{ color: 'var(--primary)' }} /> Upload School Template
              </h3>
              <span style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)' }}>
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

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 140px), 1fr))', gap: '0.55rem' }}>
              {/* Front Side Upload Box */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => {
                  setActiveSide('front');
                  setSelectedItemId(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveSide('front');
                    setSelectedItemId(null);
                  }
                }}
                style={{
                  border: `1.5px ${activeSide === 'front' ? 'solid var(--primary)' : 'dashed var(--border-color)'}`,
                  borderRadius: '10px',
                  padding: '0.6rem 0.65rem',
                  background: activeSide === 'front' ? 'rgba(var(--primary-rgb, 108, 92, 231), 0.08)' : 'var(--bg-glass)',
                  boxShadow: activeSide === 'front' ? '0 0 0 2px rgba(var(--primary-rgb, 108, 92, 231), 0.16)' : 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.45rem',
                  cursor: 'pointer',
                  transition: 'all 0.18s ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.25rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', minWidth: 0 }}>
                    <span style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--text-primary)' }}>Front Side</span>
                    {activeSide === 'front' && (
                      <span
                        style={{
                          fontSize: '0.58rem',
                          fontWeight: 700,
                          padding: '1px 5px',
                          borderRadius: '999px',
                          background: 'var(--primary, #6C5CE7)',
                          color: '#ffffff',
                        }}
                      >
                        Active
                      </span>
                    )}
                  </div>
                  {(sidePreviewUrls.front || sideSvgContents.front) && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleClearSide('front');
                      }}
                      style={{ fontSize: '0.68rem', fontWeight: 600, color: '#e11d48', cursor: 'pointer' }}
                    >
                      Remove
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  className={`btn btn-sm ${activeSide === 'front' ? 'btn-primary' : 'btn-secondary'}`}
                  disabled={detecting}
                  onClick={(e) => {
                    e.stopPropagation();
                    frontInputRef.current?.click();
                  }}
                  style={{ width: '100%', justifyContent: 'center', gap: '0.3rem', fontSize: '0.73rem', padding: '0.32rem 0.5rem' }}
                >
                  <Upload size={13} />
                  <span>{sidePreviewUrls.front || sideSvgContents.front ? 'Replace Front' : 'Upload Front'}</span>
                </button>
              </div>

              {/* Back Side Upload Box */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => {
                  setActiveSide('back');
                  setSelectedItemId(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveSide('back');
                    setSelectedItemId(null);
                  }
                }}
                style={{
                  border: `1.5px ${activeSide === 'back' ? 'solid var(--primary)' : 'dashed var(--border-color)'}`,
                  borderRadius: '10px',
                  padding: '0.6rem 0.65rem',
                  background: activeSide === 'back' ? 'rgba(var(--primary-rgb, 108, 92, 231), 0.08)' : 'var(--bg-glass)',
                  boxShadow: activeSide === 'back' ? '0 0 0 2px rgba(var(--primary-rgb, 108, 92, 231), 0.16)' : 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.45rem',
                  cursor: 'pointer',
                  transition: 'all 0.18s ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.25rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', minWidth: 0 }}>
                    <span style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--text-primary)' }}>Back Side</span>
                    {activeSide === 'back' && (
                      <span
                        style={{
                          fontSize: '0.58rem',
                          fontWeight: 700,
                          padding: '1px 5px',
                          borderRadius: '999px',
                          background: 'var(--primary, #6C5CE7)',
                          color: '#ffffff',
                        }}
                      >
                        Active
                      </span>
                    )}
                  </div>
                  {(sidePreviewUrls.back || sideSvgContents.back) && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleClearSide('back');
                      }}
                      style={{ fontSize: '0.68rem', fontWeight: 600, color: '#e11d48', cursor: 'pointer' }}
                    >
                      Remove
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  className={`btn btn-sm ${activeSide === 'back' ? 'btn-primary' : 'btn-secondary'}`}
                  disabled={detecting}
                  onClick={(e) => {
                    e.stopPropagation();
                    backInputRef.current?.click();
                  }}
                  style={{ width: '100%', justifyContent: 'center', gap: '0.3rem', fontSize: '0.73rem', padding: '0.32rem 0.5rem' }}
                >
                  <Upload size={13} />
                  <span>{sidePreviewUrls.back || sideSvgContents.back ? 'Replace Back' : 'Upload Back'}</span>
                </button>
              </div>
            </div>

            {detecting && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.76rem', fontWeight: 600, color: 'var(--primary)' }}>
                <ScanSearch size={14} className="spin-icon" />
                <span>Scanning template fields...</span>
              </div>
            )}
          </div>

          {/* Sample Templates Library */}
          <div className="glass-card template-studio-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.4rem' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Layers size={15} style={{ color: 'var(--primary)' }} /> Sample Templates ({sampleTemplates.length})
                </h3>
                <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>
                  For: <strong style={{ color: 'var(--primary, #6C5CE7)' }}>{activeSide === 'front' ? 'Front Side' : 'Back Side'}</strong>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                <input
                  ref={sampleFolderInputRef}
                  type="file"
                  webkitdirectory=""
                  directory=""
                  multiple
                  accept=".svg,image/svg+xml,image/png,image/jpeg,image/webp,image/*"
                  onChange={handleSampleFilesUpload}
                  style={{ display: 'none' }}
                />
                <input
                  ref={sampleFilesInputRef}
                  type="file"
                  multiple
                  accept=".svg,image/svg+xml,image/png,image/jpeg,image/webp,image/*"
                  onChange={handleSampleFilesUpload}
                  style={{ display: 'none' }}
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm btn-accent-primary"
                  disabled={uploadingSamples}
                  onClick={() => sampleFolderInputRef.current?.click()}
                  style={{ gap: '0.3rem', fontSize: '0.72rem', padding: '0.28rem 0.55rem' }}
                  title="Select a folder of ID card sample images"
                >
                  <FolderUp size={13} />
                  <span>{uploadingSamples ? `${sampleUploadProgress.current}/${sampleUploadProgress.total}` : 'Folder'}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={uploadingSamples}
                  onClick={() => sampleFilesInputRef.current?.click()}
                  style={{ gap: '0.25rem', fontSize: '0.72rem', padding: '0.28rem 0.55rem' }}
                  title="Select sample card files"
                >
                  <Plus size={13} />
                  <span>Files</span>
                </button>
              </div>
            </div>

            {sampleTemplates.length === 0 ? (
              <div
                style={{
                  border: '1.5px dashed var(--border-color)',
                  borderRadius: '10px',
                  padding: '0.85rem 0.75rem',
                  textAlign: 'center',
                  fontSize: '0.74rem',
                  color: 'var(--text-muted)',
                  background: 'var(--bg-glass)',
                }}
              >
                Use <strong>Folder</strong> or <strong>Files</strong> to save sample ID card designs here.
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(86px, 1fr))',
                  gap: '0.5rem',
                  maxHeight: '215px',
                  overflowY: 'auto',
                  paddingRight: '0.15rem',
                }}
              >
                {sampleTemplates.map((sample) => {
                  const isFrontSelected = String(selectedSamples.front) === String(sample.id);
                  const isBackSelected = String(selectedSamples.back) === String(sample.id);
                  const isSelected = activeSide === 'back' ? isBackSelected : isFrontSelected;
                  return (
                    <div
                      key={sample.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleSelectSampleTemplate(sample)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectSampleTemplate(sample);
                        }
                      }}
                      title={`Click to select sample: ${sample.name}`}
                      style={{
                        position: 'relative',
                        borderRadius: '10px',
                        padding: '0.32rem',
                        cursor: 'pointer',
                        background: isSelected ? 'rgba(var(--primary-rgb, 108, 92, 231), 0.14)' : 'var(--bg-glass)',
                        border: `1.5px solid ${isSelected ? 'var(--primary, #6C5CE7)' : 'var(--border-color)'}`,
                        boxShadow: isSelected ? '0 0 0 2px rgba(var(--primary-rgb, 108, 92, 231), 0.25)' : 'none',
                        transition: 'all 0.18s ease',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.25rem',
                      }}
                    >
                      <button
                        type="button"
                        onClick={(e) => handleDeleteSampleTemplate(sample, e)}
                        title={`Delete sample ${sample.name}`}
                        aria-label={`Delete sample ${sample.name}`}
                        style={{
                          position: 'absolute',
                          top: '4px',
                          right: '4px',
                          zIndex: 3,
                          width: '19px',
                          height: '19px',
                          borderRadius: '50%',
                          background: 'rgba(15, 23, 42, 0.72)',
                          color: '#fda4af',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          border: '1px solid rgba(255,255,255,0.18)',
                        }}
                      >
                        <Trash2 size={10} />
                      </button>

                      {(isFrontSelected || isBackSelected) && (
                        <span
                          style={{
                            position: 'absolute',
                            top: '4px',
                            left: '4px',
                            zIndex: 3,
                            height: '17px',
                            padding: '0 5px',
                            borderRadius: '999px',
                            background: isSelected ? 'var(--primary, #6C5CE7)' : 'var(--accent-secondary, #00BFA6)',
                            color: '#ffffff',
                            fontSize: '0.58rem',
                            fontWeight: 800,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '2px',
                            boxShadow: '0 2px 6px rgba(0,0,0,0.28)',
                          }}
                        >
                          <Check size={9} />
                          {isFrontSelected && isBackSelected ? 'F+B' : isFrontSelected ? 'Front' : 'Back'}
                        </span>
                      )}

                      <div
                        style={{
                          width: '100%',
                          height: '72px',
                          borderRadius: '7px',
                          overflow: 'hidden',
                          background: 'var(--bg-secondary)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {sample.front_template ? (
                          <img
                            src={sample.front_template}
                            alt={sample.name}
                            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                            loading="lazy"
                          />
                        ) : sample.front_svg_content ? (
                          <div
                            style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '4px' }}
                            dangerouslySetInnerHTML={{ __html: sample.front_svg_content }}
                          />
                        ) : (
                          <ImageIcon size={18} style={{ color: 'var(--text-muted)' }} />
                        )}
                      </div>

                      <div
                        style={{
                          fontSize: '0.67rem',
                          fontWeight: 700,
                          color: 'var(--text-primary)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          padding: '0 0.1rem',
                        }}
                      >
                        {sample.name}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Column 2 (Middle): Wide Dual Front & Back Live Preview Stage */}
        <div className="glass-card template-studio-card template-col-preview">
          <div style={{ width: '100%', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem' }}>
            <div style={{ display: 'inline-flex', gap: '0.2rem', background: 'var(--bg-glass)', padding: '2px', borderRadius: '9px', border: '1px solid var(--border-color)', flexShrink: 0 }}>
              <button
                type="button"
                className={`id-card-pill ${activeSide === 'front' ? 'active' : ''}`}
                style={{ padding: '0.22rem 0.52rem', fontSize: '0.69rem' }}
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
                style={{ padding: '0.22rem 0.52rem', fontSize: '0.69rem' }}
                onClick={() => {
                  setActiveSide('back');
                  setSelectedItemId(null);
                }}
              >
                Back Side
              </button>
            </div>

            {students.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', flex: '1 1 160px', minWidth: 0 }}>
                <UserCheck size={13} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                <select
                  value={previewStudentId}
                  onChange={(e) => setPreviewStudentId(e.target.value)}
                  style={{ width: '100%', minWidth: 0, padding: '0.22rem 0.42rem', fontSize: '0.7rem' }}
                  title={`Preview filled template with a ${isTeacherMode ? 'teacher' : 'student'}`}
                >
                  {students.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.full_name || st.first_name} (
                      {isTeacherMode
                        ? `${st.designation || 'Teacher'}${st.employee_id ? ` • ${st.employee_id}` : ''}`
                        : `${st.class_name || 'Student'}${st.roll_number ? ` • Roll - ${st.roll_number}` : ''}`}
                      )
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Single Active Side Preview Card (Front Side OR Back Side) */}
          {hasCurrentTemplate ? (
            <div
              ref={previewStageRef}
              style={{ width: '100%', padding: '0.15rem 0', display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 0 }}
            >
              <TemplateCardRenderer
                side={activeSide}
                student={previewStudent}
                school={school}
                width={responsivePreviewWidth}
                className="id-card-preview template-editor-preview"
                overrideMapping={currentMap}
                overrideBackgroundUrl={sidePreviewUrls[activeSide]}
                overrideSvgContent={sideSvgContents[activeSide]}
                interactive
                selectedId={selectedItemId}
                onSelectItem={setSelectedItemId}
                onUpdateField={handleUpdateField}
                onUpdatePhotoBox={handleUpdatePhotoBox}
              />
            </div>
          ) : (
            <div
              onClick={() => (activeSide === 'front' ? frontInputRef.current?.click() : backInputRef.current?.click())}
              style={{
                width: '100%',
                minHeight: '220px',
                borderRadius: '10px',
                border: '1.5px dashed var(--border-color)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
                padding: '1rem',
                textAlign: 'center',
                cursor: 'pointer',
                color: 'var(--text-secondary)',
              }}
            >
              <Upload size={22} style={{ color: 'var(--primary)' }} />
              <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                Upload or choose a sample template from the left
              </div>
            </div>
          )}
        </div>

        {/* Column 3 (Right Side): Detected & Adjustable Fields Panel */}
        <div className="template-col-fields">
          <div className="glass-card template-studio-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.4rem' }}>
              <h3 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 700 }}>
                {activeSide === 'front' ? 'Front Side' : 'Back Side'} Fields ({currentFields.length})
              </h3>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={handleTogglePhotoBox}
                disabled={!hasCurrentTemplate}
                style={{ fontSize: '0.72rem', padding: '0.28rem 0.55rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
              >
                <ImageIcon size={13} />
                <span>{currentMap.photoBox ? 'Remove Photo Box' : 'Add Photo Box'}</span>
              </button>
            </div>

            {/* Add Student Field Row */}
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              <select
                value={newFieldKey}
                onChange={(e) => setNewFieldKey(e.target.value)}
                disabled={!hasCurrentTemplate}
                style={{ flex: '1 1 140px', padding: '0.36rem 0.55rem', fontSize: '0.78rem' }}
              >
                {fieldOptions.map((opt) => (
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
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.74rem', padding: '0.32rem 0.6rem' }}
              >
                <Plus size={13} /> Add Field
              </button>
            </div>

            {/* Global Card Typography (Font) + Apply-to-All Controls */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.4rem',
                padding: '0.42rem 0.55rem',
                borderRadius: '8px',
                background: 'var(--bg-glass)',
                border: '1px solid var(--border-color)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flex: '1 1 200px', minWidth: 0 }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-secondary)', flex: 1, minWidth: 0 }}>
                  <span style={{ whiteSpace: 'nowrap' }}>Card Font:</span>
                  <select
                    value={currentCardFont}
                    onChange={(e) => {
                      if (e.target.value === '__add_system_font__') {
                        setShowAddFontBox(true);
                        return;
                      }
                      handleUpdateAllFieldsStyle({ fontFamily: e.target.value });
                    }}
                    disabled={!hasCurrentTemplate}
                    title="Change font style for the entire ID card"
                    style={{ flex: 1, minWidth: '105px', padding: '0.22rem 0.42rem', fontSize: '0.73rem' }}
                  >
                    {allFontOptions.map((font) => (
                      <option key={font.value} value={font.value} style={{ fontFamily: font.value }}>
                        {font.label}
                      </option>
                    ))}
                    <option value="__add_system_font__">+ Add System Font...</option>
                  </select>
                </label>
                <button
                  type="button"
                  className={`btn btn-sm ${showAddFontBox ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setShowAddFontBox((v) => !v)}
                  title="Add a system font by name or upload .ttf/.otf/.woff2 file"
                  style={{ fontSize: '0.67rem', padding: '0.2rem 0.45rem', flexShrink: 0, whiteSpace: 'nowrap' }}
                >
                  <Plus size={11} /> System Font
                </button>
              </div>

              {showAddFontBox && (
                <div
                  style={{
                    width: '100%',
                    padding: '0.45rem 0.5rem',
                    borderRadius: '8px',
                    background: 'var(--bg-card-subtle)',
                    border: '1px solid var(--border-color)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.38rem',
                  }}
                >
                  <input
                    ref={customFontFileRef}
                    type="file"
                    accept=".ttf,.otf,.woff,.woff2"
                    style={{ display: 'none' }}
                    onChange={handleUploadCustomFontFile}
                  />
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', flexWrap: 'wrap' }}>
                    <input
                      type="text"
                      placeholder="System font name (e.g. Calibri, Verdana)"
                      value={customFontName}
                      onChange={(e) => setCustomFontName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddSystemFontName();
                        }
                      }}
                      style={{ flex: '1 1 150px', minWidth: 0, padding: '0.22rem 0.45rem', fontSize: '0.72rem' }}
                    />
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={handleAddSystemFontName}
                      disabled={!customFontName.trim()}
                      style={{ fontSize: '0.69rem', padding: '0.22rem 0.55rem' }}
                    >
                      Add
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => customFontFileRef.current?.click()}
                      title="Upload font file (.ttf, .otf, .woff, .woff2) from your computer"
                      style={{ fontSize: '0.69rem', padding: '0.22rem 0.5rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                    >
                      <Upload size={11} /> Font File
                    </button>
                    {typeof window !== 'undefined' && typeof window.queryLocalFonts === 'function' && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={handleBrowseLocalPcFonts}
                        disabled={loadingLocalFonts}
                        style={{ fontSize: '0.69rem', padding: '0.22rem 0.5rem' }}
                      >
                        {loadingLocalFonts ? 'Loading...' : 'PC Fonts'}
                      </button>
                    )}
                  </div>

                  {localPcFonts.length > 0 && (
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        const fam = e.target.value;
                        if (!fam) return;
                        addAndApplyCustomFont({
                          label: `${fam} (PC)`,
                          value: `"${fam}", sans-serif`,
                          familyName: fam,
                        });
                        setShowAddFontBox(false);
                      }}
                      style={{ width: '100%', padding: '0.22rem 0.42rem', fontSize: '0.72rem' }}
                    >
                      <option value="">-- Select installed PC font ({localPcFonts.length}) --</option>
                      {localPcFonts.map((fam) => (
                        <option key={fam} value={fam}>
                          {fam}
                        </option>
                      ))}
                    </select>
                  )}

                  {customFonts.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.28rem', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.64rem', color: 'var(--text-muted)' }}>Saved:</span>
                      {customFonts.map((cf) => (
                        <span
                          key={cf.value}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                            fontSize: '0.65rem',
                            padding: '1px 6px',
                            borderRadius: '999px',
                            background: 'var(--bg-glass)',
                            border: '1px solid var(--border-color)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => hasCurrentTemplate && handleUpdateAllFieldsStyle({ fontFamily: cf.value })}
                            style={{ fontSize: '0.65rem', color: 'inherit', padding: 0, cursor: 'pointer' }}
                            title={`Apply ${cf.label}`}
                          >
                            {cf.label}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveCustomFont(cf.value)}
                            style={{ fontSize: '0.65rem', color: '#e11d48', padding: 0, cursor: 'pointer', fontWeight: 700 }}
                            title={`Remove ${cf.label}`}
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {currentFields.length > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                    Value
                    <input
                      type="color"
                      value={selectedField?.color?.startsWith('#') ? selectedField.color : '#111827'}
                      onChange={(e) => handleUpdateAllFieldsStyle({ color: e.target.value })}
                      title="Set value font color for all fields"
                      style={{ width: '22px', height: '20px', padding: '1px', borderRadius: '5px', cursor: 'pointer' }}
                    />
                  </label>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                    Label
                    <input
                      type="color"
                      value={selectedField?.labelColor?.startsWith('#') ? selectedField.labelColor : '#111827'}
                      onChange={(e) => handleUpdateAllFieldsStyle({ labelColor: e.target.value })}
                      title="Set field label color for all fields"
                      style={{ width: '22px', height: '20px', padding: '1px', borderRadius: '5px', cursor: 'pointer' }}
                    />
                  </label>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                    Size (pt)
                    <FontPtInput
                      value={pctToPt(selectedField?.fontSizePct || 2.8, cardHeightPt, 1)}
                      onCommit={(pt) =>
                        handleUpdateAllFieldsStyle({ fontSizePct: ptToPct(pt, cardHeightPt) })
                      }
                      style={{ width: '50px', padding: '0.15rem 0.3rem', fontSize: '0.72rem' }}
                    />
                  </label>
                </div>
              )}
            </div>

            {/* Field List */}
            {currentFields.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.32rem', maxHeight: '165px', overflowY: 'auto', paddingRight: '0.15rem' }}>
                {currentFields.map((field) => {
                  const isSelected = selectedField?.id === field.id;
                  return (
                    <div
                      key={field.id}
                      onClick={() => setSelectedItemId(field.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.4rem',
                        padding: '0.35rem 0.55rem',
                        borderRadius: '8px',
                        border: `1px solid ${isSelected ? 'var(--primary)' : 'var(--border-color)'}`,
                        background: isSelected ? 'var(--primary-light)' : 'var(--bg-glass)',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>
                          {field.label}
                        </div>
                        <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                          X: {pctToPt(field.xPct, cardWidthPt, 1)} pt • Y: {pctToPt(field.yPct, cardHeightPt, 1)} pt • Size: {pctToPt(field.fontSizePct || 2.8, cardHeightPt, 1)} pt
                        </div>
                      </div>

                      <div
                        style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', flexShrink: 0 }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="color"
                          value={field.color?.startsWith('#') ? field.color : '#111827'}
                          onChange={(e) => handleUpdateField(field.id, { color: e.target.value })}
                          title={`Change ${field.label} font color`}
                          style={{ width: '21px', height: '21px', padding: '1px', borderRadius: '5px', cursor: 'pointer' }}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const nextPt = Math.max(
                              3.5,
                              pctToPt(field.fontSizePct || 2.8, cardHeightPt, 1) - 0.5
                            );
                            handleUpdateField(field.id, {
                              fontSizePct: ptToPct(nextPt, cardHeightPt),
                            });
                          }}
                          title="Decrease font size (0.5 pt)"
                          style={{
                            width: '20px',
                            height: '20px',
                            borderRadius: '5px',
                            border: '1px solid var(--border-color)',
                            color: 'var(--text-primary)',
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          -
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const nextPt = Math.min(
                              22,
                              pctToPt(field.fontSizePct || 2.8, cardHeightPt, 1) + 0.5
                            );
                            handleUpdateField(field.id, {
                              fontSizePct: ptToPct(nextPt, cardHeightPt),
                            });
                          }}
                          title="Increase font size (0.5 pt)"
                          style={{
                            width: '20px',
                            height: '20px',
                            borderRadius: '5px',
                            border: '1px solid var(--border-color)',
                            color: 'var(--text-primary)',
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          +
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteField(field.id)}
                          title="Remove Field"
                          style={{ color: '#e11d48', padding: '3px' }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Selected Photo Box Controls */}
            {selectedItemId === 'photoBox' && currentMap.photoBox && (
              <div
                style={{
                  borderTop: '1px solid var(--border-color)',
                  paddingTop: '0.55rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.45rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem' }}>
                  <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--primary, #6C5CE7)' }}>
                    Editing: Photo Box
                  </span>
                  <span style={{ fontSize: '0.66rem', color: 'var(--text-muted)' }}>
                    Drag photo box or bottom-right corner on preview
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                  <label style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                    Corner Radius ({Math.round(((currentMap.photoBox.borderRadius ?? 4) * 0.75) * 10) / 10} pt)
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="60"
                    step="1"
                    value={currentMap.photoBox.borderRadius ?? 4}
                    onChange={(e) => handleUpdatePhotoBox({ borderRadius: Number(e.target.value) })}
                    style={{ flex: 1, padding: 0 }}
                  />
                </div>
              </div>
            )}

            {/* Selected Field Manual Typography & Colors */}
            {selectedField && (
              <div
                style={{
                  borderTop: '1px solid var(--border-color)',
                  paddingTop: '0.55rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.5rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.35rem' }}>
                  <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--primary, #6C5CE7)' }}>
                    Editing: {selectedField.label}
                  </span>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-secondary)', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={Boolean(selectedField.showLabel)}
                      onChange={(e) => handleUpdateField(selectedField.id, { showLabel: e.target.checked })}
                      style={{ width: '13px', height: '13px', padding: 0 }}
                    />
                    Show Field Label
                  </label>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <label style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                    Field Font:
                  </label>
                  <select
                    value={selectedField.fontFamily || currentCardFont}
                    onChange={(e) => {
                      if (e.target.value === '__add_system_font__') {
                        setShowAddFontBox(true);
                        return;
                      }
                      handleUpdateField(selectedField.id, { fontFamily: e.target.value });
                    }}
                    style={{ flex: '1 1 130px', padding: '0.24rem 0.45rem', fontSize: '0.74rem' }}
                  >
                    {allFontOptions.map((font) => (
                      <option key={`fld-${font.value}`} value={font.value} style={{ fontFamily: font.value }}>
                        {font.label}
                      </option>
                    ))}
                    <option value="__add_system_font__">+ Add System Font...</option>
                  </select>
                </div>

                {selectedField.showLabel && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <label style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      Label:
                    </label>
                    <input
                      type="text"
                      value={selectedField.label || ''}
                      onChange={(e) => handleUpdateField(selectedField.id, { label: e.target.value })}
                      style={{ flex: 1, padding: '0.26rem 0.5rem', fontSize: '0.76rem' }}
                    />
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: '0.45rem' }}>
                  {/* Value Font Color */}
                  <div style={{ padding: '0.4rem 0.45rem', borderRadius: '8px', background: 'var(--bg-glass)', border: '1px solid var(--border-color)' }}>
                    <label style={{ display: 'block', fontSize: '0.66rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
                      Value Color
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', flexWrap: 'wrap' }}>
                      <input
                        type="color"
                        value={selectedField.color?.startsWith('#') ? selectedField.color : '#111827'}
                        onChange={(e) => handleUpdateField(selectedField.id, { color: e.target.value })}
                        style={{ width: '28px', height: '22px', padding: '1px', borderRadius: '5px', cursor: 'pointer' }}
                      />
                      {QUICK_INK_COLORS.map((hex) => (
                        <button
                          key={`val-${hex}`}
                          type="button"
                          onClick={() => handleUpdateField(selectedField.id, { color: hex })}
                          title={`Set value color ${hex}`}
                          style={{
                            width: '15px',
                            height: '15px',
                            borderRadius: '50%',
                            background: hex,
                            border:
                              (selectedField.color || '#111827').toLowerCase() === hex
                                ? '2px solid var(--primary, #6C5CE7)'
                                : '1px solid #94a3b8',
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Field Label Color */}
                  <div style={{ padding: '0.4rem 0.45rem', borderRadius: '8px', background: 'var(--bg-glass)', border: '1px solid var(--border-color)' }}>
                    <label style={{ display: 'block', fontSize: '0.66rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.25rem' }}>
                      Field Label Color
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', flexWrap: 'wrap' }}>
                      <input
                        type="color"
                        value={
                          selectedField.labelColor?.startsWith('#')
                            ? selectedField.labelColor
                            : selectedField.color?.startsWith('#')
                            ? selectedField.color
                            : '#111827'
                        }
                        onChange={(e) =>
                          handleUpdateField(selectedField.id, {
                            labelColor: e.target.value,
                            showLabel: true,
                          })
                        }
                        style={{ width: '28px', height: '22px', padding: '1px', borderRadius: '5px', cursor: 'pointer' }}
                      />
                      {QUICK_INK_COLORS.map((hex) => (
                        <button
                          key={`lbl-${hex}`}
                          type="button"
                          onClick={() =>
                            handleUpdateField(selectedField.id, {
                              labelColor: hex,
                              showLabel: true,
                            })
                          }
                          title={`Set field label color ${hex}`}
                          style={{
                            width: '15px',
                            height: '15px',
                            borderRadius: '50%',
                            background: hex,
                            border:
                              (selectedField.labelColor || selectedField.color || '#111827').toLowerCase() === hex
                                ? '2px solid var(--primary, #6C5CE7)'
                                : '1px solid #94a3b8',
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'minmax(145px, 1.3fr) minmax(115px, 1fr) auto',
                    gap: '0.5rem',
                    alignItems: 'end',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <label style={{ display: 'block', fontSize: '0.66rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '2px' }}>
                      Font Size ({pctToPt(selectedField.fontSizePct || 2.8, cardHeightPt, 1)} pt)
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', minWidth: 0 }}>
                      <input
                        type="range"
                        min="3.5"
                        max="22"
                        step="0.5"
                        value={pctToPt(selectedField.fontSizePct || 2.8, cardHeightPt, 1)}
                        onChange={(e) =>
                          handleUpdateField(selectedField.id, {
                            fontSizePct: ptToPct(e.target.value, cardHeightPt),
                          })
                        }
                        style={{ flex: 1, minWidth: 0, width: '100%', padding: 0 }}
                      />
                      <FontPtInput
                        value={pctToPt(selectedField.fontSizePct || 2.8, cardHeightPt, 1)}
                        onCommit={(pt) =>
                          handleUpdateField(selectedField.id, {
                            fontSizePct: ptToPct(pt, cardHeightPt),
                          })
                        }
                        style={{ width: '48px', flexShrink: 0, padding: '0.15rem 0.3rem', fontSize: '0.72rem' }}
                      />
                    </div>
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <label style={{ display: 'block', fontSize: '0.66rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '2px' }}>
                      Max Width ({pctToPt(selectedField.maxWidthPct || 65, cardWidthPt, 1)} pt)
                    </label>
                    <input
                      type="range"
                      min={Math.max(15, Math.round(cardWidthPt * 0.12))}
                      max={Math.round(cardWidthPt * 0.92)}
                      step="1"
                      value={pctToPt(selectedField.maxWidthPct || 65, cardWidthPt, 1)}
                      onChange={(e) =>
                        handleUpdateField(selectedField.id, {
                          maxWidthPct: ptToPct(e.target.value, cardWidthPt),
                        })
                      }
                      style={{ width: '100%', minWidth: 0, padding: 0 }}
                    />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', flexWrap: 'wrap' }}>
                    {['left', 'center', 'right'].map((al) => (
                      <button
                        key={al}
                        type="button"
                        className={`btn btn-sm ${(selectedField.align || 'left') === al ? 'btn-primary' : 'btn-outline'}`}
                        onClick={() => handleUpdateField(selectedField.id, { align: al })}
                        style={{ padding: '0.2rem 0.4rem', minHeight: '25px', fontSize: '0.68rem', textTransform: 'capitalize' }}
                      >
                        {al[0].toUpperCase()}
                      </button>
                    ))}
                    <button
                      type="button"
                      className={`btn btn-sm ${(selectedField.fontWeight || 700) >= 700 ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() =>
                        handleUpdateField(selectedField.id, {
                          fontWeight: (selectedField.fontWeight || 700) >= 700 ? 500 : 700,
                        })
                      }
                      style={{ padding: '0.2rem 0.45rem', minHeight: '25px', fontSize: '0.68rem' }}
                    >
                      Bold
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SchoolTemplateSettings;

