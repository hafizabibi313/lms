// src/pages/Feedback.js
import './style.css';
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FiArrowLeft, FiSend } from 'react-icons/fi';
import Sidebar from '../../components/Sidebar';
import API from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export default function Feedback() {
  const { courseId } = useParams();
  const navigate     = useNavigate();
  const { user }     = useAuth();
  const isStudent    = user?.role === 'student';

  const [feedbacks, setFeedbacks] = useState([]);
  const [avgRating, setAvgRating] = useState(0);
  const [course,    setCourse]    = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [rating,    setRating]    = useState(0);
  const [hovered,   setHovered]   = useState(0);
  const [comment,   setComment]   = useState('');
  const [saving,    setSaving]    = useState(false);
  const [myFeedback,setMyFeedback]= useState(null);

  useEffect(() => { fetchAll(); }, [courseId]);

  const fetchAll = async () => {
    try {
      const [cRes, fRes] = await Promise.all([
        API.get(`/courses/${courseId}`),
        API.get(`/feedback/course/${courseId}`),
      ]);
      setCourse(cRes.data.data);
      setFeedbacks(fRes.data.data || []);
      setAvgRating(fRes.data.avg_rating || 0);

      // Check if student already gave feedback
      if (user?.role === 'student') {
        const mine = (fRes.data.data || []).find(f => f.student_id === user.user_id);
        if (mine) { setMyFeedback(mine); setRating(mine.rating); setComment(mine.comment || ''); }
      }
    } catch { toast.error('Failed to load feedback.'); }
    finally   { setLoading(false); }
  };

  const handleSubmit = async () => {
    if (!rating) return toast.error('Please select a rating!');
    setSaving(true);
    try {
      await API.post('/feedback', {
        course_id: parseInt(courseId),
        rating, comment
      });
      toast.success(myFeedback ? 'Feedback updated.' : 'Feedback submitted.');
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit.');
    } finally { setSaving(false); }
  };

  const StarRow = ({ value, onChange, hov, setHov, size = 32 }) => (
    <div style={{ display: 'flex', gap: 6 }}>
      {[1, 2, 3, 4, 5].map(s => (
        <span
          key={s}
          style={{ fontSize: size, cursor: 'pointer', color: s <= (hov || value) ? '#F59E0B' : '#E2E8F0', transition: 'color 0.1s' }}
          onClick={() => onChange(s)}
          onMouseEnter={() => setHov(s)}
          onMouseLeave={() => setHov(0)}
        >★</span>
      ))}
    </div>
  );

  const ratingLabel = ['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent'];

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
            <h1 className="page-title">Course Feedback</h1>
            <p className="page-subtitle">{course?.title}</p>
          </div>
        </div>

        {/* Overall Rating */}
        <div className="card" style={{ marginBottom: 20, textAlign: 'center' }}>
          <div style={{ fontSize: 56, fontWeight: 800, color: '#F59E0B', lineHeight: 1 }}>
            {avgRating ? parseFloat(avgRating).toFixed(1) : '—'}
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', margin: '8px 0' }}>
            {[1,2,3,4,5].map(s => (
              <span key={s} style={{ fontSize: 28, color: s <= Math.round(avgRating) ? '#F59E0B' : '#E2E8F0' }}>★</span>
            ))}
          </div>
          <p style={{ color: '#64748B', fontSize: 14 }}>
            {feedbacks.length} review{feedbacks.length !== 1 ? 's' : ''}
          </p>
        </div>

        {/* Student: Submit Feedback */}
        {isStudent && (
          <div className="card" style={{ marginBottom: 20 }}>
            <h2 className="card-title" style={{ marginBottom: 16 }}>
              {myFeedback ? 'Update Your Review' : 'Write a Review'}
            </h2>
            <div style={{ marginBottom: 16 }}>
              <label className="form-label">Your Rating *</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <StarRow value={rating} onChange={setRating} hov={hovered} setHov={setHovered} />
                {(hovered || rating) > 0 && (
                  <span style={{ fontSize: 14, fontWeight: 600, color: '#F59E0B' }}>
                    {ratingLabel[hovered || rating]}
                  </span>
                )}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Your Comment (optional)</label>
              <textarea className="form-control" rows={3}
                placeholder="Share your experience with this course..."
                value={comment} onChange={e => setComment(e.target.value)} />
            </div>
            <button className="btn btn-primary" onClick={handleSubmit} disabled={saving || !rating}>
              <FiSend /> {saving ? 'Submitting...' : myFeedback ? 'Update Review' : 'Submit Review'}
            </button>
          </div>
        )}

        {/* All Reviews */}
        <div className="card">
          <h2 className="card-title" style={{ marginBottom: 16 }}>All Reviews</h2>
          {feedbacks.length === 0 ? (
            <div className="empty-state">
              
              <h3>No reviews yet</h3>
              <p>Be the first to review this course!</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {feedbacks.map(f => (
                <div key={f.feedback_id} style={{ borderBottom: '1px solid #F1F5F9', paddingBottom: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div className="avatar" style={{ width: 34, height: 34, fontSize: 12 }}>
                        {f.full_name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0,2)}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{f.full_name}</div>
                        <div style={{ fontSize: 11, color: '#94A3B8' }}>{new Date(f.created_at).toLocaleDateString()}</div>
                      </div>
                    </div>
                    <div>
                      {[1,2,3,4,5].map(s => (
                        <span key={s} style={{ color: s <= f.rating ? '#F59E0B' : '#E2E8F0', fontSize: 18 }}>★</span>
                      ))}
                    </div>
                  </div>
                  {f.comment && <p style={{ fontSize: 14, color: '#475569', marginLeft: 44, lineHeight: 1.6 }}>{f.comment}</p>}
                </div>
              ))}
            </div>
          )}
        </div>

      </main>
    </div>
  );
}
