import './style.css';
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  FiArrowLeft, FiUpload, FiDownload, FiTrash2, FiUsers,
  FiFile, FiFileText, FiFilm, FiImage, FiPaperclip,
  FiClock, FiBarChart2, FiCheckCircle, FiRefreshCw,
  FiEye, FiEdit
} from 'react-icons/fi';
import Sidebar from '../../components/Sidebar';
import API from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

function FileTypeIcon({ type }) {
  const s = { size: 15, color: 'var(--text-3)' };
  if (type?.includes('pdf'))                        return <FiFile {...s} />;
  if (type?.includes('video'))                      return <FiFilm {...s} />;
  if (type?.includes('image'))                      return <FiImage {...s} />;
  if (type?.includes('word') || type?.includes('document')) return <FiFileText {...s} />;
  return <FiPaperclip {...s} />;
}

function formatSize(bytes) {
  if (bytes < 1024)    return bytes + ' B';
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1048576).toFixed(1) + ' MB';
}

export default function CourseDetail() {
  const { id }     = useParams();
  const navigate   = useNavigate();
  const { user }   = useAuth();
  const [course,    setCourse]    = useState(null);
  const [materials, setMaterials] = useState([]);
  const [quizzes,   setQuizzes]   = useState([]);
  const [tab,       setTab]       = useState('materials');
  const [loading,   setLoading]   = useState(true);
  const [uploading, setUploading] = useState(false);

  useEffect(() => { fetchAll(); }, [id]);

  const fetchAll = async () => {
    try {
      const [courseRes, matsRes, quizRes] = await Promise.all([
        API.get(`/courses/${id}`),
        API.get(`/materials/${id}`),
        API.get(`/quizzes/course/${id}`),
      ]);
      setCourse(courseRes.data.data);
      setMaterials(matsRes.data.data || []);
      setQuizzes(quizRes.data.data || []);
    } catch {
      toast.error('Failed to load course.');
      navigate('/courses');
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    setUploading(true);
    try {
      await API.post(`/materials/${id}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('File uploaded.');
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (materialId, name) => {
    try {
      const res = await API.get(`/materials/download/${materialId}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a   = document.createElement('a');
      a.href    = url;
      a.download = name;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Download failed.');
    }
  };

  const handleDeleteMaterial = async (materialId) => {
    if (!window.confirm('Delete this file?')) return;
    try {
      await API.delete(`/materials/${materialId}`);
      toast.success('File deleted.');
      fetchAll();
    } catch {
      toast.error('Delete failed.');
    }
  };

  if (loading) return (
    <div className="layout">
      <Sidebar />
      <main className="main-content">
        <div className="loading-page"><div className="spinner" /></div>
      </main>
    </div>
  );

  const tabs = [
    { key: 'materials', label: `Materials (${materials.length})` },
    { key: 'quizzes',   label: `Quizzes (${quizzes.length})` },
    { key: null, label: 'Assignments',  path: `/courses/${id}/assignments` },
    { key: null, label: 'Attendance',   path: `/courses/${id}/attendance` },
    { key: null, label: 'Grades',       path: `/courses/${id}/grades` },
    { key: null, label: 'Feedback',     path: `/courses/${id}/feedback` },
  ];

  return (
    <div className="layout">
      <Sidebar />
      <main className="main-content">

        <button className="btn btn-outline btn-sm" style={{ marginBottom: 18 }}
          onClick={() => navigate(-1)}>
          <FiArrowLeft size={13} /> Back
        </button>

        {/* Course Header Card */}
        <div className="card" style={{ marginBottom: 20, borderLeft: '4px solid var(--primary)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
            <div style={{ flex: 1 }}>
              <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 6, color: 'var(--text)', letterSpacing: '-0.2px' }}>
                {course?.title}
              </h1>
              {course?.description && (
                <p style={{ fontSize: 13.5, color: 'var(--text-3)', marginBottom: 14, lineHeight: 1.6 }}>
                  {course?.description}
                </p>
              )}
              <div style={{ display: 'flex', gap: 20, fontSize: 12.5, color: 'var(--text-3)', flexWrap: 'wrap' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <FiUsers size={13} /> {course?.enrolled_count || 0} students
                </span>
                {course?.category && (
                  <span className="badge badge-blue">{course?.category}</span>
                )}
                <span style={{ color: 'var(--text-3)' }}>{course?.teacher_name}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="tabs">
          {tabs.map(t =>
            t.key !== null ? (
              <button
                key={t.key}
                className={`tab ${tab === t.key ? 'active' : ''}`}
                onClick={() => setTab(t.key)}
              >
                {t.label}
              </button>
            ) : (
              <button
                key={t.label}
                className="tab"
                onClick={() => navigate(t.path)}
              >
                {t.label}
              </button>
            )
          )}
        </div>

        {/* Materials Tab */}
        {tab === 'materials' && (
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Course Materials</h2>
              <label className="btn btn-primary btn-sm" style={{ cursor: 'pointer' }}>
                <FiUpload size={13} />
                {uploading ? 'Uploading...' : 'Upload File'}
                <input type="file" hidden onChange={handleUpload} disabled={uploading} />
              </label>
            </div>

            {materials.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon"><FiFile size={20} /></div>
                <h3>No files uploaded</h3>
                <p>Upload study materials for this course.</p>
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>File Name</th>
                      <th>Type</th>
                      <th>Size</th>
                      <th>Uploaded By</th>
                      <th>Date</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {materials.map(m => (
                      <tr key={m.material_id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <FileTypeIcon type={m.file_type} />
                            <span style={{ fontWeight: 500 }}>{m.original_name}</span>
                          </div>
                        </td>
                        <td>
                          <span className="badge badge-gray">
                            {m.file_type?.split('/')[1]?.toUpperCase() || 'FILE'}
                          </span>
                        </td>
                        <td style={{ color: 'var(--text-3)' }}>{formatSize(m.file_size)}</td>
                        <td style={{ color: 'var(--text-3)' }}>{m.uploaded_by_name}</td>
                        <td style={{ color: 'var(--text-3)' }}>
                          {new Date(m.uploaded_at).toLocaleDateString()}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button className="btn btn-outline btn-sm"
                              onClick={() => handleDownload(m.material_id, m.original_name)}
                              title="Download">
                              <FiDownload size={13} />
                            </button>
                            {(user?.role === 'teacher' || m.uploader_id === user?.user_id) && (
                              <button className="btn btn-danger btn-sm"
                                onClick={() => handleDeleteMaterial(m.material_id)}
                                title="Delete">
                                <FiTrash2 size={13} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Quizzes Tab */}
        {tab === 'quizzes' && (
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Quizzes</h2>
              {user?.role === 'teacher' && (
                <button className="btn btn-primary btn-sm"
                  onClick={() => navigate(`/teacher/courses/${id}/quiz/create`)}>
                  + Create Quiz
                </button>
              )}
            </div>

            {quizzes.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon"><FiCheckCircle size={20} /></div>
                <h3>No quizzes yet</h3>
                <p>{user?.role === 'teacher'
                  ? 'Create a quiz for your students.'
                  : 'No quizzes available for this course yet.'}</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {quizzes.map(q => {
                  const now    = new Date();
                  const start  = new Date(q.start_datetime);
                  const end    = new Date(q.end_datetime);
                  const isOpen = now >= start && now <= end;
                  const isPast = now > end;
                  return (
                    <div key={q.quiz_id} style={{
                      border: '1px solid var(--border)',
                      borderRadius: 10,
                      padding: '16px 18px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 14
                    }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 5 }}>
                          <h3 style={{ fontWeight: 600, fontSize: 14, color: 'var(--text)' }}>{q.title}</h3>
                          <span className={`badge ${isOpen ? 'badge-green' : isPast ? 'badge-gray' : 'badge-orange'}`}>
                            {isOpen ? 'Open' : isPast ? 'Ended' : 'Upcoming'}
                          </span>
                        </div>
                        {q.description && (
                          <p style={{ fontSize: 13, color: 'var(--text-3)', marginBottom: 10 }}>{q.description}</p>
                        )}
                        <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--text-3)', flexWrap: 'wrap' }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <FiClock size={12} /> {q.time_limit_mins} min
                          </span>
                          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <FiBarChart2 size={12} /> {q.total_marks} marks
                          </span>
                          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <FiCheckCircle size={12} /> Pass: {q.passing_score}%
                          </span>
                          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <FiRefreshCw size={12} /> {q.max_attempts} attempt(s)
                          </span>
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 7 }}>
                          {new Date(q.start_datetime).toLocaleString()} — {new Date(q.end_datetime).toLocaleString()}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 6, flexShrink: 0, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                        {isOpen && user?.role === 'student' && (
                          <button className="btn btn-primary btn-sm"
                            onClick={() => navigate(`/student/quiz/${q.quiz_id}`)}>
                            Start Quiz
                          </button>
                        )}
                        {user?.role === 'teacher' && (
                          <>
                            <button className="btn btn-outline btn-sm"
                              onClick={() => navigate(`/teacher/quiz/${q.quiz_id}/preview`)}
                              title="Preview">
                              <FiEye size={13} />
                            </button>
                            <button className="btn btn-outline btn-sm"
                              onClick={() => navigate(`/teacher/quiz/${q.quiz_id}/edit`)}
                              title="Edit">
                              <FiEdit size={13} />
                            </button>
                            <button className="btn btn-danger btn-sm"
                              onClick={async () => {
                                if (!window.confirm(`Delete quiz "${q.title}"? All student attempts will be removed.`)) return;
                                try {
                                  await API.delete(`/quizzes/${q.quiz_id}`);
                                  toast.success('Quiz deleted.');
                                  fetchAll();
                                } catch (err) {
                                  toast.error(err.response?.data?.message || 'Delete failed.');
                                }
                              }}
                              title="Delete">
                              <FiTrash2 size={13} />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

      </main>
    </div>
  );
}
