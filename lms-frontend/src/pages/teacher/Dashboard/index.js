import './style.css';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiBook, FiUsers, FiLayers,
  FiPlus, FiTrash2, FiEye
} from 'react-icons/fi';
import Sidebar from '../../../components/Sidebar';
import API from '../../../api/axios';
import toast from 'react-hot-toast';

export default function TeacherDashboard() {
  const navigate   = useNavigate();
  const [courses,  setCourses]   = useState([]);
  const [loading,  setLoading]   = useState(true);
  const [showModal,setShowModal] = useState(false);
  const [form,     setForm]      = useState({
    title: '', description: '', category: '', enrollment_status: 'open'
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => { fetchCourses(); }, []);

  const fetchCourses = async () => {
    try {
      const res = await API.get('/courses/my/list');
      setCourses(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return toast.error('Course title is required.');
    setSaving(true);
    try {
      await API.post('/courses', form);
      toast.success('Course created successfully.');
      setShowModal(false);
      setForm({ title: '', description: '', category: '', enrollment_status: 'open' });
      fetchCourses();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create course.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) return;
    try {
      await API.delete(`/courses/${id}`);
      toast.success('Course deleted.');
      fetchCourses();
    } catch {
      toast.error('Failed to delete course.');
    }
  };

  const totalStudents = courses.reduce((s, c) => s + (c.enrolled_count || 0), 0);

  return (
    <div className="layout">
      <Sidebar />
      <main className="main-content">

        <div className="page-header">
          <div>
            <h1 className="page-title">Teacher Dashboard</h1>
            <p className="page-subtitle">Manage your courses and student progress.</p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <FiPlus size={14} /> New Course
          </button>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon blue"><FiBook size={17} /></div>
            <div className="stat-info">
              <div className="stat-value">{courses.length}</div>
              <div className="stat-label">My Courses</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon green"><FiUsers size={17} /></div>
            <div className="stat-info">
              <div className="stat-value">{totalStudents}</div>
              <div className="stat-label">Total Students</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon orange"><FiLayers size={17} /></div>
            <div className="stat-info">
              <div className="stat-value">
                {courses.filter(c => c.enrollment_status === 'open').length}
              </div>
              <div className="stat-label">Open Courses</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">My Courses</h2>
          </div>

          {loading ? (
            <div className="loading-page"><div className="spinner" /></div>
          ) : courses.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon"><FiBook size={20} /></div>
              <h3>No courses yet</h3>
              <p>Create your first course to get started.</p>
              <button className="btn btn-primary" style={{ marginTop: 16 }}
                onClick={() => setShowModal(true)}>
                <FiPlus size={13} /> Create Course
              </button>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Course Title</th>
                    <th>Category</th>
                    <th>Students</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {courses.map(c => (
                    <tr key={c.course_id}>
                      <td style={{ fontWeight: 500 }}>{c.title}</td>
                      <td style={{ color: 'var(--text-3)' }}>{c.category || '—'}</td>
                      <td>
                        <span className="badge badge-blue">
                          {c.enrolled_count || 0}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${c.enrollment_status === 'open' ? 'badge-green' : 'badge-gray'}`}>
                          {c.enrollment_status}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-3)' }}>
                        {new Date(c.created_at).toLocaleDateString()}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={() => navigate(`/courses/${c.course_id}`)}
                            title="View"
                          >
                            <FiEye size={13} />
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(c.course_id, c.title)}
                            title="Delete"
                          >
                            <FiTrash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">Create New Course</h3>
                <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
              </div>

              <form onSubmit={handleCreate}>
                <div className="form-group">
                  <label className="form-label">Course Title *</label>
                  <input
                    className="form-control"
                    placeholder="e.g. Introduction to Python"
                    value={form.title}
                    onChange={e => setForm({ ...form, title: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <input
                    className="form-control"
                    placeholder="e.g. Computer Science"
                    value={form.category}
                    onChange={e => setForm({ ...form, category: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    placeholder="Describe what students will learn..."
                    value={form.description}
                    onChange={e => setForm({ ...form, description: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Enrollment Status</label>
                  <select
                    className="form-control"
                    value={form.enrollment_status}
                    onChange={e => setForm({ ...form, enrollment_status: e.target.value })}
                  >
                    <option value="open">Open — Students can enroll</option>
                    <option value="closed">Closed — No new enrollments</option>
                  </select>
                </div>
                <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
                  <button type="button" className="btn btn-outline"
                    onClick={() => setShowModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'Creating...' : 'Create Course'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
