import React from 'react';
import { Modal } from './Modal';
import { PhotoCaptureInput } from './PhotoCaptureInput';
import { AlertCircle, Trash2 } from 'lucide-react';

export const EMPTY_TEACHER_FORM = {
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

export const buildTeacherFormData = (
  teacherForm,
  { schoolId, editingTeacher, photoFile, photoRemoved } = {}
) => {
  const fd = new FormData();
  if (!editingTeacher && schoolId) {
    fd.append('school', String(schoolId));
  }
  fd.append('first_name', (teacherForm.first_name || '').trim());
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

  if ((teacherForm.username || '').trim()) {
    fd.append('username', teacherForm.username.trim());
  }
  if ((teacherForm.password || '').trim()) {
    fd.append('password', teacherForm.password.trim());
  }
  if (photoFile) {
    fd.append('photo', photoFile);
  } else if (photoRemoved && editingTeacher) {
    fd.append('clear_photo', 'true');
  }

  return fd;
};

export const TeacherFormModal = ({
  isOpen,
  onClose,
  onSubmit,
  teacherForm,
  setTeacherForm,
  editingTeacher = null,
  onDelete = null,
  photoPreviewUrl = '',
  onPhotoSelected,
  onPhotoRemoved,
  formError = '',
  formSubmitting = false,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingTeacher ? `Edit Teacher: ${editingTeacher.full_name || editingTeacher.username}` : 'Add Faculty Teacher'}
      maxWidth="700px"
    >
      <form onSubmit={onSubmit}>
        {formError && (
          <div
            style={{
              marginBottom: '1rem',
              padding: '0.75rem',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(239, 68, 68, 0.14)',
              color: '#f87171',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <AlertCircle size={16} />
            <span>{formError}</span>
          </div>
        )}

        <div style={{ marginBottom: '1rem' }}>
          <PhotoCaptureInput
            photoPreview={photoPreviewUrl}
            onPhotoSelected={onPhotoSelected}
            onPhotoRemoved={onPhotoRemoved}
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
            {editingTeacher && onDelete && (
              <button
                type="button"
                className="btn btn-danger btn-sm"
                disabled={formSubmitting}
                onClick={() => onDelete(editingTeacher)}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
              >
                <Trash2 size={14} /> Delete Teacher
              </button>
            )}
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={formSubmitting}>
              {formSubmitting ? 'Saving...' : editingTeacher ? 'Update Teacher' : 'Save Teacher'}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
};

export default TeacherFormModal;
