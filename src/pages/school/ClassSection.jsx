import React, { useState, useEffect } from 'react';
import { schoolApi } from '../../api/schoolApi';
import { Table } from '../../components/Table';
import { Modal } from '../../components/Modal';
import { NavbarProfileBadge } from '../../components/NavbarProfileBadge';
import {
  Layers,
  Plus,
  UserCheck,
  Edit2,
  Trash2,
  LayoutGrid,
  List,
  GraduationCap,
  Users,
  AlertCircle,
} from 'lucide-react';

export const ClassSection = () => {
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [pageError, setPageError] = useState('');
  const [viewMode, setViewMode] = useState('card'); // 'card' or 'table'
  const [selectedClassFilter, setSelectedClassFilter] = useState('');

  // Creation Modals
  const [isClassModalOpen, setIsClassModalOpen] = useState(false);
  const [classModalError, setClassModalError] = useState('');
  const [isSectionModalOpen, setIsSectionModalOpen] = useState(false);
  const [sectionModalError, setSectionModalError] = useState('');

  // Edit Modals
  const [isEditSectionModalOpen, setIsEditSectionModalOpen] = useState(false);
  const [editingSection, setEditingSection] = useState(null);
  const [editSectionClassId, setEditSectionClassId] = useState('');
  const [editSectionName, setEditSectionName] = useState('');
  const [editSectionTeacherId, setEditSectionTeacherId] = useState('');
  const [editError, setEditError] = useState('');

  const [isEditClassModalOpen, setIsEditClassModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [editClassName, setEditClassName] = useState('');
  const [editClassOrder, setEditClassOrder] = useState(0);
  const [editClassError, setEditClassError] = useState('');

  // Forms
  const [className, setClassName] = useState('');
  const [classOrder, setClassOrder] = useState(0);

  const [sectionClassId, setSectionClassId] = useState('');
  const [sectionName, setSectionName] = useState('');
  const [sectionTeacherId, setSectionTeacherId] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setPageError('');
      const [clsRes, secRes, tchRes, sesRes] = await Promise.all([
        schoolApi.getClasses(),
        schoolApi.getSections(),
        schoolApi.getTeachers(),
        schoolApi.getSessions(),
      ]);
      setClasses(clsRes.data.results || clsRes.data);
      setSections(secRes.data.results || secRes.data);
      setTeachers(tchRes.data.results || tchRes.data);
      setSessions(sesRes.data.results || sesRes.data);
    } catch (err) {
      console.error('Failed to load classes and sections:', err);
      setPageError('Failed to load classes and sections. Please refresh.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateClass = async (e) => {
    e.preventDefault();
    if (!className.trim()) {
      setClassModalError('Class name is required.');
      return;
    }
    setClassModalError('');
    try {
      await schoolApi.createClass({ name: className.trim(), order: Number(classOrder) || 0 });
      setIsClassModalOpen(false);
      setClassName('');
      setClassOrder(0);
      fetchData();
    } catch (err) {
      const data = err.response?.data;
      setClassModalError(data?.name?.[0] || data?.detail || data?.error || 'Failed to create class.');
    }
  };

  const handleCreateSection = async (e) => {
    e.preventDefault();
    if (!sectionClassId || !sectionName.trim()) {
      setSectionModalError('Please select a class and enter a section name.');
      return;
    }
    setSectionModalError('');
    try {
      await schoolApi.createSection({
        class_level: sectionClassId,
        name: sectionName.trim(),
        teacher: sectionTeacherId || null,
      });
      setIsSectionModalOpen(false);
      setSectionName('');
      setSectionTeacherId('');
      fetchData();
    } catch (err) {
      const data = err.response?.data;
      setSectionModalError(data?.name?.[0] || data?.detail || data?.error || 'Failed to create section.');
    }
  };

  // Section Edit Handlers
  const handleOpenEditSection = (section) => {
    setEditingSection(section);
    setEditSectionClassId(section.class_level || '');
    setEditSectionName(section.name || '');
    setEditSectionTeacherId(section.teacher || '');
    setEditError('');
    setIsEditSectionModalOpen(true);
  };

  const handleUpdateSection = async (e) => {
    e.preventDefault();
    if (!editingSection) return;
    try {
      setSubmitting(true);
      setEditError('');
      await schoolApi.updateSection(editingSection.id, {
        class_level: editSectionClassId,
        name: editSectionName.trim(),
        teacher: editSectionTeacherId ? editSectionTeacherId : null,
      });
      setIsEditSectionModalOpen(false);
      setEditingSection(null);
      await fetchData();
    } catch (err) {
      setEditError(err.response?.data?.detail || err.response?.data?.name?.[0] || 'Failed to update section.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSection = async (sectionId, displayName) => {
    if (!window.confirm(`Are you sure you want to delete section "${displayName}"?`)) return;
    setPageError('');
    try {
      await schoolApi.deleteSection(sectionId);
      await fetchData();
    } catch (err) {
      setPageError(err.response?.data?.detail || 'Cannot delete section with active students.');
    }
  };

  // Class Edit Handlers
  const handleOpenEditClass = (c) => {
    setEditingClass(c);
    setEditClassName(c.name || '');
    setEditClassOrder(c.order ?? 0);
    setEditClassError('');
    setIsEditClassModalOpen(true);
  };

  const handleUpdateClass = async (e) => {
    e.preventDefault();
    if (!editingClass) return;
    setEditClassError('');
    try {
      setSubmitting(true);
      await schoolApi.updateClass(editingClass.id, {
        name: editClassName.trim(),
        order: Number(editClassOrder) || 0,
      });
      setIsEditClassModalOpen(false);
      setEditingClass(null);
      await fetchData();
    } catch (err) {
      const data = err.response?.data;
      setEditClassError(data?.detail || data?.name?.[0] || 'Failed to update class.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteClass = async (classId, targetClassName) => {
    if (!window.confirm(`Are you sure you want to delete "${targetClassName}" and its sections?`)) return;
    setPageError('');
    try {
      await schoolApi.deleteClass(classId);
      if (String(selectedClassFilter) === String(classId)) {
        setSelectedClassFilter('');
      }
      await fetchData();
    } catch (err) {
      setPageError(err.response?.data?.detail || 'Cannot delete class with active students.');
    }
  };

  const classSectionRows = React.useMemo(() => {
    if (!selectedClassFilter) return [];
    const targetClasses = classes.filter((c) => String(c.id) === String(selectedClassFilter));

    const rows = [];
    targetClasses.forEach((c) => {
      const classSecs = sections.filter((s) => String(s.class_level) === String(c.id));
      if (classSecs.length > 0) {
        classSecs.forEach((sec) => {
          rows.push({
            id: `sec-${sec.id}`,
            class_id: c.id,
            class_name: c.name,
            section_id: sec.id,
            name: sec.name,
            teacher: sec.teacher,
            teacher_name: sec.teacher_name,
            has_section: true,
            raw_section: sec,
            raw_class: c,
          });
        });
      } else {
        // Class with no sections - show it in the table so all classes appear
        rows.push({
          id: `class-${c.id}`,
          class_id: c.id,
          class_name: c.name,
          section_id: null,
          name: null,
          teacher: null,
          teacher_name: null,
          has_section: false,
          raw_section: null,
          raw_class: c,
        });
      }
    });

    return rows;
  }, [classes, sections, selectedClassFilter]);

  const columns = [
    {
      header: 'Class',
      render: (row) => <strong style={{ color: 'var(--text-primary)' }}>{row.class_name}</strong>,
    },
    {
      header: 'Section',
      render: (row) =>
        row.has_section ? (
          <span className="badge badge-role">{row.name}</span>
        ) : (
          <span
            className="badge"
            style={{
              background: 'rgba(234, 179, 8, 0.12)',
              color: '#f59e0b',
              border: '1px dashed rgba(234, 179, 8, 0.4)',
              fontSize: '0.75rem',
            }}
          >
            No Sections
          </span>
        ),
    },
    {
      header: 'Assigned Class Teacher',
      render: (row) =>
        row.has_section ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <UserCheck size={16} color={row.teacher_name ? '#10b981' : '#6b7280'} />
            <span style={{ color: row.teacher_name ? 'var(--text-primary)' : 'var(--text-muted)' }}>
              {row.teacher_name || 'Unassigned'}
            </span>
          </div>
        ) : (
          <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>—</span>
        ),
    },
    {
      header: 'Actions',
      render: (row) =>
        row.has_section ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => handleOpenEditSection(row.raw_section)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
              title="Edit Section & Assigned Teacher"
            >
              <Edit2 size={13} /> Edit
            </button>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => handleDeleteSection(row.section_id, `${row.class_name} - ${row.name}`)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: '#f43f5e' }}
              title="Delete Section"
            >
              <Trash2 size={13} />
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {row.raw_class && (
              <>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleOpenEditClass(row.raw_class)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                  title="Edit Class"
                >
                  <Edit2 size={13} /> Edit
                </button>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleDeleteClass(row.class_id, row.class_name)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: '#f43f5e' }}
                  title="Delete Class"
                >
                  <Trash2 size={13} />
                </button>
              </>
            )}
          </div>
        ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <Layers size={28} color="#4f46e5" /> Classes & Sections Setup
          </h1>
          
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          {/* View Toggle */}
          <div className="view-toggle">
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === 'card' ? 'active' : ''}`}
              onClick={() => setViewMode('card')}
              title="Card Grid View"
            >
              <LayoutGrid size={15} /> Card View
            </button>
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === 'table' ? 'active' : ''}`}
              onClick={() => setViewMode('table')}
              title="Table View"
            >
              <List size={15} /> Table View
            </button>
          </div>

          <button className="btn btn-secondary" onClick={() => setIsClassModalOpen(true)}>
            <Plus size={16} /> Add Class
          </button>
          <button className="btn btn-primary" onClick={() => setIsSectionModalOpen(true)}>
            <Plus size={16} /> Add Section
          </button>
          <NavbarProfileBadge />
        </div>
      </div>

      {pageError && (
        <div
          className="badge-inactive"
          style={{
            padding: '0.75rem 1rem',
            borderRadius: 'var(--radius-md)',
            marginBottom: '1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.875rem',
          }}
        >
          <AlertCircle size={16} />
          <span>{pageError}</span>
        </div>
      )}

      {/* Active Academic Sessions Bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: '600' }}>Academic Sessions:</span>
        {sessions.map((ses) => (
          <span
            key={ses.id}
            className={`badge ${ses.is_active ? 'badge-role' : ''}`}
            style={{ padding: '0.22rem 0.6rem', fontSize: '0.74rem' }}
          >
            {ses.name} {ses.is_active ? '• Active' : ''}
          </span>
        ))}
      </div>

      {/* Academic Classes Overview Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 160px), 1fr))', gap: '0.6rem', marginBottom: '0.85rem' }}>
        {classes.map((c) => {
          const isSelected = String(selectedClassFilter) === String(c.id);
          const classSecCount = c.sections?.length || sections.filter((s) => String(s.class_level) === String(c.id)).length;
          return (
            <div
              key={c.id}
              className="glass-card"
              onClick={() => setSelectedClassFilter(isSelected ? '' : String(c.id))}
              style={{
                padding: '0.65rem 0.8rem',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                cursor: 'pointer',
                border: isSelected ? '1.5px solid var(--primary)' : undefined,
                background: isSelected ? 'rgba(79, 70, 229, 0.08)' : undefined,
                transition: 'all 0.2s ease',
              }}
              title={isSelected ? 'Click to hide sections' : `Click to view ${c.name} sections`}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ fontWeight: '700', color: 'var(--text-primary)', fontSize: '0.9rem' }}>{c.name}</div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenEditClass(c);
                    }}
                    style={{ color: 'var(--text-secondary)', padding: '0.15rem', cursor: 'pointer', background: 'none', border: 'none' }}
                    title="Edit Class Name"
                  >
                    <Edit2 size={13} />
                  </button>
                </div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>
                  {classSecCount} Sections • {c.student_count || 0} Students
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filter Bar for Classes & Sections */}
      <div className="glass-card filter-bar" style={{ padding: '0.85rem 1rem', marginBottom: '1.5rem' }}>
        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: '500' }}>Select Class:</span>
        <select
          className="filter-control"
          value={selectedClassFilter}
          onChange={(e) => setSelectedClassFilter(e.target.value)}
          style={{ minWidth: '180px' }}
        >
          <option value="">Select a Class to View Sections...</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        {selectedClassFilter && (
          <button className="btn btn-secondary btn-sm" onClick={() => setSelectedClassFilter('')}>
            Clear Selection
          </button>
        )}
      </div>

      {/* Conditional Rendering: Only show Class & Sections after a Class is clicked/selected */}
      {!selectedClassFilter ? (
        loading ? (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-secondary)' }}>
            Loading classes & sections...
          </div>
        ) : classes.length === 0 ? (
          <div className="glass-card" style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-secondary)' }}>
            No classes or sections found. Add a class to get started.
          </div>
        ) : (
          <div className="glass-card" style={{ textAlign: 'center', padding: '1.35rem 1rem', color: 'var(--text-secondary)' }}>
            <Layers size={26} style={{ margin: '0 auto 0.4rem', color: 'var(--primary, #6C5CE7)', opacity: 0.75 }} />
            <div style={{ fontWeight: '700', fontSize: '0.92rem', color: 'var(--text-primary)', marginBottom: '0.2rem' }}>
              Select a Class Above
            </div>
            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Click any class card above to view and manage its class &amp; section details.
            </p>
          </div>
        )
      ) : viewMode === 'card' ? (
        loading ? (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-secondary)' }}>
            Loading classes & sections...
          </div>
        ) : classSectionRows.length === 0 ? (
          <div className="glass-card" style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-secondary)' }}>
            No classes or sections found. Add a class to get started.
          </div>
        ) : (
          <div className="items-grid">
            {classSectionRows.map((row) => (
              <div key={row.id} className="entity-card">
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
                    <div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        {row.class_name}
                      </div>
                      <h4 style={{ margin: '0.2rem 0 0', fontSize: '1.1rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                        {row.has_section ? `Section ${row.name}` : 'No Sections'}
                      </h4>
                    </div>
                    {row.has_section ? (
                      <span className="badge badge-role" style={{ fontSize: '0.75rem' }}>
                        {row.class_name} - {row.name}
                      </span>
                    ) : (
                      <span
                        className="badge"
                        style={{
                          background: 'rgba(234, 179, 8, 0.12)',
                          color: '#f59e0b',
                          border: '1px dashed rgba(234, 179, 8, 0.4)',
                          fontSize: '0.75rem',
                        }}
                      >
                        0 Sections
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 0.75rem', background: 'var(--bg-card-subtle)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)', marginBottom: '0.75rem' }}>
                    <UserCheck size={16} color={row.teacher_name ? '#10b981' : 'var(--text-muted)'} style={{ flexShrink: 0 }} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Class Teacher:</div>
                      <div style={{ fontSize: '0.85rem', fontWeight: '600', color: row.teacher_name ? 'var(--text-primary)' : 'var(--text-muted)', wordBreak: 'break-word' }}>
                        {row.has_section ? (row.teacher_name || 'Unassigned') : 'No teacher assigned'}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="entity-card-actions">
                  {row.has_section ? (
                    <>
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{ flex: 1, justifyContent: 'center' }}
                        onClick={() => handleOpenEditSection(row.raw_section)}
                      >
                        <Edit2 size={13} /> Edit
                      </button>
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{ flex: 1, justifyContent: 'center', color: '#f43f5e' }}
                        onClick={() => handleDeleteSection(row.section_id, `${row.class_name} - ${row.name}`)}
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    </>
                  ) : (
                    row.raw_class && (
                      <>
                        <button
                          className="btn btn-secondary btn-sm"
                          style={{ flex: 1, justifyContent: 'center' }}
                          onClick={() => handleOpenEditClass(row.raw_class)}
                        >
                          <Edit2 size={13} /> Edit
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          style={{ flex: 1, justifyContent: 'center', color: '#f43f5e' }}
                          onClick={() => handleDeleteClass(row.class_id, row.class_name)}
                        >
                          <Trash2 size={13} /> Delete
                        </button>
                      </>
                    )
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <Table
          columns={columns}
          data={classSectionRows}
          loading={loading}
          emptyMessage="No classes or sections created yet. Add a class to get started."
        />
      )}

      {/* Edit Section Modal */}
      <Modal
        isOpen={isEditSectionModalOpen}
        onClose={() => setIsEditSectionModalOpen(false)}
        title={`Edit Section: ${editingSection?.class_name || ''} - Section ${editingSection?.name || ''}`}
        maxWidth="520px"
      >
        {editError && (
          <div style={{ background: 'rgba(244, 63, 94, 0.15)', color: 'var(--accent-rose, #e11d48)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem', fontSize: '0.85rem' }}>
            {editError}
          </div>
        )}

        <form onSubmit={handleUpdateSection}>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Academic Class *</label>
              <select
                className="form-control"
                value={editSectionClassId}
                onChange={(e) => setEditSectionClassId(e.target.value)}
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
              <label className="form-label">Section Name / Division *</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. A, B, or Aster"
                value={editSectionName}
                onChange={(e) => setEditSectionName(e.target.value)}
                required
              />
            </div>

            <div className="form-group form-grid-full">
              <label className="form-label">Assigned Class Teacher</label>
              <select
                className="form-control"
                value={editSectionTeacherId}
                onChange={(e) => setEditSectionTeacherId(e.target.value)}
              >
                <option value="">-- Unassigned (None) --</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.first_name} {t.last_name || ''} ({t.username || 'Teacher'})
                  </option>
                ))}
              </select>
              <small style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.35rem', display: 'block' }}>
                Assigning a teacher allows them to view, manage, and add students for this class and section.
              </small>
            </div>
          </div>

          <div className="modal-footer" style={{ background: 'transparent' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsEditSectionModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Updating...' : 'Update Section'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Class Modal */}
      <Modal
        isOpen={isEditClassModalOpen}
        onClose={() => {
          setIsEditClassModalOpen(false);
          setEditClassError('');
        }}
        title={`Edit Academic Class: ${editingClass?.name || ''}`}
        maxWidth="450px"
      >
        <form onSubmit={handleUpdateClass}>
          {editClassError && (
            <div className="badge-inactive" style={{ padding: '0.7rem 0.9rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem', fontSize: '0.85rem' }}>
              {editClassError}
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Class Name *</label>
            <input
              type="text"
              className="form-control"
              value={editClassName}
              onChange={(e) => setEditClassName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Sort Order</label>
            <input
              type="number"
              className="form-control"
              value={editClassOrder}
              onChange={(e) => setEditClassOrder(e.target.value)}
            />
          </div>

          <div className="modal-footer" style={{ background: 'transparent', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => {
                setIsEditClassModalOpen(false);
                handleDeleteClass(editingClass?.id, editingClass?.name);
              }}
            >
              <Trash2 size={14} /> Delete
            </button>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setIsEditClassModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Add Class Modal */}
      <Modal
        isOpen={isClassModalOpen}
        onClose={() => {
          setIsClassModalOpen(false);
          setClassModalError('');
        }}
        title="Add New Academic Class"
        maxWidth="450px"
      >
        <form onSubmit={handleCreateClass}>
          {classModalError && (
            <div className="badge-inactive" style={{ padding: '0.7rem 0.9rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem', fontSize: '0.85rem' }}>
              {classModalError}
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Class Name *</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. Class 10 or Class 8"
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Sort Order</label>
            <input
              type="number"
              className="form-control"
              placeholder="e.g. 10"
              value={classOrder}
              onChange={(e) => setClassOrder(e.target.value)}
            />
          </div>

          <div className="modal-footer" style={{ background: 'transparent' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsClassModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Section Modal */}
      <Modal
        isOpen={isSectionModalOpen}
        onClose={() => {
          setIsSectionModalOpen(false);
          setSectionModalError('');
        }}
        title="Add Section to Class"
        maxWidth="520px"
      >
        <form onSubmit={handleCreateSection}>
          {sectionModalError && (
            <div className="badge-inactive" style={{ padding: '0.7rem 0.9rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem', fontSize: '0.85rem' }}>
              {sectionModalError}
            </div>
          )}
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Class *</label>
              <select
                className="form-control"
                value={sectionClassId}
                onChange={(e) => setSectionClassId(e.target.value)}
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
              <label className="form-label">Section Name *</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. A, B, or Aster"
                value={sectionName}
                onChange={(e) => setSectionName(e.target.value)}
                required
              />
            </div>

            <div className="form-group form-grid-full">
              <label className="form-label">Assign Class Teacher</label>
              <select
                className="form-control"
                value={sectionTeacherId}
                onChange={(e) => setSectionTeacherId(e.target.value)}
              >
                <option value="">None / Assign Later</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.first_name} {t.last_name || ''} ({t.username || 'Teacher'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="modal-footer" style={{ background: 'transparent' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsSectionModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ClassSection;
