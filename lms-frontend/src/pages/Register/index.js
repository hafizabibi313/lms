import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiUser, FiMail, FiLock, FiEye, FiEyeOff, FiGrid } from 'react-icons/fi';
import toast from 'react-hot-toast';
import API from '../../api/axios';
import './style.css';

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: '', email: '', password: '', confirm_password: '', role: 'student'
  });
  const [loading, setLoading] = useState(false);
  const [showPw,  setShowPw]  = useState(false);
  const [errors,  setErrors]  = useState({});

  const validate = () => {
    const e = {};
    if (!form.full_name.trim())                          e.full_name        = 'Full name is required.';
    if (!form.email)                                     e.email            = 'Email is required.';
    if (form.password.length < 8)                        e.password         = 'Password must be at least 8 characters.';
    if (form.password !== form.confirm_password)         e.confirm_password = 'Passwords do not match.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await API.post('/auth/register', {
        full_name: form.full_name,
        email:     form.email,
        password:  form.password,
        role:      form.role,
      });
      toast.success('Account created. Please sign in.');
      navigate('/login');
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const set = (field, val) => setForm({ ...form, [field]: val });

  return (
    <div className="register-page">

      <div className="register-left">
        <div className="register-left-inner">
          
          <h1 className="register-brand-name">LMS</h1>
          <p className="register-brand-tagline">
            Join thousands of students and teachers<br />
            learning together every day.
          </p>

          <ul className="register-features">
            <li><span className="register-feature-dot" />Free to register — no credit card needed</li>
            <li><span className="register-feature-dot" />Personalised dashboard for your role</li>
            <li><span className="register-feature-dot" />Access from any device, anytime</li>
            <li><span className="register-feature-dot" />Your data is safe and secure</li>
          </ul>
        </div>
      </div>

      <div className="register-right">
        <div className="register-form-wrap">
          <h2 className="register-title">Create your account</h2>
          <p className="register-subtitle">It only takes a minute to get started</p>

          <form onSubmit={handleSubmit}>

            {/* Role selector */}
            <div className="form-group">
              <label className="form-label">I am a...</label>
              <div className="register-role-row">
                {[
                  { value: 'student', label: 'Student' },
                  { value: 'teacher', label: 'Teacher' },
                ].map(r => (
                  <button
                    key={r.value}
                    type="button"
                    className={`register-role-btn ${form.role === r.value ? 'active' : ''}`}
                    onClick={() => set('role', r.value)}
                  >
                    <span className="register-role-label">{r.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Full Name */}
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <div className="register-input-wrap">
                <FiUser className="register-input-icon" />
                <input
                  className={`form-control register-input ${errors.full_name ? 'error' : ''}`}
                  placeholder="Enter your Name!"
                  value={form.full_name}
                  onChange={e => set('full_name', e.target.value)}
                  autoComplete="name"
                />
              </div>
              {errors.full_name && <p className="form-error">{errors.full_name}</p>}
            </div>

            {/* Email */}
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <div className="register-input-wrap">
                <FiMail className="register-input-icon" />
                <input
                  type="email"
                  className={`form-control register-input ${errors.email ? 'error' : ''}`}
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={e => set('email', e.target.value)}
                  autoComplete="email"
                />
              </div>
              {errors.email && <p className="form-error">{errors.email}</p>}
            </div>

            {/* Password */}
            <div className="form-group">
              <label className="form-label">Password</label>
              <div className="register-input-wrap">
                <FiLock className="register-input-icon" />
                <input
                  type={showPw ? 'text' : 'password'}
                  className={`form-control register-input register-input-has-right ${errors.password ? 'error' : ''}`}
                  placeholder="Minimum 8 characters"
                  value={form.password}
                  onChange={e => set('password', e.target.value)}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="register-eye-btn"
                  onClick={() => setShowPw(!showPw)}
                >
                  {showPw ? <FiEyeOff /> : <FiEye />}
                </button>
              </div>
              {errors.password && <p className="form-error">{errors.password}</p>}
            </div>

            {/* Confirm Password */}
            <div className="form-group">
              <label className="form-label">Confirm Password</label>
              <div className="register-input-wrap">
                <FiLock className="register-input-icon" />
                <input
                  type="password"
                  className={`form-control register-input ${errors.confirm_password ? 'error' : ''}`}
                  placeholder="Re-enter your password"
                  value={form.confirm_password}
                  onChange={e => set('confirm_password', e.target.value)}
                  autoComplete="new-password"
                />
              </div>
              {errors.confirm_password && <p className="form-error">{errors.confirm_password}</p>}
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full btn-lg register-submit-btn"
              disabled={loading}
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <p className="register-footer-link">
            Already have an account?{' '}
            <Link to="/login">Sign in here</Link>
          </p>
        </div>
      </div>

    </div>
  );
}
