// src/pages/teacher/QuizPreview.js
import './style.css';
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiEdit2, FiUsers, FiCheckCircle, FiXCircle } from 'react-icons/fi';
import Sidebar from '../../../components/Sidebar';
import API from '../../../api/axios';
import toast from 'react-hot-toast';

export default function QuizPreview() {
  const { quizId } = useParams();
  const navigate   = useNavigate();

  const [quiz,     setQuiz]     = useState(null);
  const [results,  setResults]  = useState([]);
  const [tab,      setTab]      = useState('questions'); // 'questions' | 'results'
  const [loading,  setLoading]  = useState(true);

  useEffect(() => { fetchAll(); }, [quizId]);

  const fetchAll = async () => {
    try {
      const [qRes, rRes] = await Promise.all([
        API.get(`/quizzes/${quizId}`),
        API.get(`/quizzes/${quizId}/results`),
      ]);
      setQuiz(qRes.data.data);
      setResults(rRes.data.data || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load quiz.');
      navigate(-1);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return (
    <div className="layout"><Sidebar />
      <main className="main-content"><div className="loading-page"><div className="spinner" /></div></main>
    </div>
  );

  if (!quiz) return (
    <div className="layout"><Sidebar />
      <main className="main-content">
        <div className="empty-state">
          
          <h3>Quiz not found</h3>
          <button className="btn btn-primary" onClick={() => navigate(-1)}>Go Back</button>
        </div>
      </main>
    </div>
  );

  const now    = new Date();
  const isOpen = now >= new Date(quiz.start_datetime) && now <= new Date(quiz.end_datetime);
  const isPast = now > new Date(quiz.end_datetime);

  const passed  = results.filter(r => r.passed).length;
  const failed  = results.filter(r => !r.passed).length;
  const avgPct  = results.length
    ? (results.reduce((s, r) => s + parseFloat(r.percentage), 0) / results.length).toFixed(1)
    : 0;

  return (
    <div className="layout">
      <Sidebar />
      <main className="main-content">

        <button className="btn btn-outline btn-sm" style={{ marginBottom: 16 }} onClick={() => navigate(-1)}>
          <FiArrowLeft /> Back
        </button>

        {/* Quiz Header */}
        <div className="card" style={{
          marginBottom: 20,
          background: 'linear-gradient(135deg, #1E293B, #2563EB)',
          color: '#fff', border: 'none'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 6 }}>{quiz.title}</h1>
              {quiz.description && <p style={{ opacity: 0.8, fontSize: 14, marginBottom: 12 }}>{quiz.description}</p>}
              <div style={{ display: 'flex', gap: 16, fontSize: 13, flexWrap: 'wrap' }}>
                <span>{quiz.time_limit_mins} mins</span>
                <span>{quiz.total_marks} marks</span>
                <span>Pass: {quiz.passing_score}%</span>
                <span>Max Attempts: {quiz.max_attempts}</span>
              </div>
              <div style={{ fontSize: 12, opacity: 0.75, marginTop: 8 }}>
                {new Date(quiz.start_datetime).toLocaleString()} → {new Date(quiz.end_datetime).toLocaleString()}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
              <span className={`badge ${isOpen ? 'badge-green' : isPast ? 'badge-gray' : 'badge-orange'}`}>
                {isOpen ? 'Open' : isPast ? 'Ended' : 'Upcoming'}
              </span>
              <button className="btn btn-sm"
                style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)' }}
                onClick={() => navigate(`/teacher/quiz/${quizId}/edit`)}>
                <FiEdit2 /> Edit Quiz
              </button>
            </div>
          </div>
        </div>

        {/* Stats (if attempts exist) */}
        {results.length > 0 && (
          <div className="stats-grid" style={{ marginBottom: 20 }}>
            <div className="stat-card">
              <div className="stat-icon blue"><FiUsers style={{ color: '#2563EB' }} /></div>
              <div><div className="stat-value">{results.length}</div><div className="stat-label">Attempts</div></div>
            </div>
            <div className="stat-card">
              <div className="stat-icon green"><FiCheckCircle style={{ color: '#10B981' }} /></div>
              <div><div className="stat-value">{passed}</div><div className="stat-label">Passed</div></div>
            </div>
            <div className="stat-card">
              <div className="stat-icon red"><FiXCircle style={{ color: '#EF4444' }} /></div>
              <div><div className="stat-value">{failed}</div><div className="stat-label">Failed</div></div>
            </div>
            <div className="stat-card">
              <div className="stat-icon orange"><svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg></div>
              <div><div className="stat-value">{avgPct}%</div><div className="stat-label">Avg Score</div></div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="tabs">
          <button className={`tab ${tab === 'questions' ? 'active' : ''}`} onClick={() => setTab('questions')}>
            Questions ({quiz.questions?.length || 0})
          </button>
          <button className={`tab ${tab === 'results' ? 'active' : ''}`} onClick={() => setTab('results')}>
            Student Results ({results.length})
          </button>
        </div>

        {/* Questions Tab */}
        {tab === 'questions' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {(!quiz.questions || quiz.questions.length === 0) ? (
              <div className="card">
                <div className="empty-state">
                  
                  <h3>No questions yet</h3>
                  <button className="btn btn-primary" style={{ marginTop: 12 }}
                    onClick={() => navigate(`/teacher/quiz/${quizId}/edit`)}>
                    Add Questions
                  </button>
                </div>
              </div>
            ) : quiz.questions.map((q, i) => (
              <div key={q.question_id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <span style={{
                      background: '#EFF6FF', color: '#2563EB',
                      borderRadius: '50%', width: 28, height: 28,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontWeight: 700, fontSize: 13, flexShrink: 0
                    }}>{i + 1}</span>
                    <span className="badge badge-blue" style={{ textTransform: 'capitalize' }}>
                      {q.question_type === 'true_false' ? 'True/False' : q.question_type === 'mcq' ? 'MCQ' : 'Short Answer'}
                    </span>
                    <span className="badge badge-gray">{q.marks} mark{q.marks > 1 ? 's' : ''}</span>
                  </div>
                </div>

                <p style={{ fontWeight: 600, fontSize: 15, marginBottom: 12, lineHeight: 1.5 }}>
                  {q.question_text}
                </p>

                {/* MCQ Options */}
                {q.question_type === 'mcq' && q.options_json && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
                    {q.options_json.map((opt, oi) => (
                      <div key={oi} style={{
                        display: 'flex', alignItems: 'center', gap: 10,
                        padding: '8px 12px', borderRadius: 8,
                        background: opt === q.correct_answer ? '#F0FDF4' : '#F8FAFC',
                        border: `1.5px solid ${opt === q.correct_answer ? '#10B981' : '#E2E8F0'}`,
                        fontSize: 14
                      }}>
                        <span style={{ fontWeight: 600, color: '#94A3B8', width: 20 }}>
                          {String.fromCharCode(65 + oi)}.
                        </span>
                        <span style={{ flex: 1 }}>{opt}</span>
                        {opt === q.correct_answer && (
                          <span style={{ color: '#10B981', fontWeight: 600, fontSize: 12 }}>Correct</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* True/False */}
                {q.question_type === 'true_false' && (
                  <div style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
                    {['true', 'false'].map(opt => (
                      <div key={opt} style={{
                        padding: '8px 20px', borderRadius: 8,
                        background: opt === q.correct_answer ? '#F0FDF4' : '#F8FAFC',
                        border: `1.5px solid ${opt === q.correct_answer ? '#10B981' : '#E2E8F0'}`,
                        fontWeight: 600, fontSize: 14,
                        color: opt === q.correct_answer ? '#065F46' : '#475569'
                      }}>
                        {opt === 'true' ? 'True' : 'False'}
                        {opt === q.correct_answer && <span style={{ marginLeft: 8, fontSize: 11 }}>← Correct</span>}
                      </div>
                    ))}
                  </div>
                )}

                {/* Correct Answer for short_answer */}
                {q.question_type === 'short_answer' && (
                  <div style={{
                    background: '#F0FDF4', border: '1px solid #86EFAC',
                    borderRadius: 8, padding: '8px 12px', marginBottom: 12
                  }}>
                    <span style={{ fontSize: 12, color: '#065F46', fontWeight: 600 }}>
                      Expected Answer:
                    </span>
                    <span style={{ fontSize: 14, marginLeft: 8 }}>{q.correct_answer}</span>
                  </div>
                )}

                {/* Explanation */}
                {q.explanation && (
                  <div style={{
                    background: '#FFF7ED', border: '1px solid #FED7AA',
                    borderRadius: 8, padding: '8px 12px', fontSize: 13, color: '#92400E'
                  }}>
                    <strong>Explanation:</strong> {q.explanation}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Results Tab */}
        {tab === 'results' && (
          <div className="card">
            {results.length === 0 ? (
              <div className="empty-state">
                
                <h3>No attempts yet</h3>
                <p>Students haven't taken this quiz yet.</p>
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Score</th>
                      <th>Percentage</th>
                      <th>Result</th>
                      <th>Submitted</th>
                      <th>Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map(r => (
                      <tr key={r.attempt_id}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{r.full_name}</div>
                          <div style={{ fontSize: 11, color: '#94A3B8' }}>{r.email}</div>
                        </td>
                        <td><strong>{r.score}</strong> / {quiz.total_marks}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div className="progress-bar" style={{ width: 70 }}>
                              <div className="progress-fill" style={{
                                width: `${r.percentage}%`,
                                background: r.passed ? '#10B981' : '#EF4444'
                              }} />
                            </div>
                            <span style={{ fontWeight: 600 }}>{r.percentage}%</span>
                          </div>
                        </td>
                        <td>
                          <span className={`badge ${r.passed ? 'badge-green' : 'badge-red'}`}>
                            {r.passed ? 'Pass' : 'Fail'}
                          </span>
                        </td>
                        <td style={{ fontSize: 12, color: '#94A3B8' }}>
                          {new Date(r.submitted_at).toLocaleString()}
                        </td>
                        <td>
                          {r.auto_submitted
                            ? <span className="badge badge-orange">Auto</span>
                            : <span className="badge badge-gray">Manual</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

      </main>
    </div>
  );
}
