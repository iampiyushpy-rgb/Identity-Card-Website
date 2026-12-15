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
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const IDCardPassPair = ({
  person,
  school,
  user,
  isTeacher,
  activeSide,
  schoolTemplate,
  hasCustomFront,
  hasCustomBack,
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
              width={320}
              className="id-card-preview front-card"
            />
          ) : (
            <div className="id-card-preview front-card" style={{ borderColor: 'var(--primary, #4338ca)', position: 'relative', overflow: 'hidden' }}>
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
              width={320}
              className="id-card-preview back-card"
            />
          ) : (
            <div className="id-card-preview back-card" style={{ borderColor: 'var(--primary, #4338ca)' }}>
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
          setSchoolTemplate(pickSchoolTemplate(res?.data, schoolId, targetType));
        }
      })
      .catch(() => {
        if (!cancelled) setSchoolTemplate(null);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, schoolId, targetType]);

  if (!isOpen || items.length === 0) return null;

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

  const handlePrint = async () => {
    window.print();
    if (onMarkPrinted) {
      setMarkingPrinted(true);
      try {
        await onMarkPrinted(items);
      } finally {
        setMarkingPrinted(false);
      }
    }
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
        maxWidth={isBatch ? '920px' : '820px'}
        footer={
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {isBatch
                ? `All ${items.length} selected ${isTeacher ? 'teachers' : 'students'} included in print sheet`
                : ''}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginLeft: 'auto' }}>
              <button className="btn btn-secondary" onClick={onClose} disabled={markingPrinted}>
                Close
              </button>
              {onMarkPrinted && (
                <button
                  className="btn btn-secondary"
                  onClick={handleMarkOnly}
                  disabled={markingPrinted}
                  title="Mark selected card(s) as Printed without opening print dialog"
                >
                  <CheckCircle2 size={15} /> {markingPrinted ? 'Updating...' : 'Mark Printed Only'}
                </button>
              )}
              <button className="btn btn-primary" onClick={handlePrint} disabled={markingPrinted}>
                <Printer size={16} />{' '}
                {onMarkPrinted
                  ? isBatch
                    ? `Print All (${items.length}) & Mark Printed`
                    : 'Print & Mark Printed'
                  : 'Print ID Pass'}
              </button>
            </div>
          </div>
        }
      >
        <div className="id-card-modal-body">
          {/* Top Control Bar: Side Switcher & Template Upload */}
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

            {canManageTemplate && (
              <div className="id-card-customizers">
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
              </div>
            )}
          </div>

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
                />
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* Portal Print Sheet: Clean Multi-Page Browser Print Output for Single & Batch */}
      {createPortal(
        <div className="print-portal-sheet" aria-hidden="true">
          <div className={`print-sheet-grid ${activeSide !== 'both' ? 'single-side' : ''}`}>
            {items.map((person, idx) => (
              <div key={person.id || idx} className="print-person-pair">
                <IDCardPassPair
                  person={person}
                  school={school}
                  user={user}
                  isTeacher={isTeacher}
                  activeSide={activeSide}
                  schoolTemplate={schoolTemplate}
                  hasCustomFront={hasCustomFront}
                  hasCustomBack={hasCustomBack}
                />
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
