import './style.css';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiSearch, FiUsers } from 'react-icons/fi';
import Sidebar from '../../components/Sidebar';
import API from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const THUMB_COLORS = ['c0','c1','c2','c3','c4','c5','c6','c7'];
function thumbClass(id) {
  return THUMB_COLORS[(id || 0) % THUMB_COLORS.length];
}

export default function Courses() {
  const navigate   = useNavigate();
  const { user: authUser } = useAuth();
  const [courses,  setCourses]  = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [search,   setSearch]   = useState('');
  const [enrolled, setEnrolled] = useState(new Set());

  useEffect(() => { fetchCourses(); fetchMyCourses(); }, []);

  const fetchCourses = async () => {
    try {
      const res = await API.get('/courses');
      setCourses(res.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMyCourses = async () => {
    try {
      const res = await API.get('/courses/my/list');
      const ids = new Set((res.data.data || []).map(c => c.course_id));
      setEnrolled(ids);
    } catch {}
  };

  const handleEnroll = async (courseId, title) => {
    try {
      await API.post(`/courses/${courseId}/enroll`);
      toast.success(`Enrolled in "${title}".`);
      setEnrolled(prev => new Set([...prev, courseId]));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Enrollment failed.');
    }
  };

  const filtered = courses.filter(c =>
    c.title.toLowerCase().includes(search.toLowerCase()) ||
    (c.category || '').toLowerCase().includes(search.toLowerCase())
  );

  const isTeacher = authUser?.role === 'teacher' || authUser?.role === 'admin';

  return (
    <div className="layout">
      <Sidebar />
      <main className="main-content">

        <div className="page-header">
          <div>
            <h1 className="page-title">Course Catalog</h1>
            <p className="page-subtitle">Discover and enroll in available courses.</p>
          </div>
        </div>

        <div style={{ marginBottom: 20, position: 'relative' }}>
          <FiSearch style={{
            position: 'absolute', left: 12, top: '50%',
            transform: 'translateY(-50%)', color: 'var(--muted)', fontSize: 15
          }} />
          <input
            className="form-control"
            style={{ paddingLeft: 38, background: '#fff' }}
            placeholder="Search by title or category..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="loading-page"><div className="spinner" /></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><FiSearch size={20} /></div>
            <h3>No courses found</h3>
            <p>Try adjusting your search query.</p>
          </div>
        ) : (
          <div className="courses-grid">
            {filtered.map(course => {
              const isEnrolled = enrolled.has(course.course_id);
              return (
                <div key={course.course_id} className="course-card">
                  <div
                    className={`course-thumb ${thumbClass(course.course_id)}`}
                    onClick={() => navigate(`/courses/${course.course_id}`)}
                  >
                    {course.title.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="course-body">
                    <div
                      className="course-title"
                      style={{ cursor: 'pointer' }}
                      onClick={() => navigate(`/courses/${course.course_id}`)}
                    >
                      {course.title}
                    </div>
                    <div className="course-teacher">{course.teacher_name}</div>

                    {course.category && (
                      <span className="badge badge-gray" style={{ marginBottom: 10, display: 'inline-flex' }}>
                        {course.category}
                      </span>
                    )}

                    <div className="course-meta" style={{ marginBottom: 12 }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <FiUsers size={12} /> {course.enrolled_count || 0} students
                      </span>
                      {course.avg_rating > 0 && (
                        <span className="stars" style={{ fontSize: 12 }}>
                          {'★'.repeat(Math.round(course.avg_rating))}
                          <span style={{ color: 'var(--muted)', marginLeft: 3, fontFamily: 'inherit' }}>
                            {course.avg_rating}
                          </span>
                        </span>
                      )}
                    </div>

                    {!isTeacher && (
                      isEnrolled ? (
                        <button
                          className="btn btn-secondary btn-full btn-sm"
                          onClick={() => navigate(`/courses/${course.course_id}`)}
                        >
                          Continue Learning
                        </button>
                      ) : (
                        <button
                          className="btn btn-primary btn-full btn-sm"
                          onClick={() => handleEnroll(course.course_id, course.title)}
                        >
                          Enroll Now
                        </button>
                      )
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </main>
    </div>
  );
}
