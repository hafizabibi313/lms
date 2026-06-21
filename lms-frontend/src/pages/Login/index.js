import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiMail, FiLock, FiEye, FiEyeOff, FiGrid } from 'react-icons/fi';
import toast from 'react-hot-toast';
import API from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import './style.css';

export default function Login() {
  const navigate  = useNavigate();
  const { login } = useAuth();

  const [form,    setForm]    = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [showPw,  setShowPw]  = useState(false);
  const [errors,  setErrors]  = useState({});

  const validate = () => {
    const e = {};
    if (!form.email)    e.email    = 'Email is required.';
    if (!form.password) e.password = 'Password is required.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const { data } = await API.post('/auth/login', form);
      login(data.data, data.token);
      toast.success(`Welcome back, ${data.data.full_name}.`);
      const role = data.data.role;
      if (role === 'student')      navigate('/student/dashboard');
      else if (role === 'teacher') navigate('/teacher/dashboard');
      else                         navigate('/admin/dashboard');
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed.';
      toast.error(msg);
      if (msg.includes('locked')) setErrors({ password: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">

      <div className="login-left">
        <div className="login-left-pattern" />

        <div className="login-brand">
          <div className="login-brand-mark">
            <FiGrid size={18} color="#fff" />
          </div>
          <h1 className="login-brand-name">LMS</h1>
          <p className="login-brand-tagline">
            A complete learning management platform for institutions, educators, and students.
          </p>
        </div>

        <ul className="login-features">
          <li><span className="login-feature-dot" />Access all your courses in one place</li>
          <li><span className="login-feature-dot" />Track your progress in real time</li>
          <li><span className="login-feature-dot" />Connect with teachers and classmates</li>
          <li><span className="login-feature-dot" />Submit assignments and take quizzes</li>
        </ul>

        <p className="login-left-foot">Learning Management System</p>
      </div>

      <div className="login-right">
        <div className="login-form-wrap">
          <h2 className="login-title">Sign in</h2>
          <p className="login-subtitle">Enter your credentials to continue to your dashboard.</p>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <div className="login-input-wrap">
                <FiMail className="login-input-icon" />
                <input
                  type="email"
                  className={`form-control login-input ${errors.email ? 'error' : ''}`}
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                  autoComplete="email"
                />
              </div>
              {errors.email && <p className="form-error">{errors.email}</p>}
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <div className="login-input-wrap">
                <FiLock className="login-input-icon" />
                <input
                  type={showPw ? 'text' : 'password'}
                  className={`form-control login-input login-input-has-right ${errors.password ? 'error' : ''}`}
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="login-eye-btn"
                  onClick={() => setShowPw(!showPw)}
                >
                  {showPw ? <FiEyeOff /> : <FiEye />}
                </button>
              </div>
              {errors.password && <p className="form-error">{errors.password}</p>}
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full btn-lg login-submit-btn"
              disabled={loading}
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="login-footer-link">
            Don't have an account?{' '}
            <Link to="/register">Create one here</Link>
          </p>
        </div>
      </div>

    </div>
  );
}
