import './style.css';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiBook, FiClipboard, FiCheckSquare, FiMessageSquare
} from 'react-icons/fi';
import Sidebar from '../../../components/Sidebar';
import API from '../../../api/axios';
import { useAuth } from '../../../context/AuthContext';

const THUMB_COLORS = ['c0','c1','c2','c3','c4','c5','c6','c7'];
function thumbClass(id) {
  return THUMB_COLORS[id % THUMB_COLORS.length];
}

export default function StudentDashboard() {
  const { user }   = useAuth();
  const navigate   = useNavigate();
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchDashboard(); }, []);

  const fetchDashboard = async () => {
    try {
      const [coursesRes, unreadRes] = await Promise.all([
        API.get('/courses/my/list'),
        API.get('/messages/unread'),
      ]);
      setData({
        courses: coursesRes.data.data || [],
        unread:  unreadRes.data.data?.unread || 0,
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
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

  const courses = data?.courses || [];

  return (
    <div className="layout">
      <Sidebar />
      <main className="main-content">

        <div className="page-header">
          <div>
            <h1 className="page-title">Welcome back, {user?.full_name?.split(' ')[0]}.</h1>
            <p className="page-subtitle">Here is your learning overview.</p>
          </div>
          <button className="btn btn-primary" onClick={() => navigate('/courses')}>
            <FiBook size={13} /> Browse Courses
          </button>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon blue"><FiBook size={17} /></div>
            <div className="stat-info">
              <div className="stat-value">{courses.length}</div>
              <div className="stat-label">Enrolled Courses</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon green"><FiCheckSquare size={17} /></div>
            <div className="stat-info">
              <div className="stat-value">0</div>
              <div className="stat-label">Quizzes Completed</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon orange"><FiClipboard size={17} /></div>
            <div className="stat-info">
              <div className="stat-value">0</div>
              <div className="stat-label">Pending Assignments</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon purple"><FiMessageSquare size={17} /></div>
            <div className="stat-info">
              <div className="stat-value">{data?.unread || 0}</div>
              <div className="stat-label">Unread Messages</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">My Enrolled Courses</h2>
            <button className="btn btn-outline btn-sm" onClick={() => navigate('/courses')}>
              Browse all
            </button>
          </div>

          {courses.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon"><FiBook size={20} /></div>
              <h3>No courses yet</h3>
              <p>Browse the catalog and enroll in courses to get started.</p>
              <button className="btn btn-primary" style={{ marginTop: 16 }}
                onClick={() => navigate('/courses')}>
                Browse Courses
              </button>
            </div>
          ) : (
            <div className="courses-grid">
              {courses.map(course => (
                <div
                  key={course.course_id}
                  className="course-card"
                  onClick={() => navigate(`/courses/${course.course_id}`)}
                >
                  <div className={`course-thumb ${thumbClass(course.course_id)}`}>
                    {course.title.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="course-body">
                    <div className="course-title">{course.title}</div>
                    <div className="course-teacher">{course.teacher_name}</div>
                    <div className="course-meta">
                      <span className="badge badge-green">Active</span>
                      <span style={{ fontSize: 11, color: 'var(--muted)' }}>
                        {new Date(course.enrolled_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </main>
    </div>
  );
}
