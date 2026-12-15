import React, { useState, useEffect } from 'react';
import { schoolApi } from '../../api/schoolApi';
import { Table } from '../../components/Table';
import { RefreshCw, ArrowRight, CheckCircle2, Plus, Sparkles } from 'lucide-react';

export const SessionChange = () => {
  const [sessions, setSessions] = useState([]);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [allStudents, setAllStudents] = useState([]);

  // Selection
  const [sourceSession, setSourceSession] = useState('');
  const [sourceClass, setSourceClass] = useState('');
  const [targetSession, setTargetSession] = useState('');
  const [targetClass, setTargetClass] = useState('');
  const [targetSection, setTargetSection] = useState('');

  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [activatingSession, setActivatingSession] = useState(false);
  const [resultMessage, setResultMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(true);

  // Quick session creation state
  const [creatingSession, setCreatingSession] = useState(false);
  const [isCustomSessionOpen, setIsCustomSessionOpen] = useState(false);
  const [customSessionName, setCustomSessionName] = useState('');

  useEffect(() => {
    fetchMetadata();
  }, []);

  const getNextSessionName = (sessionName) => {
    if (!sessionName) return '2026-2027';
    const match = sessionName.match(/^(\d{4})-(\d{4})$/);
    if (match) {
      const y1 = parseInt(match[1], 10) + 1;
      const y2 = parseInt(match[2], 10) + 1;
      return `${y1}-${y2}`;
    }
    const single = sessionName.match(/^(\d{4})$/);
    if (single) {
      return `${parseInt(single[1], 10) + 1}`;
    }
    return '';
  };

  const activeSessionObj = sessions.find((s) => s.is_active) || sessions[0];
  const suggestedNextName = activeSessionObj ? getNextSessionName(activeSessionObj.name) : '2026-2027';

  const fetchMetadata = async () => {
    try {
      setLoading(true);
      const [sesRes, clsRes, secRes, stuRes] = await Promise.all([
        schoolApi.getSessions(),
        schoolApi.getClasses(),
        schoolApi.getSections(),
        schoolApi.getStudents(),
      ]);
      const sesList = sesRes.data.results || sesRes.data;
      const clsList = clsRes.data.results || clsRes.data;
      const secList = secRes.data.results || secRes.data;
      setSessions(sesList);
      setClasses(clsList);
      setSections(secList);
      setAllStudents(stuRes.data.results || stuRes.data);

      const activeSes = sesList.find((s) => s.is_active) || sesList[0];
      if (activeSes) setSourceSession(activeSes.id);

      // Auto-select target session: select next session (excluding current/active session)
      const nextSes = sesList.find((s) => !s.is_active && String(s.id) !== String(activeSes?.id));
      if (nextSes) {
        setTargetSession(nextSes.id);
      } else {
        setTargetSession('');
      }

      if (clsList.length > 0) {
        setSourceClass(clsList[0].id);
        // Default target class to next class in order if available
        if (clsList.length > 1) {
          setTargetClass(clsList[1].id);
          const defaultSec = secList.find((sec) => String(sec.class_level) === String(clsList[1].id));
          if (defaultSec) setTargetSection(defaultSec.id);
        } else {
          setTargetClass(clsList[0].id);
          const defaultSec = secList.find((sec) => String(sec.class_level) === String(clsList[0].id));
          if (defaultSec) setTargetSection(defaultSec.id);
        }
      }
    } catch (err) {
      console.error('Failed to load session rollover metadata:', err);
      setErrorMessage('Failed to load academic sessions or class roster.');
    } finally {
      setLoading(false);
    }
  };

  const handleSourceSessionChange = (newSourceSessionId) => {
    setSourceSession(newSourceSessionId);
    setSelectedStudentIds([]);
    // If target session is now the same as source session, switch target session
    if (newSourceSessionId && newSourceSessionId !== '__UNASSIGNED__' && String(targetSession) === String(newSourceSessionId)) {
      const nextSes = sessions.find((s) => !s.is_active && String(s.id) !== String(newSourceSessionId));
      setTargetSession(nextSes ? nextSes.id : '');
    }
  };

  const handleSourceClassChange = (newClassId) => {
    setSourceClass(newClassId);
    setSelectedStudentIds([]);
    // Auto-advance target class to next grade level if available
    const currentIdx = classes.findIndex((c) => String(c.id) === String(newClassId));
    if (currentIdx !== -1 && currentIdx + 1 < classes.length) {
      const nextClassId = classes[currentIdx + 1].id;
      setTargetClass(nextClassId);
      const nextSec = sections.find((sec) => String(sec.class_level) === String(nextClassId));
      if (nextSec) setTargetSection(nextSec.id);
      else setTargetSection('');
    }
  };

  const handleCreateSession = async (nameToCreate) => {
    if (!nameToCreate || !nameToCreate.trim()) {
      setErrorMessage('Please enter a valid session name (e.g. 2026-2027).');
      return;
    }
    setCreatingSession(true);
    setErrorMessage('');
    try {
      const res = await schoolApi.createSession({
        name: nameToCreate.trim(),
        is_active: false,
      });
      const newSession = res.data;
      setSessions((prev) => [newSession, ...prev]);
      setTargetSession(newSession.id);
      setIsCustomSessionOpen(false);
      setCustomSessionName('');
    } catch (err) {
      setErrorMessage('Failed to create session: ' + (err.response?.data?.name?.[0] || err.response?.data?.detail || err.message));
    } finally {
      setCreatingSession(false);
    }
  };

  const handleActivateTargetSession = async (sessionIdToActivate) => {
    if (!sessionIdToActivate || sessionIdToActivate === '__UNASSIGNED__') return;
    setActivatingSession(true);
    setErrorMessage('');
    setResultMessage('');
    try {
      const res = await schoolApi.activateSession(sessionIdToActivate);
      setResultMessage(res.data?.message || 'Active academic session updated.');
      await fetchMetadata();
    } catch (err) {
      setErrorMessage(err.response?.data?.detail || 'Failed to activate academic session.');
    } finally {
      setActivatingSession(false);
    }
  };

  // Eligible students in source session and class
  const eligibleStudents = allStudents.filter((s) => {
    const matchSession =
      !sourceSession ||
      (sourceSession === '__UNASSIGNED__'
        ? !s.current_session
        : String(s.current_session) === String(sourceSession));
    const matchClass = !sourceClass || String(s.current_class) === String(sourceClass);
    return matchSession && matchClass;
  });

  const targetClassSections = sections.filter(
    (sec) => !targetClass || String(sec.class_level) === String(targetClass)
  );

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedStudentIds(eligibleStudents.map((s) => s.id));
    } else {
      setSelectedStudentIds([]);
    }
  };

  const handleToggle = (id) => {
    if (selectedStudentIds.includes(id)) {
      setSelectedStudentIds(selectedStudentIds.filter((sid) => sid !== id));
    } else {
      setSelectedStudentIds([...selectedStudentIds, id]);
    }
  };

  const handlePromote = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    if (selectedStudentIds.length === 0) {
      setErrorMessage('Please select at least one student to promote.');
      return;
    }
    if (!targetSession || !targetClass || (targetClassSections.length > 0 && !targetSection)) {
      setErrorMessage('Please specify target session, class, and section (if sections exist).');
      return;
    }

    setSubmitting(true);
    setResultMessage('');
    try {
      const res = await schoolApi.changeSession({
        student_ids: selectedStudentIds,
        target_session_id: Number(targetSession),
        target_class_id: Number(targetClass),
        target_section_id: targetSection ? Number(targetSection) : null,
      });
      setResultMessage(res.data.message);
      setSelectedStudentIds([]);
      // Refresh students
      const stuRes = await schoolApi.getStudents();
      setAllStudents(stuRes.data.results || stuRes.data);
    } catch (err) {
      setErrorMessage('Session promotion failed: ' + (err.response?.data?.detail || err.message));
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      header: (
        <input
          type="checkbox"
          checked={selectedStudentIds.length === eligibleStudents.length && eligibleStudents.length > 0}
          onChange={handleSelectAll}
        />
      ),
      render: (row) => (
        <input
          type="checkbox"
          checked={selectedStudentIds.includes(row.id)}
          onChange={() => handleToggle(row.id)}
        />
      ),
    },
    {
      header: 'Student Name',
      render: (row) => <strong style={{ color: 'var(--text-primary)' }}>{row.full_name}</strong>,
    },
    {
      header: 'Admission No',
      accessor: 'admission_number',
    },
    {
      header: 'Current Class & Section',
      render: (row) => `${row.class_name} - ${row.section_name}`,
    },
    {
      header: 'Roll No',
      accessor: 'roll_number',
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            <RefreshCw size={28} color="#4f46e5" /> Academic Session Rollover & Promotion
          </h1>
          <p className="page-subtitle">Batch promote or transfer students into a new academic year and updated class grades</p>
        </div>
      </div>

      {errorMessage && (
        <div
          className="badge-inactive"
          style={{
            padding: '0.85rem 1.15rem',
            borderRadius: 'var(--radius-md)',
            marginBottom: '1.25rem',
            fontSize: '0.875rem',
          }}
        >
          {errorMessage}
        </div>
      )}

      {resultMessage && (
        <div style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', padding: '1rem 1.25rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
          <CheckCircle2 size={20} />
          <div>
            <div style={{ fontWeight: '700' }}>Action Completed</div>
            <div style={{ fontSize: '0.875rem' }}>{resultMessage}</div>
          </div>
        </div>
      )}

      {/* Two Column Layout for Active Session & Session List */}
      <div className="details-grid" style={{ marginBottom: '2rem' }}>
        {/* Source Filter */}
        <div className="glass-card">
          <h3 style={{ fontSize: '1.05rem', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '1rem' }}>
            1. Select Source Cohort
          </h3>
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Source Session</label>
              <select
                className="form-control"
                value={sourceSession}
                onChange={(e) => handleSourceSessionChange(e.target.value)}
              >
                <option value="">All Sessions</option>
                <option value="__UNASSIGNED__">Unassigned / No Session</option>
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} {s.is_active ? '(Active)' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Source Class Grade</label>
              <select
                className="form-control"
                value={sourceClass}
                onChange={(e) => handleSourceClassChange(e.target.value)}
              >
                <option value="">All Classes</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Target Destination */}
        <div className="glass-card" style={{ border: '1px solid rgba(99, 102, 241, 0.3)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: '700', color: '#818cf8', margin: 0 }}>
              2. Choose Target Destination
            </h3>
            {!isCustomSessionOpen && (
              <button
                type="button"
                onClick={() => setIsCustomSessionOpen(true)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--primary)',
                  fontSize: '0.78rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                  padding: 0,
                }}
              >
                <Plus size={13} /> Add Custom Session
              </button>
            )}
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Target Session *</label>
              <select
                className="form-control"
                value={targetSession}
                onChange={(e) => {
                  if (e.target.value === '__CREATE_NEXT__') {
                    handleCreateSession(suggestedNextName);
                  } else {
                    setTargetSession(e.target.value);
                  }
                }}
                required
              >
                <option value="">Select Target Session...</option>
                {sessions
                  .filter(
                    (s) =>
                      !sourceSession ||
                      sourceSession === '__UNASSIGNED__' ||
                      String(s.id) !== String(sourceSession)
                  )
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.is_active ? '(Active)' : ''}
                    </option>
                  ))}
                {suggestedNextName && !sessions.some((s) => s.name === suggestedNextName && !s.is_active) && (
                  <option value="__CREATE_NEXT__" style={{ color: '#4f46e5', fontWeight: 'bold' }}>
                    + Create &amp; Select Next Session ({suggestedNextName})
                  </option>
                )}
              </select>

              {targetSession && !sessions.find((s) => String(s.id) === String(targetSession))?.is_active && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ marginTop: '0.45rem', fontSize: '0.76rem', width: '100%', justifyContent: 'center' }}
                  onClick={() => handleActivateTargetSession(targetSession)}
                  disabled={activatingSession}
                >
                  {activatingSession ? 'Activating...' : 'Set Target Session as Active Term'}
                </button>
              )}

              {/* Quick helper button if next session is not yet registered */}
              {suggestedNextName && !sessions.some((s) => s.name === suggestedNextName && !s.is_active) && !isCustomSessionOpen && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{
                    marginTop: '0.45rem',
                    fontSize: '0.78rem',
                    color: '#4f46e5',
                    borderColor: 'rgba(79, 70, 229, 0.4)',
                    background: 'rgba(79, 70, 229, 0.08)',
                    padding: '0.3rem 0.6rem',
                    width: '100%',
                    justifyContent: 'center',
                  }}
                  onClick={() => handleCreateSession(suggestedNextName)}
                  disabled={creatingSession}
                >
                  <Sparkles size={13} /> {creatingSession ? 'Adding...' : `Add Next Session (${suggestedNextName})`}
                </button>
              )}

              {/* Custom Session Input form */}
              {isCustomSessionOpen && (
                <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.5rem' }}>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. 2026-2027"
                    value={customSessionName}
                    onChange={(e) => setCustomSessionName(e.target.value)}
                    style={{ fontSize: '0.85rem', padding: '0.35rem 0.6rem' }}
                  />
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => handleCreateSession(customSessionName)}
                    disabled={creatingSession || !customSessionName.trim()}
                  >
                    {creatingSession ? 'Saving...' : 'Save'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setIsCustomSessionOpen(false);
                      setCustomSessionName('');
                    }}
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Target Class *</label>
              <select
                className="form-control"
                value={targetClass}
                onChange={(e) => {
                  const newTargetClass = e.target.value;
                  setTargetClass(newTargetClass);
                  const firstSec = sections.find((sec) => String(sec.class_level) === String(newTargetClass));
                  if (firstSec) setTargetSection(firstSec.id);
                  else setTargetSection('');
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
            <div className="form-group form-grid-full" style={{ marginBottom: 0 }}>
              <label className="form-label">
                Target Section {targetClassSections.length > 0 ? '*' : '(Optional — No sections in class)'}
              </label>
              <select
                className="form-control"
                value={targetSection}
                onChange={(e) => setTargetSection(e.target.value)}
                required={targetClassSections.length > 0}
                disabled={targetClassSections.length === 0}
              >
                <option value="">
                  {targetClassSections.length > 0 ? 'Select Section...' : 'No sections configured for this class'}
                </option>
                {targetClassSections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.class_name} - {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Student Selection Table */}
      <div className="section-header">
        <h2>
          Select Students to Promote ({selectedStudentIds.length} of {eligibleStudents.length} selected)
        </h2>
        <button
          className="btn btn-primary"
          onClick={handlePromote}
          disabled={submitting || selectedStudentIds.length === 0}
        >
          <ArrowRight size={16} /> {submitting ? 'Promoting...' : `Promote (${selectedStudentIds.length}) Students`}
        </button>
      </div>

      <Table
        columns={columns}
        data={eligibleStudents}
        loading={loading}
        emptyMessage="No students found in selected source session and class."
      />
    </div>
  );
};

export default SessionChange;
