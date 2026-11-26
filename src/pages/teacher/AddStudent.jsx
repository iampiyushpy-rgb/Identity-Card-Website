import React, { useState, useEffect } from 'react';
import { teacherApi } from '../../api/teacherApi';
import { UserPlus, ArrowLeft, CheckCircle2, AlertCircle, GraduationCap, User, Phone, IdCard } from 'lucide-react';
import { PhotoCaptureInput } from '../../components/PhotoCaptureInput';
import { useNavigate } from 'react-router-dom';

export const AddStudent = () => {
  const navigate = useNavigate();
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [sessions, setSessions] = useState([]);

  const [formData, setFormData] = useState({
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
  });

  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchAcademics();
  }, []);

  const fetchAcademics = async () => {
    try {
      const [clsRes, secRes, sesRes] = await Promise.all([
        teacherApi.getClasses(),
        teacherApi.getSections(),
        teacherApi.getSessions(),
      ]);
      const clsList = clsRes?.data?.results || clsRes?.data || [];
      const secList = secRes?.data?.results || secRes?.data || [];
      const sesList = sesRes?.data?.results || sesRes?.data || [];

      const safeCls = Array.isArray(clsList) ? clsList : [];
      const safeSec = Array.isArray(secList) ? secList : [];
      const safeSes = Array.isArray(sesList) ? sesList : [];
      const activeSessions = safeSes.filter((s) => s.is_active);

      setClasses(safeCls);
      setSections(safeSec);
      setSessions(activeSessions);

      const activeSes = activeSessions[0];
      if (activeSes) setFormData((prev) => ({ ...prev, current_session: activeSes.id }));
      if (safeCls.length > 0) {
        const defaultClassId = safeCls[0].id;
        const matchingSec = safeSec.find((sec) => String(sec.class_level) === String(defaultClassId));
        setFormData((prev) => ({
          ...prev,
          current_class: defaultClassId,
          current_section: matchingSec ? matchingSec.id : '',
        }));
      }
    } catch (err) {
      console.error('Failed to load classes for teacher admission:', err);
    }
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setError('Photo size exceeds 5MB. Please choose a smaller image.');
      return;
    }

    setPhotoFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setPhotoPreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!formData.first_name.trim()) {
      setError('Student first name is required.');
      return;
    }
    if (!formData.current_class) {
      setError('Please select a class.');
      return;
    }
    if (formData.emergency_contact && formData.emergency_contact.trim().length < 10) {
      setError('Please enter a valid 10-digit emergency contact phone number.');
      return;
    }

    setSubmitting(true);

    try {
      const data = new FormData();
      Object.entries(formData).forEach(([key, val]) => {
        if (val !== '' && val !== null && val !== undefined) {
          data.append(key, typeof val === 'string' ? val.trim() : val);
        }
      });
      if (photoFile) data.append('photo', photoFile);

      await teacherApi.createStudent(data);
      setSuccess('Student enrolled successfully! ID card is queued for generation.');
      setTimeout(() => {
        navigate('/teacher/students');
      }, 1500);
    } catch (err) {
      setError(
        err.response?.data?.first_name?.[0] ||
        err.response?.data?.current_class?.[0] ||
        err.response?.data?.admission_number?.[0] ||
        err.response?.data?.current_section?.[0] ||
        err.response?.data?.detail ||
        'Error admitting student. Please check your inputs and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '860px', margin: '0 auto', width: '100%' }}>
      <div style={{ marginBottom: '1.25rem' }}>
        <button className="btn btn-secondary btn-sm" onClick={() => navigate('/teacher/students')}>
          <ArrowLeft size={16} /> Back to Students
        </button>
      </div>

      <div className="page-header" style={{ marginBottom: '1.5rem' }}>
        <div>
          <h1 className="page-title">
            <UserPlus size={28} color="#4f46e5" /> Enroll Student
          </h1>
        </div>
      </div>

      {success && (
        <div style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', padding: '1rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <CheckCircle2 size={18} /> {success}
        </div>
      )}
      {error && (
        <div style={{ background: 'rgba(244, 63, 94, 0.15)', color: '#fb7185', padding: '1rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <AlertCircle size={18} /> {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* Card 1: Student Identity Information in 2-Column Grid */}
        <div className="form-card-section">
          <div className="form-card-header">
            <div className="form-card-header-left">
              <User size={18} color="#4f46e5" />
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
                placeholder="First name"
                value={formData.first_name}
                onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Last Name</label>
              <input
                type="text"
                className="form-control"
                placeholder="Last name"
                value={formData.last_name}
                onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Gender</label>
              <select
                className="form-control"
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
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
                value={formData.dob}
                onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
              />
            </div>

            <div className="form-group form-grid-full" style={{ marginBottom: 0 }}>
              <label className="form-label">Blood Group</label>
              <select
                className="form-control"
                value={formData.blood_group}
                onChange={(e) => setFormData({ ...formData, blood_group: e.target.value })}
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

        {/* Card 2: Academic Enrollment & Class Placement in 2-Column Grid */}
        <div className="form-card-section">
          <div className="form-card-header">
            <div className="form-card-header-left">
              <GraduationCap size={18} color="#06b6d4" />
              <div>
                <div className="form-card-title">Academic Enrollment</div>
              </div>
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Admission Number (Unique)</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. ADM-2025-501"
                value={formData.admission_number}
                onChange={(e) => setFormData({ ...formData, admission_number: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Roll No.</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. 15"
                value={formData.roll_number}
                onChange={(e) => setFormData({ ...formData, roll_number: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Class *</label>
              <select
                className="form-control"
                value={formData.current_class}
                onChange={(e) => {
                  const newClassId = e.target.value;
                  const matchingSec = sections.find((sec) => String(sec.class_level) === String(newClassId));
                  setFormData({
                    ...formData,
                    current_class: newClassId,
                    current_section: matchingSec ? matchingSec.id : '',
                  });
                }}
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
                value={formData.current_section}
                onChange={(e) => setFormData({ ...formData, current_section: e.target.value })}
              >
                <option value="">Select Section...</option>
                {sections
                  .filter((sec) => !formData.current_class || String(sec.class_level) === String(formData.current_class))
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.class_name} - {s.name}
                    </option>
                  ))}
              </select>
            </div>

            <div className="form-group form-grid-full" style={{ marginBottom: 0 }}>
              <label className="form-label">Academic Session</label>
              <select
                className="form-control"
                value={formData.current_session}
                onChange={(e) => setFormData({ ...formData, current_session: e.target.value })}
              >
                {sessions.length > 0 ? (
                  sessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} (Active Term)
                    </option>
                  ))
                ) : (
                  <option value="">No active session</option>
                )}
              </select>
            </div>
          </div>
        </div>

        {/* Card 3: Guardian & Contact Details in 2-Column Grid */}
        <div className="form-card-section">
          <div className="form-card-header">
            <div className="form-card-header-left">
              <Phone size={18} color="#10b981" />
              <div>
                <div className="form-card-title">Guardian & Contact Information</div>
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
                value={formData.father_name}
                onChange={(e) => setFormData({ ...formData, father_name: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Mob No.</label>
              <input
                type="text"
                className="form-control"
                placeholder="10-digit mobile number"
                value={formData.emergency_contact}
                onChange={(e) => setFormData({ ...formData, emergency_contact: e.target.value })}
              />
            </div>

            <div className="form-group form-grid-full" style={{ marginBottom: 0 }}>
              <label className="form-label">Residential Address</label>
              <textarea
                className="form-control"
                rows={2}
                placeholder="Full residential street address..."
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* Card 4: Student Identification Photo */}
        <div className="form-card-section">
          <div className="form-card-header">
            <div className="form-card-header-left">
              <IdCard size={18} color="#f59e0b" />
              <div>
                <div className="form-card-title">Student Photo</div>
              </div>
            </div>
          </div>

          <PhotoCaptureInput
            photoPreview={photoPreview}
            photoNumber={formData.photo_number}
            onPhotoNumberChange={(val) => setFormData({ ...formData, photo_number: val })}
            onPhotoSelected={(file, dataUrl) => {
              setPhotoFile(file);
              setPhotoPreview(dataUrl);
              setError('');
            }}
            onPhotoRemoved={() => {
              setPhotoFile(null);
              setPhotoPreview(null);
            }}
          />
        </div>

        {/* Form Action Controls */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/teacher/students')}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Admitting Student...' : 'Admit & Generate ID Card'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddStudent;
