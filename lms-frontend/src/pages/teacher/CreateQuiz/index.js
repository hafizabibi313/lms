// src/pages/teacher/CreateQuiz.js
import './style.css';
import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FiPlus, FiTrash2, FiArrowLeft, FiSave } from 'react-icons/fi';
import Sidebar from '../../../components/Sidebar';
import API from '../../../api/axios';
import toast from 'react-hot-toast';
import { localInputToUTC } from '../../../utils/datetime';

const blankQuestion = () => ({
  question_text: '', question_type: 'mcq',
  options_json: ['', '', '', ''], correct_answer: '', marks: 1, explanation: ''
});

export default function CreateQuiz() {
  const { courseId } = useParams();
  const navigate     = useNavigate();

  const [form, setForm] = useState({
    title: '', description: '', time_limit_mins: 30,
    passing_score: 50, start_datetime: '', end_datetime: '',
    max_attempts: 1, show_answers: 1
  });
  const [questions, setQuestions] = useState([blankQuestion()]);
  const [saving,    setSaving]    = useState(false);

  const setQ = (i, field, val) => {
    const updated = [...questions];
    updated[i] = { ...updated[i], [field]: val };
    setQuestions(updated);
  };

  const setOption = (qi, oi, val) => {
    const updated = [...questions];
    const opts    = [...updated[qi].options_json];
    opts[oi]      = val;
    updated[qi]   = { ...updated[qi], options_json: opts };
    setQuestions(updated);
  };

  const addQuestion  = () => setQuestions([...questions, blankQuestion()]);
  const removeQuestion = (i) => {
    if (questions.length === 1) return toast.error('At least 1 question required.');
    setQuestions(questions.filter((_, idx) => idx !== i));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title || !form.start_datetime || !form.end_datetime)
      return toast.error('Title, start and end datetime required.');

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.question_text.trim()) return toast.error(`Question ${i + 1}: text is required.`);
      if (!q.correct_answer.trim()) return toast.error(`Question ${i + 1}: correct answer is required.`);
    }

    setSaving(true);
    try {
      // Clean options for non-mcq
      const cleanedQ = questions.map(q => ({
        ...q,
        options_json: q.question_type === 'mcq' ? q.options_json.filter(o => o.trim()) : null,
        marks: parseInt(q.marks) || 1
      }));

      await API.post('/quizzes', {
        course_id:      parseInt(courseId),
        ...form,
        start_datetime:  localInputToUTC(form.start_datetime),
        end_datetime:    localInputToUTC(form.end_datetime),
        time_limit_mins: parseInt(form.time_limit_mins),
        passing_score:   parseFloat(form.passing_score),
        max_attempts:    parseInt(form.max_attempts),
        show_answers:    parseInt(form.show_answers),
        questions:       cleanedQ
      });

      toast.success('Quiz created successfully! ');
      navigate(-1);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create quiz.');
    } finally {
      setSaving(false);
    }
  };

  const totalMarks = questions.reduce((s, q) => s + (parseInt(q.marks) || 0), 0);

  return (
    <div className="layout">
      <Sidebar />
      <main className="main-content">
        <button className="btn btn-outline btn-sm" style={{ marginBottom: 16 }} onClick={() => navigate(-1)}>
          <FiArrowLeft /> Back
        </button>

        <div className="page-header">
          <div>
            <h1 className="page-title">Create Quiz</h1>
            <p className="page-subtitle">Total Marks: <strong>{totalMarks}</strong> · Questions: <strong>{questions.length}</strong></p>
          </div>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
            <FiSave /> {saving ? 'Saving...' : 'Save Quiz'}
          </button>
        </div>

        {/* Quiz Settings */}
        <div className="card" style={{ marginBottom: 20 }}>
          <h2 className="card-title" style={{ marginBottom: 16 }}>Quiz Settings</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Quiz Title *</label>
              <input className="form-control" placeholder="e.g. Midterm Exam - Chapter 1-5"
                value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Description</label>
              <textarea className="form-control" rows={2} placeholder="Instructions for students..."
                value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Start Date & Time *</label>
              <input type="datetime-local" className="form-control"
                value={form.start_datetime} onChange={e => setForm({ ...form, start_datetime: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">End Date & Time *</label>
              <input type="datetime-local" className="form-control"
                value={form.end_datetime} onChange={e => setForm({ ...form, end_datetime: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Time Limit (minutes)</label>
              <input type="number" className="form-control" min={1}
                value={form.time_limit_mins} onChange={e => setForm({ ...form, time_limit_mins: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Passing Score (%)</label>
              <input type="number" className="form-control" min={0} max={100}
                value={form.passing_score} onChange={e => setForm({ ...form, passing_score: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Max Attempts</label>
              <input type="number" className="form-control" min={1} max={5}
                value={form.max_attempts} onChange={e => setForm({ ...form, max_attempts: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Show Correct Answers After</label>
              <select className="form-control"
                value={form.show_answers} onChange={e => setForm({ ...form, show_answers: e.target.value })}>
                <option value={1}>Yes — Show answers after submission</option>
                <option value={0}>No — Hide answers</option>
              </select>
            </div>
          </div>
        </div>

        {/* Questions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {questions.map((q, i) => (
            <div key={i} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 style={{ fontWeight: 700, fontSize: 15 }}>Question {i + 1}</h3>
                <button className="btn btn-danger btn-sm" onClick={() => removeQuestion(i)}>
                  <FiTrash2 /> Remove
                </button>
              </div>

              {/* Type + Marks */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px', gap: 12, marginBottom: 12 }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Question Type</label>
                  <select className="form-control"
                    value={q.question_type}
                    onChange={e => setQ(i, 'question_type', e.target.value)}>
                    <option value="mcq">Multiple Choice (MCQ)</option>
                    <option value="true_false">True / False</option>
                    <option value="short_answer">Short Answer</option>
                  </select>
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Marks</label>
                  <input type="number" className="form-control" min={1}
                    value={q.marks} onChange={e => setQ(i, 'marks', e.target.value)} />
                </div>
              </div>

              {/* Question Text */}
              <div className="form-group">
                <label className="form-label">Question Text *</label>
                <textarea className="form-control" rows={2} placeholder="Enter your question..."
                  value={q.question_text} onChange={e => setQ(i, 'question_text', e.target.value)} />
              </div>

              {/* MCQ Options */}
              {q.question_type === 'mcq' && (
                <div className="form-group">
                  <label className="form-label">Options</label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {q.options_json.map((opt, oi) => (
                      <div key={oi} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ width: 24, fontWeight: 600, color: '#94A3B8', flexShrink: 0 }}>
                          {String.fromCharCode(65 + oi)}.
                        </span>
                        <input className="form-control" placeholder={`Option ${String.fromCharCode(65 + oi)}`}
                          value={opt} onChange={e => setOption(i, oi, e.target.value)} />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Correct Answer */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">
                    Correct Answer *
                    {q.question_type === 'mcq' && <span style={{ color: '#94A3B8', fontWeight: 400 }}> (e.g. Option A text)</span>}
                    {q.question_type === 'true_false' && <span style={{ color: '#94A3B8', fontWeight: 400 }}> (true / false)</span>}
                  </label>
                  {q.question_type === 'true_false' ? (
                    <select className="form-control"
                      value={q.correct_answer} onChange={e => setQ(i, 'correct_answer', e.target.value)}>
                      <option value="">Select...</option>
                      <option value="true">True</option>
                      <option value="false">False</option>
                    </select>
                  ) : (
                    <input className="form-control" placeholder="Correct answer"
                      value={q.correct_answer} onChange={e => setQ(i, 'correct_answer', e.target.value)} />
                  )}
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Explanation (optional)</label>
                  <input className="form-control" placeholder="Why is this the answer?"
                    value={q.explanation} onChange={e => setQ(i, 'explanation', e.target.value)} />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Add Question Button */}
        <button className="btn btn-outline btn-full" style={{ marginTop: 16, padding: 14, fontSize: 15 }}
          onClick={addQuestion}>
          <FiPlus /> Add Question
        </button>

      </main>
    </div>
  );
}
