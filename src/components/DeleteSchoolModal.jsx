import React, { useState, useEffect } from 'react';
import { Modal } from './Modal';
import { AlertCircle, Trash2 } from 'lucide-react';

export const DeleteSchoolModal = ({
  isOpen,
  school,
  onClose,
  onConfirmDelete,
}) => {
  const [confirmText, setConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setConfirmText('');
      setError('');
      setDeleting(false);
    }
  }, [isOpen, school?.id]);

  if (!school) return null;

  const expectedCode = (school.code || school.name || '').trim();
  const isConfirmed =
    confirmText.trim().toLowerCase() === expectedCode.toLowerCase() ||
    confirmText.trim().toLowerCase() === (school.name || '').trim().toLowerCase();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isConfirmed) {
      setError(`Please type "${expectedCode}" to confirm permanent deletion.`);
      return;
    }
    setError('');
    setDeleting(true);
    try {
      await onConfirmDelete(school);
    } catch (err) {
      const msg =
        err?.response?.data?.detail ||
        err?.response?.data?.error ||
        err?.message ||
        'Failed to delete school and its data.';
      setError(String(msg));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !deleting && onClose()}
      title="Delete School & All Related Data"
      maxWidth="520px"
    >
      <form onSubmit={handleSubmit}>
        <div
          style={{
            background: 'rgba(244, 63, 94, 0.1)',
            border: '1px solid rgba(244, 63, 94, 0.35)',
            borderRadius: 'var(--radius-md)',
            padding: '0.9rem 1rem',
            marginBottom: '1rem',
            color: 'var(--text-primary)',
            fontSize: '0.86rem',
            lineHeight: 1.5,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              color: '#fb7185',
              fontWeight: '700',
              marginBottom: '0.4rem',
            }}
          >
            <AlertCircle size={17} />
            <span>Permanent Database Deletion Warning</span>
          </div>
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
            Deleting <strong style={{ color: 'var(--text-primary)' }}>{school.name}</strong> will permanently remove the school and <strong>all related records</strong> from the database:
          </p>
          <ul style={{ margin: '0.5rem 0 0 1.2rem', padding: 0, color: 'var(--text-secondary)', fontSize: '0.82rem' }}>
            <li>{school.total_students ?? 0} Student(s) &amp; uploaded photos</li>
            <li>{school.total_teachers ?? 0} Teacher(s) &amp; school/faculty login accounts</li>
            <li>All Classes, Sections &amp; Academic Sessions</li>
            <li>All ID Card Templates, Batches &amp; Payment records</li>
          </ul>
        </div>

        {error && (
          <div
            className="badge-inactive"
            style={{
              padding: '0.7rem 0.9rem',
              borderRadius: 'var(--radius-md)',
              marginBottom: '0.9rem',
              fontSize: '0.84rem',
            }}
          >
            {error}
          </div>
        )}

        <div className="form-group">
          <label className="form-label">
            Type <code style={{ color: '#fb7185', fontWeight: '700' }}>{expectedCode}</code> to confirm *
          </label>
          <input
            type="text"
            className="form-control"
            placeholder={expectedCode}
            value={confirmText}
            onChange={(e) => {
              setConfirmText(e.target.value);
              if (error) setError('');
            }}
            autoFocus
            disabled={deleting}
          />
        </div>

        <div className="modal-footer" style={{ background: 'transparent' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={deleting}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn-danger"
            disabled={!isConfirmed || deleting}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <Trash2 size={15} />
            <span>{deleting ? 'Deleting School & Data...' : 'Delete Permanently'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default DeleteSchoolModal;

