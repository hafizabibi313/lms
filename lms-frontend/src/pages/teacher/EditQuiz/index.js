// src/pages/teacher/EditQuiz.js
import './style.css';
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiSave, FiTrash2, FiPlus } from 'react-icons/fi';
import Sidebar from '../../../components/Sidebar';
import API from '../../../api/axios';
import toast from 'react-hot-toast';
import { localInputToUTC, utcToLocalInput } from '../../../utils/datetime';

export default function EditQuiz() {
  const { quizId } = useParams();
  const navigate   = useNavigate();

  const [quiz,      setQuiz]      = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [saving,    setSaving]    = useState(false);
  const [form,      setForm]      = useState({});

  useEffect(() => { fetchQuiz(); }, [quizId]);

  const fetchQuiz = async () => {
    try {
      const res = await API.get(`/quizzes/${quizId}`);
      const q   = res.data.data;
      setQuiz(q);
      setForm({
        title:           q.title,
        description:     q.description || '',
        time_limit_mins: q.time_limit_mins,
        passing_score:   q.passing_score,
        start_datetime:  utcToLocalInput(q.start_datetime),
        end_datetime:    utcToLocalInput(q.end_datetime),
        max_attempts:    q.max_attempts,
        show_answers:    q.show_answers,
      });
      setQuestions((q.questions || []).map(qs => ({
        ...qs,
        options_json: qs.options_json || ['', '', '', ''],
      })));
    } catch (err) {
      toast.error('Failed to load quiz.');
      navigate(-1);
    } finally {
      setLoading(false);
    }
  };

  // Save quiz settings
  const saveSettings = async () => {
    setSaving(true);
    try {
      await API.put(`/quizzes/${quizId}`, {
        ...form,
        start_datetime: localInputToUTC(form.start_datetime),
        end_datetime:   localInputToUTC(form.end_datetime),
      });
      toast.success('Quiz settings saved! ');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  // Save individual question
  const saveQuestion = async (q) => {
    try {
      await API.put(`/quizzes/questions/${q.question_id}`, {
        question_text:  q.question_text,
        question_type:  q.question_type,
        options_json:   q.question_type === 'mcq' ? q.options_json.filter(o => o.trim()) : null,
        correct_answer: q.correct_answer,
        marks:          parseInt(q.marks) || 1,
        explanation:    q.explanation,
      });
      toast.success('Question saved! ');
    } catch (err) {
      toast.error('Failed to save question.');
    }
  };

  // Delete question
  const deleteQuestion = async (questionId) => {
    if (!window.confirm('Delete this question?')) return;
    try {
      await API.delete(`/quizzes/questions/${questionId}`);
      toast.success('Question deleted.');
      setQuestions(questions.filter(q => q.question_id !== questionId));
    } catch (err) {
      toast.error('Failed to delete question.');
    }
  };

  // Add new question
  const addQuestion = async () => {
    try {
      await API.post(`/quizzes/${quizId}/questions`, {
        question_text:  'New Question',
        question_type:  'mcq',
        options_json:   ['Option A', 'Option B', 'Option C', 'Option D'],
        correct_answer: 'Option A',
        marks:          1,
      });
      toast.success('Question added!');
      fetchQuiz();
    } catch (err) {
      toast.error('Failed to add question.');
    }
  };

  const setQ = (i, field, val) => {
    const updated = [...questions];
    updated[i] = { ...updated[i], [field]: val };
    setQuestions(updated);
  };

  const setOption = (qi, oi, val) => {
    const updated = [...questions];
    const opts    = [...(updated[qi].options_json || [])];
    opts[oi]      = val;
    updated[qi]   = { ...updated[qi], options_json: opts };
    setQuestions(updated);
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
            <h1 className="page-title">Edit Quiz</h1>
            <p className="page-subtitle">Total Marks: <strong>{questions.reduce((s, q) => s + (parseInt(q.marks)||0), 0)}</strong> · Questions: <strong>{questions.length}</strong></p>
          </div>
          <button className="btn btn-primary" onClick={saveSettings} disabled={saving}>
            <FiSave /> {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>

        {/* Quiz Settings */}
        <div className="card" style={{ marginBottom: 20 }}>
          <h2 className="card-title" style={{ marginBottom: 16 }}>Quiz Settings</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Title</label>
              <input className="form-control" value={form.title || ''}
                onChange={e => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Description</label>
              <textarea className="form-control" rows={2} value={form.description || ''}
                onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Start Date & Time</label>
              <input type="datetime-local" className="form-control" value={form.start_datetime || ''}
                onChange={e => setForm({ ...form, start_datetime: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">End Date & Time</label>
              <input type="datetime-local" className="form-control" value={form.end_datetime || ''}
                onChange={e => setForm({ ...form, end_datetime: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Time Limit (mins)</label>
              <input type="number" className="form-control" min={1} value={form.time_limit_mins || ''}
                onChange={e => setForm({ ...form, time_limit_mins: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Passing Score (%)</label>
              <input type="number" className="form-control" min={0} max={100} value={form.passing_score || ''}
                onChange={e => setForm({ ...form, passing_score: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Max Attempts</label>
              <input type="number" className="form-control" min={1} value={form.max_attempts || ''}
                onChange={e => setForm({ ...form, max_attempts: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Show Correct Answers</label>
              <select className="form-control" value={form.show_answers}
                onChange={e => setForm({ ...form, show_answers: parseInt(e.target.value) })}>
                <option value={1}>Yes</option>
                <option value={0}>No</option>
              </select>
            </div>
          </div>
        </div>

        {/* Questions */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700 }}>Questions</h2>
          <button className="btn btn-outline btn-sm" onClick={addQuestion}>
            <FiPlus /> Add Question
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {questions.map((q, i) => (
            <div key={q.question_id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <h3 style={{ fontWeight: 700 }}>Question {i + 1}</h3>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-success btn-sm" onClick={() => saveQuestion(q)}>
                    <FiSave /> Save
                  </button>
                  <button className="btn btn-danger btn-sm" onClick={() => deleteQuestion(q.question_id)}>
                    <FiTrash2 /> Delete
                  </button>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 130px', gap: 12, marginBottom: 12 }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Type</label>
                  <select className="form-control" value={q.question_type}
                    onChange={e => setQ(i, 'question_type', e.target.value)}>
                    <option value="mcq">Multiple Choice</option>
                    <option value="true_false">True / False</option>
                    <option value="short_answer">Short Answer</option>
                  </select>
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Marks</label>
                  <input type="number" className="form-control" min={1} value={q.marks}
                    onChange={e => setQ(i, 'marks', e.target.value)} />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Question Text</label>
                <textarea className="form-control" rows={2} value={q.question_text}
                  onChange={e => setQ(i, 'question_text', e.target.value)} />
              </div>

              {q.question_type === 'mcq' && (
                <div className="form-group">
                  <label className="form-label">Options</label>
                  {(q.options_json || ['','','','']).map((opt, oi) => (
                    <div key={oi} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <span style={{ width: 24, fontWeight: 600, color: '#94A3B8' }}>{String.fromCharCode(65+oi)}.</span>
                      <input className="form-control" value={opt}
                        onChange={e => setOption(i, oi, e.target.value)} />
                    </div>
                  ))}
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Correct Answer</label>
                  {q.question_type === 'true_false' ? (
                    <select className="form-control" value={q.correct_answer}
                      onChange={e => setQ(i, 'correct_answer', e.target.value)}>
                      <option value="true">True</option>
                      <option value="false">False</option>
                    </select>
                  ) : (
                    <input className="form-control" value={q.correct_answer || ''}
                      onChange={e => setQ(i, 'correct_answer', e.target.value)} />
                  )}
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Explanation</label>
                  <input className="form-control" placeholder="Optional..." value={q.explanation || ''}
                    onChange={e => setQ(i, 'explanation', e.target.value)} />
                </div>
              </div>
            </div>
          ))}
        </div>

        {questions.length === 0 && (
          <div className="card">
            <div className="empty-state">
              
              <h3>No questions yet</h3>
              <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={addQuestion}>
                <FiPlus /> Add First Question
              </button>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
