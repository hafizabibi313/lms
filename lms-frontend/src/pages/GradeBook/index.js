// src/pages/GradeBook.js
import './style.css';
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiRefreshCw, FiAward } from 'react-icons/fi';
import Sidebar from '../../components/Sidebar';
import API from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export default function GradeBook() {
  const { courseId } = useParams();
  const navigate     = useNavigate();
  const { user }     = useAuth();
  const isTeacher    = user?.role === 'teacher' || user?.role === 'admin';

  const [course,   setCourse]   = useState(null);
  const [grades,   setGrades]   = useState([]);
  const [myGrade,  setMyGrade]  = useState(null);
  const [avgGrade, setAvgGrade] = useState(0);
  const [loading,  setLoading]  = useState(true);
  const [computing,setComputing]= useState(false);

  useEffect(() => { fetchAll(); }, [courseId]);

  const fetchAll = async () => {
    try {
      const cRes = await API.get(`/courses/${courseId}`);
      setCourse(cRes.data.data);

      if (isTeacher) {
        const gRes = await API.get(`/grades/course/${courseId}`);
        setGrades(gRes.data.data || []);
        setAvgGrade(gRes.data.class_average || 0);
      } else {
        try {
          const gRes = await API.get(`/grades/course/${courseId}/my`);
          setMyGrade(gRes.data.data);
        } catch {
          setMyGrade(null);
        }
      }
    } catch (err) {
      toast.error('Failed to load grades.');
    } finally {
      setLoading(false);
    }
  };

  const computeGrades = async () => {
    setComputing(true);
    try {
      await API.post(`/grades/course/${courseId}/compute`);
      toast.success('Grades computed!');
      fetchAll();
    } catch (err) {
      toast.error('Failed to compute grades.');
    } finally {
      setComputing(false);
    }
  };

  const gradeColor = (letter) => {
    if (letter === 'A') return 'badge-green';
    if (letter === 'B') return 'badge-blue';
    if (letter === 'C') return 'badge-orange';
    if (letter === 'D') return 'badge-orange';
    return 'badge-red';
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
            <h1 className="page-title">Grade Book</h1>
            <p className="page-subtitle">{course?.title}</p>
          </div>
          {isTeacher && (
            <button className="btn btn-primary" onClick={computeGrades} disabled={computing}>
              <FiRefreshCw /> {computing ? 'Computing...' : 'Compute Grades'}
            </button>
          )}
        </div>

        {/* ── TEACHER VIEW ── */}
        {isTeacher && (
          <>
            {/* Class Stats */}
            <div className="stats-grid" style={{ marginBottom: 20 }}>
              <div className="stat-card">
                <div className="stat-icon blue"><FiAward style={{ color: '#2563EB' }} /></div>
                <div>
                  <div className="stat-value">{avgGrade}%</div>
                  <div className="stat-label">Class Average</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon green"><svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg></div>
                <div>
                  <div className="stat-value">{grades.filter(g => g.grade_letter === 'A').length}</div>
                  <div className="stat-label">A Grades</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon red"><svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg></div>
                <div>
                  <div className="stat-value">{grades.filter(g => g.grade_letter === 'F').length}</div>
                  <div className="stat-label">Failing</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon orange"><svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg></div>
                <div>
                  <div className="stat-value">{grades.length}</div>
                  <div className="stat-label">Total Students</div>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Student Grades</h2>
                <span className="badge badge-blue">{grades.length} students</span>
              </div>

              {grades.length === 0 ? (
                <div className="empty-state">
                  
                  <h3>No grades computed yet</h3>
                  <p>Click "Compute Grades" to calculate grades for all students.</p>
                </div>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Rank</th>
                        <th>Student</th>
                        <th>Quiz</th>
                        <th>Assignment</th>
                        <th>Total</th>
                        <th>Percentage</th>
                        <th>Grade</th>
                      </tr>
                    </thead>
                    <tbody>
                      {grades.map((g, i) => (
                        <tr key={g.grade_id}>
                          <td>
                            <span style={{ fontWeight: 700, color: i === 0 ? '#F59E0B' : i === 1 ? '#94A3B8' : i === 2 ? '#CD7C2F' : '#64748B' }}>
                              `#${i + 1}`
                            </span>
                          </td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{g.full_name}</div>
                            <div style={{ fontSize: 11, color: '#94A3B8' }}>{g.email}</div>
                          </td>
                          <td>{parseFloat(g.quiz_total).toFixed(1)}</td>
                          <td>{parseFloat(g.assignment_total).toFixed(1)}</td>
                          <td><strong>{parseFloat(g.total_marks).toFixed(1)}</strong></td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <div className="progress-bar" style={{ width: 70 }}>
                                <div className="progress-fill" style={{
                                  width: `${g.percentage}%`,
                                  background: g.percentage >= 60 ? '#10B981' : '#EF4444'
                                }} />
                              </div>
                              <span style={{ fontWeight: 600, fontSize: 13 }}>{g.percentage}%</span>
                            </div>
                          </td>
                          <td>
                            <span className={`badge ${gradeColor(g.grade_letter)}`} style={{ fontSize: 14, fontWeight: 700 }}>
                              {g.grade_letter}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {/* ── STUDENT VIEW ── */}
        {!isTeacher && (
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <div className="card" style={{ maxWidth: 480, width: '100%' }}>
              {!myGrade ? (
                <div className="empty-state">
                  
                  <h3>Grade not computed yet</h3>
                  <p>Your teacher will compute grades after assessments are complete.</p>
                </div>
              ) : (
                <>
                  <div style={{ textAlign: 'center', marginBottom: 24 }}>
                    <div style={{ fontSize: 72, fontWeight: 800, color: myGrade.percentage >= 60 ? '#10B981' : '#EF4444', lineHeight: 1 }}>
                      {myGrade.grade_letter}
                    </div>
                    <div style={{ fontSize: 20, fontWeight: 600, color: '#64748B', marginTop: 4 }}>
                      {myGrade.percentage}%
                    </div>
                  </div>

                  <div className="progress-bar" style={{ marginBottom: 24, height: 12 }}>
                    <div className="progress-fill" style={{
                      width: `${myGrade.percentage}%`,
                      background: myGrade.percentage >= 60 ? '#10B981' : '#EF4444'
                    }} />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    {[
                      { label: 'Quiz Marks',       value: parseFloat(myGrade.quiz_total).toFixed(1) },
                      { label: 'Assignment Marks',  value: parseFloat(myGrade.assignment_total).toFixed(1) },
                      { label: 'Manual Marks',      value: parseFloat(myGrade.manual_marks).toFixed(1) },
                      { label: 'Total Marks',       value: parseFloat(myGrade.total_marks).toFixed(1) },
                    ].map(item => (
                      <div key={item.label} style={{ background: '#F8FAFC', borderRadius: 8, padding: 14, textAlign: 'center' }}>
                        <div style={{ fontSize: 11, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 }}>{item.label}</div>
                        <div style={{ fontSize: 22, fontWeight: 700 }}>{item.value}</div>
                      </div>
                    ))}
                  </div>

                  <div style={{ marginTop: 16, textAlign: 'center', fontSize: 13, color: '#64748B' }}>
                    Last updated: {new Date(myGrade.last_computed).toLocaleString()}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
