// src/pages/Assignments.js
import './style.css';
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FiUpload, FiDownload, FiCheck, FiClock, FiArrowLeft, FiPlus } from 'react-icons/fi';
import Sidebar from '../../components/Sidebar';
import API from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export default function Assignments() {
  const { courseId } = useParams();
  const navigate     = useNavigate();
  const { user }     = useAuth();
  const isTeacher    = user?.role === 'teacher' || user?.role === 'admin';

  const [assignments, setAssignments] = useState([]);
  const [course,      setCourse]      = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [showCreate,  setShowCreate]  = useState(false);
  const [showGrade,   setShowGrade]   = useState(null);
  const [form,        setForm]        = useState({ title: '', description: '', due_date: '', max_marks: 100 });
  const [saving,      setSaving]      = useState(false);
  const [gradeForm,   setGradeForm]   = useState({});

  useEffect(() => { fetchAll(); }, [courseId]);

  const fetchAll = async () => {
    try {
      const [aRes, cRes] = await Promise.all([
        API.get(`/assignments/course/${courseId}`),
        API.get(`/courses/${courseId}`),
      ]);
      setAssignments(aRes.data.data || []);
      setCourse(cRes.data.data);
    } catch { toast.error('Failed to load.'); }
    finally { setLoading(false); }
  };

  const handleSubmit = async (assignmentId, file) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      await API.post(`/assignments/${assignmentId}/submit`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('Assignment submitted!');
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed.');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.title || !form.due_date) return toast.error('Title and due date required.');
    setSaving(true);
    try {
      await API.post('/assignments', { ...form, course_id: parseInt(courseId) });
      toast.success('Assignment created!');
      setShowCreate(false);
      setForm({ title: '', description: '', due_date: '', max_marks: 100 });
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create.');
    } finally { setSaving(false); }
  };

  const loadSubmissions = async (assignment) => {
    try {
      const res = await API.get(`/assignments/${assignment.assignment_id}/submissions`);
      setShowGrade({ assignment, submissions: res.data.data || [] });
      const gf = {};
      (res.data.data || []).forEach(s => {
        gf[s.submission_id] = { marks: s.marks_obtained ?? '', feedback: s.feedback || '' };
      });
      setGradeForm(gf);
    } catch { toast.error('Failed to load submissions.'); }
  };

  const handleGrade = async (submissionId) => {
    const g = gradeForm[submissionId];
    if (g.marks === '') return toast.error('Enter marks first.');
    try {
      await API.put(`/assignments/submissions/${submissionId}/grade`, {
        marks_obtained: parseInt(g.marks),
        feedback: g.feedback
      });
      toast.success('Graded!');
      loadSubmissions(showGrade.assignment);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Grading failed.');
    }
  };

  if (loading) return (
    <div className="layout"><Sidebar />
      <main className="main-content"><div className="loading-page"><div className="spinner" /></div></main>
    </div>
  );

  return (
    <div className="layout">
      <Sidebar />
      <main className="main-content">
        <button className="btn btn-outline btn-sm" style={{ marginBottom: 16 }} onClick={() => navigate(-1)}>
          <FiArrowLeft /> Back
        </button>

        <div className="page-header">
          <div>
            <h1 className="page-title">Assignments</h1>
            <p className="page-subtitle">{course?.title}</p>
          </div>
          {isTeacher && (
            <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
              <FiPlus /> Create Assignment
            </button>
          )}
        </div>

        {assignments.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              
              <h3>No assignments yet</h3>
              <p>{isTeacher ? 'Create your first assignment!' : 'No assignments posted yet.'}</p>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {assignments.map(a => (
              <div key={a.assignment_id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6, flexWrap: 'wrap' }}>
                      <h3 style={{ fontWeight: 700, fontSize: 16 }}>{a.title}</h3>
                      {!isTeacher && a.my_submission && (
                        a.my_submission.marks_obtained !== null
                          ? <span className="badge badge-green">Graded: {a.my_submission.marks_obtained}/{a.max_marks}</span>
                          : a.my_submission.is_late
                            ? <span className="badge badge-orange">Late Submission</span>
                            : <span className="badge badge-blue">Submitted</span>
                      )}
                      {a.is_expired && !a.my_submission && <span className="badge badge-gray">Expired</span>}
                      {!a.is_expired && !a.my_submission && <span className="badge badge-green">Open</span>}
                    </div>
                    {a.description && <p style={{ fontSize: 13, color: '#64748B', marginBottom: 8 }}>{a.description}</p>}
                    <div style={{ display: 'flex', gap: 16, fontSize: 12, color: '#94A3B8', flexWrap: 'wrap' }}>
                      <span><FiClock style={{ verticalAlign: 'middle' }} /> Due: {new Date(a.due_date).toLocaleString()}</span>
                      <span>Max: {a.max_marks} marks</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                    {!isTeacher && !a.my_submission && !a.is_expired && (
                      <label className="btn btn-primary btn-sm" style={{ cursor: 'pointer' }}>
                        <FiUpload /> Submit
                        <input type="file" hidden onChange={e => handleSubmit(a.assignment_id, e.target.files[0])} />
                      </label>
                    )}
                    {isTeacher && (
                      <button className="btn btn-primary btn-sm" onClick={() => loadSubmissions(a)}>
                        View Submissions
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* CREATE MODAL */}
        {showCreate && (
          <div className="modal-overlay" onClick={() => setShowCreate(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">Create Assignment</h3>
                <button className="modal-close" onClick={() => setShowCreate(false)}>×</button>
              </div>
              <form onSubmit={handleCreate}>
                <div className="form-group">
                  <label className="form-label">Title *</label>
                  <input className="form-control" placeholder="e.g. Lab Report 1"
                    value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-control" rows={3} placeholder="Instructions for students..."
                    value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Due Date *</label>
                    <input type="datetime-local" className="form-control"
                      value={form.due_date} onChange={e => setForm({ ...form, due_date: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Max Marks</label>
                    <input type="number" className="form-control" min={1}
                      value={form.max_marks} onChange={e => setForm({ ...form, max_marks: e.target.value })} />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                  <button type="button" className="btn btn-outline" onClick={() => setShowCreate(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'Creating...' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* GRADE MODAL */}
        {showGrade && (
          <div className="modal-overlay" onClick={() => setShowGrade(null)}>
            <div className="modal" style={{ maxWidth: 680 }} onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">{showGrade.assignment.title} — Submissions</h3>
                <button className="modal-close" onClick={() => setShowGrade(null)}>×</button>
              </div>
              {showGrade.submissions.length === 0 ? (
                <div className="empty-state"><h3>No submissions yet</h3></div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {showGrade.submissions.map(s => (
                    <div key={s.submission_id} style={{ border: '1px solid #E2E8F0', borderRadius: 10, padding: 16 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                        <div>
                          <div style={{ fontWeight: 600 }}>{s.full_name}</div>
                          <div style={{ fontSize: 12, color: '#94A3B8' }}>
                            {s.email} · {new Date(s.submitted_at).toLocaleString()}
                            {s.is_late === 1 && <span className="badge badge-orange" style={{ marginLeft: 6 }}>Late</span>}
                          </div>
                        </div>
                        <a href={`http://localhost:5000${s.file_path}`} target="_blank" rel="noreferrer"
                          className="btn btn-outline btn-sm">
                          <FiDownload /> {s.file_name}
                        </a>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr auto', gap: 10, alignItems: 'flex-end' }}>
                        <div className="form-group" style={{ margin: 0 }}>
                          <label className="form-label">Marks / {showGrade.assignment.max_marks}</label>
                          <input type="number" className="form-control" min={0} max={showGrade.assignment.max_marks}
                            value={gradeForm[s.submission_id]?.marks}
                            onChange={e => setGradeForm({ ...gradeForm, [s.submission_id]: { ...gradeForm[s.submission_id], marks: e.target.value } })} />
                        </div>
                        <div className="form-group" style={{ margin: 0 }}>
                          <label className="form-label">Feedback</label>
                          <input className="form-control" placeholder="Optional feedback..."
                            value={gradeForm[s.submission_id]?.feedback}
                            onChange={e => setGradeForm({ ...gradeForm, [s.submission_id]: { ...gradeForm[s.submission_id], feedback: e.target.value } })} />
                        </div>
                        <button className="btn btn-success btn-sm" onClick={() => handleGrade(s.submission_id)}>
                          <FiCheck /> Grade
                        </button>
                      </div>
                      {s.marks_obtained !== null && (
                        <div style={{ marginTop: 8 }}>
                          <span className="badge badge-green">Graded: {s.marks_obtained}/{showGrade.assignment.max_marks}</span>
                          {s.feedback && <span style={{ fontSize: 12, color: '#64748B', marginLeft: 8 }}>"{s.feedback}"</span>}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
