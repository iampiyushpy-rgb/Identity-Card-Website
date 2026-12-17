import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Modal } from './Modal';
import { TemplateCardRenderer } from './TemplateCardRenderer';
import { idcardApi, pickSchoolTemplate } from '../api/idcardApi';
import { resolveStudentFieldValue } from '../utils/svgTemplateParser';
import {
  Printer,
  Phone,
  MapPin,
  Upload,
  CheckCircle2,
  SlidersHorizontal,
  ArrowLeftRight,
  RotateCcw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const MM_TO_PX = 96 / 25.4;
const PAGE_SETUP_STORAGE_KEY = 'idcard_print_page_setup_v1';

const PAGE_SIZE_PRESETS = {
  A4: { label: 'A4 (210 × 297 mm)', widthMm: 210, heightMm: 297 },
  A3: { label: 'A3 (297 × 420 mm)', widthMm: 297, heightMm: 420 },
  Letter: { label: 'Letter (216 × 279 mm)', widthMm: 215.9, heightMm: 279.4 },
  Legal: { label: 'Legal (216 × 356 mm)', widthMm: 215.9, heightMm: 355.6 },
  A5: { label: 'A5 (148 × 210 mm)', widthMm: 148, heightMm: 210 },
  '4x6': { label: '4×6 Photo (102 × 152 mm)', widthMm: 101.6, heightMm: 152.4 },
  CR80: { label: 'CR80 Card (54 × 86 mm)', widthMm: 54, heightMm: 86 },
  Custom: { label: 'Custom Page Size', widthMm: 210, heightMm: 297 },
};

const CARD_SIZE_PRESETS = [
  { id: '54x86', label: 'CR80 Vertical (54 × 86 mm)', widthMm: 54, heightMm: 86 },
  { id: '86x54', label: 'CR80 Horizontal (86 × 54 mm)', widthMm: 86, heightMm: 54 },
  { id: '55x88', label: 'Pocket Card (55 × 88 mm)', widthMm: 55, heightMm: 88 },
  { id: '65x95', label: 'Medium Pouch (65 × 95 mm)', widthMm: 65, heightMm: 95 },
  { id: '70x100', label: 'Large Pouch (70 × 100 mm)', widthMm: 70, heightMm: 100 },
  { id: 'custom', label: 'Custom Size (mm)' },
];

const DEFAULT_PAGE_SETUP = {
  pagePreset: 'A4',
  pageWidthMm: 210,
  pageHeightMm: 297,
  orientation: 'portrait',
  cardWidthMm: 54,
  cardHeightMm: 86,
  marginMm: 6,
  gapMm: 4,
};

const clampNum = (value, min, max, fallback) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
};

const loadStoredPageSetup = () => {
  try {
    const raw = localStorage.getItem(PAGE_SETUP_STORAGE_KEY);
    if (!raw) return { hasSaved: false, setup: DEFAULT_PAGE_SETUP };
    const parsed = JSON.parse(raw);
    return {
      hasSaved: true,
      setup: {
        pagePreset: PAGE_SIZE_PRESETS[parsed.pagePreset] ? parsed.pagePreset : 'A4',
        pageWidthMm: clampNum(parsed.pageWidthMm, 40, 800, 210),
        pageHeightMm: clampNum(parsed.pageHeightMm, 40, 800, 297),
        orientation: parsed.orientation === 'landscape' ? 'landscape' : 'portrait',
        cardWidthMm: clampNum(parsed.cardWidthMm, 25, 300, 54),
        cardHeightMm: clampNum(parsed.cardHeightMm, 25, 400, 86),
        marginMm: clampNum(parsed.marginMm, 0, 35, 6),
        gapMm: clampNum(parsed.gapMm, 0, 30, 4),
      },
    };
  } catch {
    return { hasSaved: false, setup: DEFAULT_PAGE_SETUP };
  }
};

const computePrintSheetLayout = (setup, activeSide) => {
  const sheetW = clampNum(setup.pageWidthMm, 40, 800, 210);
  const sheetH = clampNum(setup.pageHeightMm, 40, 800, 297);
  const cardW = clampNum(setup.cardWidthMm, 25, 300, 54);
  const cardH = clampNum(setup.cardHeightMm, 25, 400, 86);
  const margin = clampNum(setup.marginMm, 0, 35, 6);
  const gap = clampNum(setup.gapMm, 0, 30, 4);

  const availW = Math.max(10, sheetW - 2 * margin);
  const availH = Math.max(10, sheetH - 2 * margin);
  const cardExceedsPage = cardW > availW + 0.2 || cardH > availH + 0.2;

  if (activeSide !== 'both') {
    const cols = Math.max(1, Math.floor((availW + gap) / (cardW + gap)));
    const rows = Math.max(1, Math.floor((availH + gap) / (cardH + gap)));
    return {
      sheetW,
      sheetH,
      cardW,
      cardH,
      margin,
      gap,
      cols,
      rows,
      perPage: cols * rows,
      fitMode: 'single',
      cardExceedsPage,
    };
  }

  const pairRowW = cardW * 2 + gap;
  const pairColH = cardH * 2 + gap;

  if (pairRowW <= availW + 0.1 && cardH <= availH + 0.1) {
    const cols = Math.max(1, Math.floor((availW + gap) / (pairRowW + gap)));
    const rows = Math.max(1, Math.floor((availH + gap) / (cardH + gap)));
    return {
      sheetW,
      sheetH,
      cardW,
      cardH,
      margin,
      gap,
      cols,
      rows,
      perPage: cols * rows,
      fitMode: 'pair-row',
      cardExceedsPage,
    };
  }

  if (cardW <= availW + 0.1 && pairColH <= availH + 0.1) {
    const cols = Math.max(1, Math.floor((availW + gap) / (cardW + gap)));
    const rows = Math.max(1, Math.floor((availH + gap) / (pairColH + gap)));
    return {
      sheetW,
      sheetH,
      cardW,
      cardH,
      margin,
      gap,
      cols,
      rows,
      perPage: cols * rows,
      fitMode: 'pair-col',
      cardExceedsPage,
    };
  }

  const cols = Math.max(1, Math.floor((availW + gap) / (cardW + gap)));
  const rows = Math.max(1, Math.floor((availH + gap) / (cardH + gap)));
  return {
    sheetW,
    sheetH,
    cardW,
    cardH,
    margin,
    gap,
    cols,
    rows,
    perPage: cols * rows,
    fitMode: 'split',
    cardExceedsPage,
  };
};

const IDCardPassPair = ({
  person,
  school,
  user,
  isTeacher,
  activeSide,
  schoolTemplate,
  hasCustomFront,
  hasCustomBack,
  cardWidth = 320,
  cardHeight = null,
}) => {
  const schoolName = person.school_name || school?.name || user?.school_name || 'Institution';
  const sessionName = resolveStudentFieldValue('session_name', person, school);
  const className = resolveStudentFieldValue('class_name', person, school);
  const sectionName = resolveStudentFieldValue('section_name', person, school);
  const personName = resolveStudentFieldValue('full_name', person, school);
  const admissionNo = isTeacher
    ? resolveStudentFieldValue('employee_id', person, school)
    : resolveStudentFieldValue('admission_number', person, school);
  const rollNo = resolveStudentFieldValue('roll_number', person, school);
  const dob = resolveStudentFieldValue('dob', person, school);
  const bloodGroup = resolveStudentFieldValue('blood_group', person, school);
  const guardian =
    resolveStudentFieldValue('father_name', person, school) ||
    resolveStudentFieldValue('mother_name', person, school);
  const emergencyPhone =
    resolveStudentFieldValue('emergency_contact', person, school) ||
    person.school_phone ||
    school?.phone ||
    '';
  const schoolAddress = school?.address || person.school_address || '';
  const principalName = school?.principal_name || person.principal_name || '';
  const teacherDesignation = resolveStudentFieldValue('designation', person, school) || 'Faculty Teacher';
  const teacherQualification = resolveStudentFieldValue('qualification', person, school);
  const authorityTitle = 'Principal / Controller';

  const targetWidth = Number(cardWidth) || 320;
  const targetHeight =
    cardHeight && Number(cardHeight) > 0
      ? Number(cardHeight)
      : Math.round(targetWidth * (490 / 320));
  const scaleX = targetWidth / 320;
  const scaleY = targetHeight / 490;

  return (
    <>
      {/* FRONT CARD */}
      {(activeSide === 'front' || activeSide === 'both') && (
        <div className="id-card-unit front-unit">
          {hasCustomFront ? (
            <TemplateCardRenderer
              template={schoolTemplate}
              side="front"
              student={person}
              school={school}
              width={targetWidth}
              height={cardHeight}
              className="id-card-preview front-card"
            />
          ) : (
            <div
              className="print-card-frame"
              style={{
                width: `${targetWidth}px`,
                height: `${targetHeight}px`,
                position: 'relative',
                overflow: 'hidden',
                borderRadius: '14px',
                flexShrink: 0,
              }}
            >
              <div
                className="id-card-preview front-card is-scaled-card"
                style={{
                  borderColor: 'var(--primary, #4338ca)',
                  position: 'relative',
                  overflow: 'hidden',
                  width: '320px',
                  height: '490px',
                  minHeight: '490px',
                  transform: `scale(${scaleX}, ${scaleY})`,
                  transformOrigin: 'top left',
                }}
              >
              <div
                className="id-card-header"
                style={{
                  background: 'var(--id-header-gradient, linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4338ca 100%))',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                <div className="header-meta-row" style={{ justifyContent: 'center', position: 'relative', zIndex: 2 }}>
                  {sessionName && <span className="session-badge">SESSION {sessionName}</span>}
                </div>
                <div className="id-card-school-name" style={{ position: 'relative', zIndex: 2 }}>{schoolName}</div>
              </div>

              <div className="id-card-photo-container" style={{ position: 'relative', zIndex: 3 }}>
                <div className="photo-frame-wrap">
                  {person.photo ? (
                    <img
                      src={person.photo}
                      alt={personName}
                      className="id-card-photo"
                    />
                  ) : (
                    <div
                      className="id-card-photo fallback-avatar"
                      style={{
                        color: 'var(--primary, #4f46e5)',
                        background: 'var(--primary-light, rgba(79, 70, 229, 0.15))',
                      }}
                    >
                      {person.first_name ? person.first_name[0].toUpperCase() : 'S'}
                    </div>
                  )}
                </div>
              </div>

              <div className="id-card-student-name">{personName}</div>
              <div className="id-card-student-tag" style={{ color: 'var(--primary, #4f46e5)' }}>
                {isTeacher
                  ? teacherDesignation
                  : sectionName
                  ? `${className} • Section ${sectionName}`
                  : className}
              </div>

              <div className="id-card-details">
                {isTeacher ? (
                  <>
                    <div className="id-card-row">
                      <span className="id-card-label">Employee ID:</span>
                      <span className="id-card-val monospace-val">{admissionNo}</span>
                    </div>
                    <div className="id-card-row">
                      <span className="id-card-label">Designation:</span>
                      <span className="id-card-val">{teacherDesignation}</span>
                    </div>
                    <div className="id-card-row">
                      <span className="id-card-label">Qualification:</span>
                      <span className="id-card-val">{teacherQualification}</span>
                    </div>
                    <div className="id-card-row">
                      <span className="id-card-label">Date of Birth:</span>
                      <span className="id-card-val">{dob}</span>
                    </div>
                    <div className="id-card-row">
                      <span className="id-card-label">Blood Group:</span>
                      <span className="id-card-val blood-group-val">{bloodGroup}</span>
                    </div>
                    <div className="id-card-row">
                      <span className="id-card-label">Contact Phone:</span>
                      <span className="id-card-val monospace-val">{emergencyPhone}</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="id-card-row">
                      <span className="id-card-label">Admission No:</span>
                      <span className="id-card-val monospace-val">{admissionNo}</span>
                    </div>
                    <div className="id-card-row">
                      <span className="id-card-label">Roll Number:</span>
                      <span className="id-card-val">{rollNo}</span>
                    </div>
                    <div className="id-card-row">
                      <span className="id-card-label">Date of Birth:</span>
                      <span className="id-card-val">{dob}</span>
                    </div>
                    <div className="id-card-row">
                      <span className="id-card-label">Blood Group:</span>
                      <span className="id-card-val blood-group-val">{bloodGroup}</span>
                    </div>
                    <div className="id-card-row">
                      <span className="id-card-label">Parent / Guardian:</span>
                      <span className="id-card-val truncate-text">{guardian}</span>
                    </div>
                    <div className="id-card-row">
                      <span className="id-card-label">Emergency Phone:</span>
                      <span className="id-card-val monospace-val">{emergencyPhone}</span>
                    </div>
                  </>
                )}
              </div>

              <div className="id-card-footer" style={{ justifyContent: 'center', textAlign: 'center', position: 'relative', zIndex: 3 }}>
                <div className="signatory-box" style={{ textAlign: 'center' }}>
                  <div className="signature-line" style={{ margin: '0 auto 0.2rem' }} />
                  <div className="signatory-title">{authorityTitle}</div>
                  <div className="signatory-name">{principalName}</div>
                </div>
              </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* BACK CARD */}
      {(activeSide === 'back' || activeSide === 'both') && (
        <div className="id-card-unit back-unit">
          {hasCustomBack ? (
            <TemplateCardRenderer
              template={schoolTemplate}
              side="back"
              student={person}
              school={school}
              width={targetWidth}
              height={cardHeight}
              className="id-card-preview back-card"
            />
          ) : (
            <div
              className="print-card-frame"
              style={{
                width: `${targetWidth}px`,
                height: `${targetHeight}px`,
                position: 'relative',
                overflow: 'hidden',
                borderRadius: '14px',
                flexShrink: 0,
              }}
            >
              <div
                className="id-card-preview back-card is-scaled-card"
                style={{
                  borderColor: 'var(--primary, #4338ca)',
                  width: '320px',
                  height: '490px',
                  minHeight: '490px',
                  transform: `scale(${scaleX}, ${scaleY})`,
                  transformOrigin: 'top left',
                }}
              >
              <div className="id-card-magnetic-stripe" />

              <div className="back-card-header">
                <div className="back-institution-title">{schoolName}</div>
                <div className="back-pass-label">OFFICIAL PASS REGULATIONS</div>
              </div>

              <div className="back-card-content">
                <div className="back-rules-box">
                  <ul className="back-rules-list">
                    {[
                      'This identity card is institutional property and must be carried during school hours.',
                      'Non-transferable; any misuse or tampering renders the pass invalid.',
                      'Loss of pass must be reported immediately to the administrative office.',
                      'If found, please drop into any post box or return to the campus address below.',
                    ].map((rule, idx) => (
                      <li key={idx}>{rule}</li>
                    ))}
                  </ul>
                </div>

                <div className="back-meta-box">
                  <div className="back-meta-item">
                    <MapPin size={13} className="meta-icon" />
                    <span>{schoolAddress}</span>
                  </div>
                  <div className="back-meta-item">
                    <Phone size={13} className="meta-icon" />
                    <span>Emergency Dispatch: {emergencyPhone}</span>
                  </div>
                </div>
              </div>

              <div className="back-card-footer" style={{ justifyContent: 'center' }}>
                <span>Pass ID: <strong>{admissionNo}</strong></span>
              </div>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
};

export const IDCardPreviewModal = ({
  isOpen,
  onClose,
  student = null,
  students = null,
  school,
  targetType = 'student',
  onMarkPrinted = null,
}) => {
  const { user, role } = useAuth();
  const navigate = useNavigate();
  const [activeSide, setActiveSide] = useState('both'); // 'front', 'back', 'both'
  const [schoolTemplate, setSchoolTemplate] = useState(null);
  const [markingPrinted, setMarkingPrinted] = useState(false);
  const [showPageSetup, setShowPageSetup] = useState(false);
  const [{ hasSaved: hasSavedPageSetup, setup: initialPageSetup }] = useState(() => loadStoredPageSetup());
  const [pageSetup, setPageSetup] = useState(initialPageSetup);
  const [userEditedPageSetup, setUserEditedPageSetup] = useState(hasSavedPageSetup);

  const items = useMemo(() => {
    if (Array.isArray(students) && students.length > 0) return students;
    if (student) return [student];
    return [];
  }, [students, student]);

  const isTeacher = targetType === 'teacher';
  const isBatch = items.length > 1;
  const schoolId = items[0]?.school || school?.id || user?.school_id || user?.school;
  const canManageTemplate = role === 'admin' || role === 'school';

  useEffect(() => {
    if (!userEditedPageSetup) return;
    try {
      localStorage.setItem(PAGE_SETUP_STORAGE_KEY, JSON.stringify(pageSetup));
    } catch {
      // ignore storage errors
    }
  }, [pageSetup, userEditedPageSetup]);

  const updatePageSetup = (updater) => {
    setUserEditedPageSetup(true);
    setPageSetup((prev) => {
      const patch = typeof updater === 'function' ? updater(prev) : updater;
      return { ...prev, ...patch };
    });
  };

  useEffect(() => {
    if (isOpen && items.length > 0) {
      document.body.classList.add('has-print-portal');
    } else {
      document.body.classList.remove('has-print-portal');
    }
    return () => {
      document.body.classList.remove('has-print-portal');
    };
  }, [isOpen, items.length]);

  useEffect(() => {
    let cancelled = false;
    if (!isOpen || !schoolId) {
      setSchoolTemplate(null);
      return undefined;
    }

    idcardApi
      .getTemplates({ school_id: schoolId, target_type: targetType })
      .then((res) => {
        if (!cancelled) {
          const picked = pickSchoolTemplate(res?.data, schoolId, targetType);
          setSchoolTemplate(picked);
          if (!userEditedPageSetup && picked?.layout === 'horizontal') {
            setPageSetup((prev) => ({ ...prev, cardWidthMm: 86, cardHeightMm: 54 }));
          }
        }
      })
      .catch(() => {
        if (!cancelled) setSchoolTemplate(null);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, schoolId, targetType, userEditedPageSetup]);

  const printLayout = useMemo(
    () => computePrintSheetLayout(pageSetup, activeSide),
    [pageSetup, activeSide]
  );

  const printPages = useMemo(() => {
    const slots = [];
    if (activeSide === 'both' && printLayout.fitMode === 'split') {
      items.forEach((person, idx) => {
        slots.push({ key: `${person.id || idx}-front`, person, slotSide: 'front' });
        slots.push({ key: `${person.id || idx}-back`, person, slotSide: 'back' });
      });
    } else {
      items.forEach((person, idx) => {
        slots.push({ key: `${person.id || idx}-${activeSide}`, person, slotSide: activeSide });
      });
    }
    const pages = [];
    const step = Math.max(1, printLayout.perPage);
    for (let i = 0; i < slots.length; i += step) {
      pages.push(slots.slice(i, i + step));
    }
    return pages;
  }, [items, activeSide, printLayout]);

  if (!isOpen || items.length === 0) return null;

  const matchedCardPreset =
    CARD_SIZE_PRESETS.find(
      (p) =>
        p.id !== 'custom' &&
        Math.abs(p.widthMm - Number(pageSetup.cardWidthMm)) < 0.1 &&
        Math.abs(p.heightMm - Number(pageSetup.cardHeightMm)) < 0.1
    )?.id || 'custom';

  const handleSelectPagePreset = (presetKey) => {
    const preset = PAGE_SIZE_PRESETS[presetKey];
    if (!preset) return;
    if (presetKey === 'Custom') {
      updatePageSetup({ pagePreset: 'Custom' });
      return;
    }
    updatePageSetup((prev) => {
      const isLand = prev.orientation === 'landscape';
      const minSide = Math.min(preset.widthMm, preset.heightMm);
      const maxSide = Math.max(preset.widthMm, preset.heightMm);
      return {
        ...prev,
        pagePreset: presetKey,
        pageWidthMm: isLand ? maxSide : minSide,
        pageHeightMm: isLand ? minSide : maxSide,
      };
    });
  };

  const handleToggleOrientation = (nextOrientation) => {
    updatePageSetup((prev) => {
      if (prev.orientation === nextOrientation) return prev;
      const w = clampNum(prev.pageWidthMm, 40, 800, 210);
      const h = clampNum(prev.pageHeightMm, 40, 800, 297);
      return {
        ...prev,
        orientation: nextOrientation,
        pageWidthMm: nextOrientation === 'landscape' ? Math.max(w, h) : Math.min(w, h),
        pageHeightMm: nextOrientation === 'landscape' ? Math.min(w, h) : Math.max(w, h),
      };
    });
  };

  const handleSelectCardPreset = (presetId) => {
    const preset = CARD_SIZE_PRESETS.find((p) => p.id === presetId);
    if (!preset || preset.id === 'custom') return;
    updatePageSetup({
      cardWidthMm: preset.widthMm,
      cardHeightMm: preset.heightMm,
    });
  };

  const handleSwapCardDimensions = () => {
    updatePageSetup((prev) => ({
      ...prev,
      cardWidthMm: prev.cardHeightMm,
      cardHeightMm: prev.cardWidthMm,
    }));
  };

  const handleResetPageSetup = () => {
    try {
      localStorage.removeItem(PAGE_SETUP_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    setUserEditedPageSetup(false);
    setPageSetup(
      schoolTemplate?.layout === 'horizontal'
        ? { ...DEFAULT_PAGE_SETUP, cardWidthMm: 86, cardHeightMm: 54 }
        : DEFAULT_PAGE_SETUP
    );
  };

  const screenPreviewBaseWidth = isBatch
    ? printLayout.cardW > printLayout.cardH
      ? 260
      : 215
    : printLayout.cardW > printLayout.cardH
    ? 280
    : 225;
  const screenPreviewHeight = Math.round(
    screenPreviewBaseWidth * (printLayout.cardH / Math.max(1, printLayout.cardW))
  );
  const printCardWidthPx = Number((printLayout.cardW * MM_TO_PX).toFixed(2));
  const printCardHeightPx = Number((printLayout.cardH * MM_TO_PX).toFixed(2));

  const hasCustomFront = Boolean(
    schoolTemplate?.front_template || schoolTemplate?.front_svg_content
  );
  const hasCustomBack = Boolean(
    schoolTemplate?.back_template || schoolTemplate?.back_svg_content
  );

  const handleOpenTemplatePage = () => {
    const activePersonId = items[0]?.id;
    const personQuery = activePersonId ? `?personId=${encodeURIComponent(activePersonId)}` : '';
    onClose?.();
    if (isTeacher) {
      if (role === 'admin' && schoolId) {
        navigate(`/admin/schools/${schoolId}/teacher-template${personQuery}`);
      } else if (role === 'school') {
        navigate(`/school/teacher-template${personQuery}`);
      }
      return;
    }
    if (role === 'admin' && schoolId) {
      navigate(`/admin/schools/${schoolId}/template${personQuery}`);
    } else if (role === 'school') {
      navigate(`/school/template${personQuery}`);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleMarkOnly = async () => {
    if (!onMarkPrinted) return;
    setMarkingPrinted(true);
    try {
      await onMarkPrinted(items);
    } finally {
      setMarkingPrinted(false);
    }
  };

  const modalTitle = isBatch
    ? `Print ${isTeacher ? 'Teacher' : 'Student'} ID Cards (${items.length})`
    : onMarkPrinted
    ? `Print ${isTeacher ? 'Teacher' : 'Student'} ID Card`
    : isTeacher
    ? 'Teacher Identity Card'
    : 'Student Identity card';

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={modalTitle}
        maxWidth={isBatch ? '860px' : showPageSetup ? '720px' : '640px'}
        footer={
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              {`${items.length} ${isTeacher ? 'teacher' : 'student'}${items.length > 1 ? 's' : ''} • ${printLayout.perPage} ${
                printLayout.fitMode === 'pair-row' || printLayout.fitMode === 'pair-col' ? 'pairs' : 'cards'
              }/page • ${printPages.length} ${pageSetup.pagePreset} page${printPages.length > 1 ? 's' : ''}`}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginLeft: 'auto' }}>
              <button className="btn btn-secondary" onClick={onClose} disabled={markingPrinted}>
                Close
              </button>
              {onMarkPrinted && (
                <>
                  <button
                    className="btn btn-secondary"
                    onClick={handleMarkOnly}
                    disabled={markingPrinted}
                    title="Mark selected card(s) as Printed without opening print dialog"
                  >
                    <CheckCircle2 size={15} /> {markingPrinted ? 'Updating...' : 'Mark Printed Only'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handlePrint}
                    disabled={markingPrinted}
                    title="Open browser print dialog for the selected card(s)"
                  >
                    <Printer size={16} />{' '}
                    {isBatch ? `Print (${items.length})` : 'Print'}
                  </button>
                </>
              )}
            </div>
          </div>
        }
      >
        <div className="id-card-modal-body">
          {/* Top Control Bar: Side Switcher, Page Setup & Template Upload */}
          <div className="id-card-toolbar">
            <div className="id-card-view-pills">
              <button
                type="button"
                className={`id-card-pill ${activeSide === 'front' ? 'active' : ''}`}
                onClick={() => setActiveSide('front')}
              >
                Front Side
              </button>
              <button
                type="button"
                className={`id-card-pill ${activeSide === 'back' ? 'active' : ''}`}
                onClick={() => setActiveSide('back')}
              >
                Back Side
              </button>
              <button
                type="button"
                className={`id-card-pill ${activeSide === 'both' ? 'active' : ''}`}
                onClick={() => setActiveSide('both')}
              >
                Both Sides
              </button>
            </div>

            <div className="id-card-customizers" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`btn btn-sm ${showPageSetup ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setShowPageSetup((v) => !v)}
                title="Configure ID card height/width and sheet size (A4, A3, Letter, Custom)"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.35rem 0.7rem', fontSize: '0.76rem' }}
              >
                <SlidersHorizontal size={13} />
                <span>Page Setup</span>
                <span style={{ fontSize: '0.68rem', opacity: 0.85 }}>
                  ({printLayout.cardW}×{printLayout.cardH}mm • {pageSetup.pagePreset})
                </span>
              </button>

              {canManageTemplate && (
                <button
                  type="button"
                  className={`btn btn-sm ${hasCustomFront || hasCustomBack ? 'btn-primary' : 'btn-outline'}`}
                  onClick={handleOpenTemplatePage}
                  title={isTeacher ? 'Upload Teacher SVG/PNG ID Card Template for this school' : 'Upload Student SVG/PNG ID Card Template for this school'}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
                >
                  <Upload size={13} />
                  <span>{isTeacher ? 'Teacher Template' : 'Template'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Collapsible Page Setup Panel */}
          {showPageSetup && (
            <div
              style={{
                padding: '0.75rem 0.85rem',
                borderRadius: '12px',
                border: '1px solid var(--border-color)',
                background: 'var(--bg-glass)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.6rem',
                marginBottom: '0.65rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-primary)', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <SlidersHorizontal size={13} style={{ color: 'var(--primary)' }} />
                  Print Page &amp; ID Card Size Setup
                </span>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={handleResetPageSetup}
                  style={{ fontSize: '0.68rem', padding: '0.2rem 0.5rem', gap: '0.25rem' }}
                >
                  <RotateCcw size={11} /> Reset Default
                </button>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
                  gap: '0.5rem',
                  alignItems: 'end',
                }}
              >
                <div>
                  <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '3px' }}>
                    Paper / Sheet Size
                  </label>
                  <select
                    value={pageSetup.pagePreset}
                    onChange={(e) => handleSelectPagePreset(e.target.value)}
                    style={{ width: '100%', padding: '0.32rem 0.45rem', fontSize: '0.74rem' }}
                  >
                    {Object.entries(PAGE_SIZE_PRESETS).map(([key, info]) => (
                      <option key={key} value={key}>
                        {info.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '3px' }}>
                    Orientation
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.25rem' }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${pageSetup.orientation === 'portrait' ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => handleToggleOrientation('portrait')}
                      style={{ fontSize: '0.71rem', padding: '0.3rem 0.35rem', justifyContent: 'center' }}
                    >
                      Portrait
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${pageSetup.orientation === 'landscape' ? 'btn-primary' : 'btn-outline'}`}
                      onClick={() => handleToggleOrientation('landscape')}
                      style={{ fontSize: '0.71rem', padding: '0.3rem 0.35rem', justifyContent: 'center' }}
                    >
                      Landscape
                    </button>
                  </div>
                </div>

                {pageSetup.pagePreset === 'Custom' && (
                  <>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '3px' }}>
                        Page Width (mm)
                      </label>
                      <input
                        type="number"
                        min="40"
                        max="800"
                        step="1"
                        value={pageSetup.pageWidthMm}
                        onChange={(e) => {
                          const raw = e.target.value;
                          updatePageSetup({
                            pageWidthMm: raw === '' ? '' : Number(raw),
                            orientation:
                              Number(raw) > Number(pageSetup.pageHeightMm) ? 'landscape' : 'portrait',
                          });
                        }}
                        onBlur={() =>
                          updatePageSetup((prev) => ({
                            pageWidthMm: clampNum(prev.pageWidthMm, 40, 800, 210),
                          }))
                        }
                        style={{ width: '100%', padding: '0.3rem 0.45rem', fontSize: '0.74rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '3px' }}>
                        Page Height (mm)
                      </label>
                      <input
                        type="number"
                        min="40"
                        max="800"
                        step="1"
                        value={pageSetup.pageHeightMm}
                        onChange={(e) => {
                          const raw = e.target.value;
                          updatePageSetup({
                            pageHeightMm: raw === '' ? '' : Number(raw),
                            orientation:
                              Number(pageSetup.pageWidthMm) > Number(raw) ? 'landscape' : 'portrait',
                          });
                        }}
                        onBlur={() =>
                          updatePageSetup((prev) => ({
                            pageHeightMm: clampNum(prev.pageHeightMm, 40, 800, 297),
                          }))
                        }
                        style={{ width: '100%', padding: '0.3rem 0.45rem', fontSize: '0.74rem' }}
                      />
                    </div>
                  </>
                )}

                <div>
                  <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '3px' }}>
                    ID Card Preset
                  </label>
                  <select
                    value={matchedCardPreset}
                    onChange={(e) => handleSelectCardPreset(e.target.value)}
                    style={{ width: '100%', padding: '0.32rem 0.45rem', fontSize: '0.74rem' }}
                  >
                    {CARD_SIZE_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
                  gap: '0.5rem',
                  alignItems: 'end',
                }}
              >
                <div>
                  <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '3px' }}>
                    Card Width (mm)
                  </label>
                  <input
                    type="number"
                    min="25"
                    max="300"
                    step="0.5"
                    value={pageSetup.cardWidthMm}
                    onChange={(e) =>
                      updatePageSetup({
                        cardWidthMm: e.target.value === '' ? '' : Number(e.target.value),
                      })
                    }
                    onBlur={() =>
                      updatePageSetup((prev) => ({
                        cardWidthMm: clampNum(prev.cardWidthMm, 25, 300, 54),
                      }))
                    }
                    style={{ width: '100%', padding: '0.3rem 0.45rem', fontSize: '0.74rem' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '3px' }}>
                    Card Height (mm)
                  </label>
                  <div style={{ display: 'flex', gap: '0.25rem' }}>
                    <input
                      type="number"
                      min="25"
                      max="400"
                      step="0.5"
                      value={pageSetup.cardHeightMm}
                      onChange={(e) =>
                        updatePageSetup({
                          cardHeightMm: e.target.value === '' ? '' : Number(e.target.value),
                        })
                      }
                      onBlur={() =>
                        updatePageSetup((prev) => ({
                          cardHeightMm: clampNum(prev.cardHeightMm, 25, 400, 86),
                        }))
                      }
                      style={{ flex: 1, minWidth: 0, padding: '0.3rem 0.45rem', fontSize: '0.74rem' }}
                    />
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={handleSwapCardDimensions}
                      title="Swap ID Card Width & Height"
                      style={{ padding: '0.25rem 0.4rem', flexShrink: 0 }}
                    >
                      <ArrowLeftRight size={12} />
                    </button>
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '3px' }}>
                    Page Margin (mm)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="35"
                    step="0.5"
                    value={pageSetup.marginMm}
                    onChange={(e) =>
                      updatePageSetup({
                        marginMm: e.target.value === '' ? '' : Number(e.target.value),
                      })
                    }
                    onBlur={() =>
                      updatePageSetup((prev) => ({
                        marginMm: clampNum(prev.marginMm, 0, 35, 6),
                      }))
                    }
                    style={{ width: '100%', padding: '0.3rem 0.45rem', fontSize: '0.74rem' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '3px' }}>
                    Card Gap (mm)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="30"
                    step="0.5"
                    value={pageSetup.gapMm}
                    onChange={(e) =>
                      updatePageSetup({
                        gapMm: e.target.value === '' ? '' : Number(e.target.value),
                      })
                    }
                    onBlur={() =>
                      updatePageSetup((prev) => ({
                        gapMm: clampNum(prev.gapMm, 0, 30, 4),
                      }))
                    }
                    style={{ width: '100%', padding: '0.3rem 0.45rem', fontSize: '0.74rem' }}
                  />
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.4rem',
                  padding: '0.4rem 0.55rem',
                  borderRadius: '8px',
                  background: printLayout.cardExceedsPage
                    ? 'rgba(245, 158, 11, 0.14)'
                    : 'rgba(var(--primary-rgb, 108, 92, 231), 0.1)',
                  border: `1px solid ${
                    printLayout.cardExceedsPage
                      ? 'rgba(245, 158, 11, 0.4)'
                      : 'rgba(var(--primary-rgb, 108, 92, 231), 0.25)'
                  }`,
                  fontSize: '0.72rem',
                  color: 'var(--text-primary)',
                }}
              >
                <span>
                  Sheet: <strong>{printLayout.sheetW} × {printLayout.sheetH} mm</strong> • Card:{' '}
                  <strong>{printLayout.cardW} × {printLayout.cardH} mm</strong>
                </span>
                <span>
                  Fits{' '}
                  <strong>
                    {printLayout.cols} × {printLayout.rows} = {printLayout.perPage}{' '}
                    {printLayout.fitMode === 'pair-row' || printLayout.fitMode === 'pair-col'
                      ? 'pairs/page'
                      : 'cards/page'}
                  </strong>{' '}
                  • Total: <strong>{printPages.length} page{printPages.length > 1 ? 's' : ''}</strong>
                  {printLayout.fitMode === 'split' && activeSide === 'both' ? ' (Front/Back split per sheet)' : ''}
                </span>
              </div>
              {printLayout.cardExceedsPage && (
                <div style={{ fontSize: '0.7rem', color: '#f59e0b', fontWeight: 600 }}>
                  Selected card dimensions exceed printable page area — switch Paper Size/Orientation or reduce Card Size/Margin.
                </div>
              )}
            </div>
          )}

          {/* Screen Preview */}
          {isBatch ? (
            <div className="batch-print-preview-list">
              {items.map((person, idx) => {
                const displayName =
                  person.full_name || `${person.first_name || ''} ${person.last_name || ''}`.trim();
                const meta = isTeacher
                  ? `${person.employee_id || 'N/A'}${person.designation ? ` • ${person.designation}` : ''}`
                  : `${person.class_name || ''}${person.section_name ? ` - ${person.section_name}` : ''}${
                      person.admission_number ? ` • ${person.admission_number}` : ''
                    }`;
                return (
                  <div key={person.id || idx} className="batch-print-person-block">
                    <div className="batch-print-person-header">
                      <strong>
                        #{idx + 1} • {displayName}
                      </strong>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{meta}</span>
                    </div>
                    <div className={`id-cards-viewport side-${activeSide}`}>
                      <IDCardPassPair
                        person={person}
                        school={school}
                        user={user}
                        isTeacher={isTeacher}
                        activeSide={activeSide}
                        schoolTemplate={schoolTemplate}
                        hasCustomFront={hasCustomFront}
                        hasCustomBack={hasCustomBack}
                        cardWidth={screenPreviewBaseWidth}
                        cardHeight={screenPreviewHeight}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="printable-area">
              <div className={`id-cards-viewport side-${activeSide}`}>
                <IDCardPassPair
                  person={items[0]}
                  school={school}
                  user={user}
                  isTeacher={isTeacher}
                  activeSide={activeSide}
                  schoolTemplate={schoolTemplate}
                  hasCustomFront={hasCustomFront}
                  hasCustomBack={hasCustomBack}
                  cardWidth={screenPreviewBaseWidth}
                  cardHeight={screenPreviewHeight}
                />
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* Portal Print Sheet: Clean Multi-Page Browser Print Output for Single & Batch */}
      {createPortal(
        <div className="print-portal-sheet" aria-hidden="true">
          <style>{`
            @page {
              size: ${printLayout.sheetW}mm ${printLayout.sheetH}mm;
              margin: ${printLayout.margin}mm;
            }
          `}</style>
          <div className={`print-sheet-grid ${activeSide !== 'both' ? 'single-side' : ''}`}>
            {printPages.map((pageSlots, pageIdx) => (
              <div
                key={`print-page-${pageIdx}`}
                className="print-page-sheet"
                style={{
                  gridTemplateColumns: `repeat(${printLayout.cols}, auto)`,
                  gap: `${printLayout.gap}mm`,
                  breakAfter: pageIdx < printPages.length - 1 ? 'page' : 'auto',
                  pageBreakAfter: pageIdx < printPages.length - 1 ? 'always' : 'auto',
                }}
              >
                {pageSlots.map((slot) => (
                  <div
                    key={slot.key}
                    className={`print-person-pair ${
                      printLayout.fitMode === 'pair-col' ? 'is-stacked' : ''
                    }`}
                    style={{ gap: `${printLayout.gap}mm` }}
                  >
                    <IDCardPassPair
                      person={slot.person}
                      school={school}
                      user={user}
                      isTeacher={isTeacher}
                      activeSide={slot.slotSide}
                      schoolTemplate={schoolTemplate}
                      hasCustomFront={hasCustomFront}
                      hasCustomBack={hasCustomBack}
                      cardWidth={printCardWidthPx}
                      cardHeight={printCardHeightPx}
                    />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>,
        document.body
      )}
    </>
  );
};

export default IDCardPreviewModal;
