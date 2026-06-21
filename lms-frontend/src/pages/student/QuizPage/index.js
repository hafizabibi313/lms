// src/pages/student/QuizPage.js
import './style.css';
import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../../../api/axios';
import toast from 'react-hot-toast';

export default function QuizPage() {
  const { quizId } = useParams();
  const navigate   = useNavigate();
  const [quiz,      setQuiz]      = useState(null);
  const [answers,   setAnswers]   = useState({});
  const [timeLeft,  setTimeLeft]  = useState(0);
  const [loading,   setLoading]   = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [result,    setResult]    = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    fetchQuiz();
    return () => clearInterval(timerRef.current);
  }, []);

  const fetchQuiz = async () => {
    try {
      const res = await API.get(`/quizzes/${quizId}`);
      const q   = res.data.data;
      setQuiz(q);
      setTimeLeft(q.time_limit_mins * 60);
      startTimer(q.time_limit_mins * 60);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot load quiz.');
      navigate(-1);
    } finally {
      setLoading(false);
    }
  };

  const startTimer = (seconds) => {
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          handleSubmit(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleSubmit = async (autoSubmit = false) => {
    if (submitted) return;
    if (!autoSubmit && !window.confirm('Submit quiz? You cannot change answers after submission.')) return;
    clearInterval(timerRef.current);
    setSubmitted(true);
    try {
      const res = await API.post(`/quizzes/${quizId}/submit`, {
        answers,
        auto_submitted: autoSubmit
      });
      setResult(res.data.data);
      toast.success(autoSubmit ? '⏰ Time up! Auto-submitted.' : 'Quiz submitted!');
    } catch (err) {
      toast.error('Submission failed.');
    }
  };

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
      <div className="spinner" />
    </div>
  );

  // Result screen
  if (result) return (
    <div style={{ minHeight: '100vh', background: '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div className="card" style={{ maxWidth: 480, width: '100%', textAlign: 'center' }}>
        <div style={{ fontSize: 64, marginBottom: 16 }}>
          
        </div>
        <h2 style={{ fontSize: 24, fontWeight: 700, marginBottom: 8 }}>
          {result.passed ? 'Congratulations!' : 'Better Luck Next Time'}
        </h2>
        <p style={{ color: '#64748B', marginBottom: 24 }}>
          {result.passed ? 'You passed the quiz!' : 'You did not meet the passing score.'}
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 24 }}>
          {[
            { label: 'Score',         value: `${result.score} / ${result.total_marks}` },
            { label: 'Percentage',    value: `${result.percentage}%` },
            { label: 'Passing Score', value: `${result.passing_score}%` },
            { label: 'Result',        value: result.passed ? 'PASS' : 'FAIL' },
          ].map(item => (
            <div key={item.label} style={{ background: '#F8FAFC', borderRadius: 8, padding: '12px' }}>
              <div style={{ fontSize: 11, color: '#94A3B8', textTransform: 'uppercase', marginBottom: 4 }}>{item.label}</div>
              <div style={{ fontSize: 18, fontWeight: 700 }}>{item.value}</div>
            </div>
          ))}
        </div>

        {/* Progress bar */}
        <div style={{ marginBottom: 24 }}>
          <div className="progress-bar">
            <div className="progress-fill" style={{
              width: `${result.percentage}%`,
              background: result.passed ? '#10B981' : '#EF4444'
            }} />
          </div>
          <div style={{ fontSize: 12, color: '#64748B', marginTop: 4 }}>{result.percentage}% achieved</div>
        </div>

        <button className="btn btn-primary btn-full" onClick={() => navigate(-1)}>
          ← Back to Course
        </button>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight: '100vh', background: '#F1F5F9', padding: 20 }}>
      <div className="quiz-container">

        {/* Quiz Header */}
        <div className="quiz-header">
          <div>
            <div style={{ fontSize: 12, opacity: 0.8, marginBottom: 4 }}>Quiz</div>
            <h2 style={{ fontSize: 18, fontWeight: 700 }}>{quiz?.title}</h2>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 11, opacity: 0.8, marginBottom: 2 }}>Time Remaining</div>
            <div className={`quiz-timer ${timeLeft < 60 ? 'warning' : ''}`}>
              {formatTime(timeLeft)}
            </div>
          </div>
        </div>

        {/* Progress */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#64748B', marginBottom: 6 }}>
            <span>Progress</span>
            <span>{Object.keys(answers).length} / {quiz?.questions?.length} answered</span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{
              width: `${(Object.keys(answers).length / (quiz?.questions?.length || 1)) * 100}%`
            }} />
          </div>
        </div>

        {/* Questions */}
        {quiz?.questions?.map((q, idx) => (
          <div key={q.question_id} className="question-card">
            <div className="question-num">Question {idx + 1} of {quiz.questions.length} · {q.marks} mark{q.marks > 1 ? 's' : ''}</div>
            <div className="question-text">{q.question_text}</div>

            {/* MCQ */}
            {q.question_type === 'mcq' && q.options_json?.map((opt, i) => (
              <label key={i} className={`option-label ${answers[q.question_id] === opt ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name={`q_${q.question_id}`}
                  value={opt}
                  checked={answers[q.question_id] === opt}
                  onChange={() => setAnswers({ ...answers, [q.question_id]: opt })}
                  style={{ accentColor: '#2563EB' }}
                />
                {opt}
              </label>
            ))}

            {/* True/False */}
            {q.question_type === 'true_false' && ['true', 'false'].map(opt => (
              <label key={opt} className={`option-label ${answers[q.question_id] === opt ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name={`q_${q.question_id}`}
                  value={opt}
                  checked={answers[q.question_id] === opt}
                  onChange={() => setAnswers({ ...answers, [q.question_id]: opt })}
                  style={{ accentColor: '#2563EB' }}
                />
                {opt === 'true' ? 'True' : 'False'}
              </label>
            ))}

            {/* Short Answer */}
            {q.question_type === 'short_answer' && (
              <textarea
                className="form-control"
                rows={3}
                placeholder="Type your answer here..."
                value={answers[q.question_id] || ''}
                onChange={e => setAnswers({ ...answers, [q.question_id]: e.target.value })}
              />
            )}
          </div>
        ))}

        {/* Submit Button */}
        <div style={{ textAlign: 'center', marginTop: 24 }}>
          <button
            className="btn btn-primary"
            style={{ padding: '12px 48px', fontSize: 15 }}
            onClick={() => handleSubmit(false)}
            disabled={submitted}
          >
            {submitted ? 'Submitting...' : 'Submit Quiz'}
          </button>
        </div>

      </div>
    </div>
  );
}
