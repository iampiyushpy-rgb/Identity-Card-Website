import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from './Modal';
import { TemplateCardRenderer } from './TemplateCardRenderer';
import { idcardApi, pickSchoolTemplate } from '../api/idcardApi';
import {
  Printer,
  Phone,
  MapPin,
  Upload,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const IDCardPreviewModal = ({ isOpen, onClose, student, school }) => {
  const { user, role } = useAuth();
  const navigate = useNavigate();
  const [activeSide, setActiveSide] = useState('both'); // 'front', 'back', 'both'
  const [schoolTemplate, setSchoolTemplate] = useState(null);

  const schoolId = student?.school || school?.id || user?.school;
  const canManageTemplate = role === 'admin' || role === 'school';

  useEffect(() => {
    let cancelled = false;
    if (!isOpen || !schoolId) {
      setSchoolTemplate(null);
      return undefined;
    }

    idcardApi
      .getTemplates({ school_id: schoolId })
      .then((res) => {
        if (!cancelled) {
          setSchoolTemplate(pickSchoolTemplate(res?.data, schoolId));
        }
      })
      .catch(() => {
        if (!cancelled) setSchoolTemplate(null);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, schoolId]);

  if (!student) return null;

  const hasCustomFront = Boolean(
    schoolTemplate?.front_template || schoolTemplate?.front_svg_content
  );
  const hasCustomBack = Boolean(
    schoolTemplate?.back_template || schoolTemplate?.back_svg_content
  );

  const handleOpenTemplatePage = () => {
    onClose?.();
    if (role === 'admin' && schoolId) {
      navigate(`/admin/schools/${schoolId}/template`);
    } else if (role === 'school') {
      navigate('/school/template');
    }
  };

  const schoolName = student.school_name || school?.name || user?.school_name || "Delhi Public International Academy";
  const sessionName = student.session_name || "2026-2027";
  const className = student.class_name || "Class X";
  const sectionName = student.section_name || "A";
  const studentName = student.full_name || `${student.first_name || ''} ${student.last_name || ''}`.trim() || "Student Name";
  const admissionNo = student.admission_number || "TR-2026-001";
  const rollNo = student.roll_number || "12";
  const dob = student.dob || "2010-04-15";
  const bloodGroup = student.blood_group || "B+";
  const guardian = student.father_name || student.mother_name || "Guardian Name";
  const emergencyPhone = student.emergency_contact || "+91 98765 43210";
  const schoolAddress = school?.address || student.school_address || "Institutional Campus, Knowledge Park, City";
  const principalName = school?.principal_name || "Dr. S. K. Sharma";
  const authorityTitle = "Principal / Controller";

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Student Identity card"
      maxWidth="820px"
      footer={
        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', width: '100%', gap: '0.5rem' }}>
          <button className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
          <button className="btn btn-primary" onClick={handlePrint}>
            <Printer size={16} /> Print ID Pass
          </button>
        </div>
      }
    >
      <div className="id-card-modal-body">
        {/* Top Control Bar: Side Switcher & Template Upload */}
        <div className="id-card-toolbar">
          {/* Side Toggle Buttons */}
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
              {/* Upload / Configure School Template */}
              <button
                type="button"
                className={`btn btn-sm ${hasCustomFront || hasCustomBack ? 'btn-primary' : 'btn-outline'}`}
                onClick={handleOpenTemplatePage}
                title="Upload SVG/PNG ID Card Template for this school"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
              >
                <Upload size={13} />
                <span>Template</span>
              </button>
            </div>
          )}
        </div>

        {/* Card Stage / Printable Area */}
        <div className="printable-area">
          <div className={`id-cards-viewport side-${activeSide}`}>
            {/* FRONT CARD */}
            {(activeSide === 'front' || activeSide === 'both') && (
              <div className="id-card-unit front-unit">
                {hasCustomFront ? (
                  <TemplateCardRenderer
                    template={schoolTemplate}
                    side="front"
                    student={student}
                    school={school}
                    width={320}
                    className="id-card-preview front-card"
                  />
                ) : (
                  <div className="id-card-preview front-card" style={{ borderColor: 'var(--primary, #4338ca)', position: 'relative', overflow: 'hidden' }}>
                    {/* Institution Header */}
                    <div
                      className="id-card-header"
                      style={{
                        background: 'var(--id-header-gradient, linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4338ca 100%))',
                        position: 'relative',
                        overflow: 'hidden',
                      }}
                    >
                      <div className="header-meta-row" style={{ justifyContent: 'center', position: 'relative', zIndex: 2 }}>
                        <span className="session-badge">SESSION {sessionName}</span>
                      </div>
                      <div className="id-card-school-name" style={{ position: 'relative', zIndex: 2 }}>{schoolName}</div>
                    </div>

                    {/* Student Photo */}
                    <div className="id-card-photo-container" style={{ position: 'relative', zIndex: 3 }}>
                      <div className="photo-frame-wrap">
                        {student.photo ? (
                          <img
                            src={student.photo}
                            alt={studentName}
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
                            {student.first_name ? student.first_name[0].toUpperCase() : 'S'}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Student Name & Class Tag */}
                    <div className="id-card-student-name">{studentName}</div>
                    <div className="id-card-student-tag" style={{ color: 'var(--primary, #4f46e5)' }}>
                      {className} • Section {sectionName}
                    </div>

                    {/* Detailed Attributes Grid */}
                    <div className="id-card-details">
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
                    </div>

                    {/* Card Footer with Signatory */}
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
                    student={student}
                    school={school}
                    width={320}
                    className="id-card-preview back-card"
                  />
                ) : (
                  <div className="id-card-preview back-card" style={{ borderColor: 'var(--primary, #4338ca)' }}>
                    {/* Top Magnetic Stripe Simulation */}
                    <div className="id-card-magnetic-stripe" />

                    {/* Back Header Banner */}
                    <div className="back-card-header">
                      <div className="back-institution-title">{schoolName}</div>
                      <div className="back-pass-label">OFFICIAL PASS REGULATIONS</div>
                    </div>

                    {/* Terms & Regulations */}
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

                      {/* School Address & Helpline */}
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

                    {/* Back Footer Strip */}
                    <div className="back-card-footer" style={{ justifyContent: 'center' }}>
                      <span>Pass ID: <strong>{admissionNo}</strong></span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default IDCardPreviewModal;
