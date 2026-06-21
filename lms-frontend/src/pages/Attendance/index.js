// src/pages/Attendance.js
import './style.css';
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiSave, FiAlertCircle } from 'react-icons/fi';
import Sidebar from '../../components/Sidebar';
import API from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export default function Attendance() {
  const { courseId } = useParams();
  const navigate     = useNavigate();
  const { user }     = useAuth();
  const isTeacher    = user?.role === 'teacher' || user?.role === 'admin';

  const [course,    setCourse]    = useState(null);
  const [students,  setStudents]  = useState([]);
  const [report,    setReport]    = useState(null);
  const [myRecord,  setMyRecord]  = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [saving,    setSaving]    = useState(false);
  const [date,      setDate]      = useState(new Date().toISOString().split('T')[0]);
  const [attendance, setAttendance] = useState({}); // { student_id: 'present'|'absent'|'late' }

  useEffect(() => { fetchAll(); }, [courseId]);

  const fetchAll = async () => {
    try {
      const cRes = await API.get(`/courses/${courseId}`);
      setCourse(cRes.data.data);

      if (isTeacher) {
        const [studRes, repRes] = await Promise.all([
          API.get(`/courses/${courseId}/students`),
          API.get(`/attendance/course/${courseId}`),
        ]);
        setStudents(studRes.data.data || []);
        setReport(repRes.data.data);
        // default all present
        const def = {};
        (studRes.data.data || []).forEach(s => { def[s.user_id] = 'present'; });
        setAttendance(def);
      } else {
        const res = await API.get(`/attendance/course/${courseId}/my`);
        setMyRecord(res.data.data);
      }
    } catch (err) {
      toast.error('Failed to load attendance.');
    } finally {
      setLoading(false);
    }
  };

  const handleMark = async () => {
    if (students.length === 0) return toast.error('No students enrolled.');
    setSaving(true);
    try {
      const records = students.map(s => ({
        student_id: s.user_id,
        status:     attendance[s.user_id] || 'absent',
        remarks:    ''
      }));
      await API.post('/attendance', {
        course_id:    parseInt(courseId),
        session_date: date,
        attendance:   records
      });
      toast.success(`Attendance saved for ${date}.`);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to mark attendance.');
    } finally {
      setSaving(false);
    }
  };

  const statusColor = (pct) => {
    if (pct >= 75) return 'badge-green';
    if (pct >= 50) return 'badge-orange';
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
            <h1 className="page-title">Attendance</h1>
            <p className="page-subtitle">{course?.title}</p>
          </div>
        </div>

        {/* ── TEACHER VIEW ── */}
        {isTeacher && (
          <>
            {/* Mark Attendance */}
            <div className="card" style={{ marginBottom: 20 }}>
              <div className="card-header">
                <h2 className="card-title">Mark Today's Attendance</h2>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <input type="date" className="form-control" style={{ width: 160 }}
                    value={date} onChange={e => setDate(e.target.value)} />
                  <button className="btn btn-primary" onClick={handleMark} disabled={saving}>
                    <FiSave /> {saving ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </div>

              {students.length === 0 ? (
                <div className="empty-state"><h3>No students enrolled</h3></div>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Student Name</th>
                        <th>Email</th>
                        <th style={{ textAlign: 'center' }}>Present</th>
                        <th style={{ textAlign: 'center' }}>Late</th>
                        <th style={{ textAlign: 'center' }}>Absent</th>
                      </tr>
                    </thead>
                    <tbody>
                      {students.map((s, i) => (
                        <tr key={s.user_id}>
                          <td>{i + 1}</td>
                          <td><strong>{s.full_name}</strong></td>
                          <td style={{ color: '#94A3B8', fontSize: 12 }}>{s.email}</td>
                          {['present', 'late', 'absent'].map(status => (
                            <td key={status} style={{ textAlign: 'center' }}>
                              <input
                                type="radio"
                                name={`att_${s.user_id}`}
                                value={status}
                                checked={attendance[s.user_id] === status}
                                onChange={() => setAttendance({ ...attendance, [s.user_id]: status })}
                                style={{
                                  accentColor: status === 'present' ? '#10B981' : status === 'late' ? '#F59E0B' : '#EF4444',
                                  width: 18, height: 18, cursor: 'pointer'
                                }}
                              />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Attendance Report */}
            {report && (
              <div className="card">
                <div className="card-header">
                  <h2 className="card-title">Attendance Report</h2>
                  <span className="badge badge-blue">
                    Total Sessions: {report.total_sessions}
                  </span>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Present</th>
                        <th>Late</th>
                        <th>Absent</th>
                        <th>Attendance %</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(report.students || []).map(s => (
                        <tr key={s.user_id}>
                          <td><strong>{s.full_name}</strong></td>
                          <td><span className="badge badge-green">{s.present_count}</span></td>
                          <td><span className="badge badge-orange">{s.late_count}</span></td>
                          <td><span className="badge badge-red">{s.absent_count}</span></td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <div className="progress-bar" style={{ width: 80 }}>
                                <div className="progress-fill" style={{
                                  width: `${s.attendance_percentage}%`,
                                  background: s.attendance_percentage >= 75 ? '#10B981' : '#EF4444'
                                }} />
                              </div>
                              <span style={{ fontSize: 13, fontWeight: 600 }}>{s.attendance_percentage}%</span>
                            </div>
                          </td>
                          <td>
                            {s.low_attendance ? (
                              <span className="badge badge-red">
                                <FiAlertCircle style={{ marginRight: 4 }} /> Low
                              </span>
                            ) : (
                              <span className="badge badge-green">Good</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

        {/* ── STUDENT VIEW ── */}
        {!isTeacher && myRecord && (
          <>
            {/* Summary Cards */}
            <div className="stats-grid" style={{ marginBottom: 20 }}>
              {[
                { label: 'Present',   value: myRecord.summary?.present,    cls: 'green' },
                { label: 'Late',      value: myRecord.summary?.late,       cls: 'orange' },
                { label: 'Absent',    value: myRecord.summary?.absent,     cls: 'red' },
                { label: 'Percentage',value: `${myRecord.summary?.percentage}%`, cls: myRecord.summary?.percentage >= 75 ? 'green' : 'red' },
              ].map(item => (
                <div key={item.label} className="stat-card">
                  <div className={`stat-icon ${item.cls}`}>
                    <span style={{ fontSize: 22 }}>{item.icon}</span>
                  </div>
                  <div>
                    <div className="stat-value">{item.value}</div>
                    <div className="stat-label">{item.label}</div>
                  </div>
                </div>
              ))}
            </div>

            {myRecord.summary?.low_attendance && (
              <div style={{
                background: '#FEF2F2', border: '1px solid #FCA5A5',
                borderRadius: 10, padding: '12px 16px', marginBottom: 20,
                display: 'flex', alignItems: 'center', gap: 10, color: '#991B1B'
              }}>
                <FiAlertCircle size={20} />
                <strong>Warning:</strong> Your attendance is below 75%! Please attend more classes.
              </div>
            )}

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">My Attendance Record</h2>
              </div>
              {myRecord.records?.length === 0 ? (
                <div className="empty-state"><h3>No attendance recorded yet</h3></div>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr><th>Date</th><th>Status</th><th>Remarks</th></tr>
                    </thead>
                    <tbody>
                      {myRecord.records.map((r, i) => (
                        <tr key={i}>
                          <td>{new Date(r.session_date).toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}</td>
                          <td>
                            <span className={`badge ${r.status === 'present' ? 'badge-green' : r.status === 'late' ? 'badge-orange' : 'badge-red'}`}>
                              {r.status === 'present' ? 'Present' : r.status === 'late' ? 'Late' : 'Absent'}
                            </span>
                          </td>
                          <td style={{ fontSize: 12, color: '#94A3B8' }}>{r.remarks || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

      </main>
    </div>
  );
}
