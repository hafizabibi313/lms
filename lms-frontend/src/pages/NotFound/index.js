import './style.css';
import { useNavigate } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';

export default function NotFound() {
  const navigate = useNavigate();
  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', background: 'var(--bg)'
    }}>
      <div style={{ textAlign: 'center', maxWidth: 360, padding: '0 24px' }}>
        <p style={{
          fontSize: 11, fontWeight: 700, letterSpacing: 2,
          color: 'var(--primary)', textTransform: 'uppercase', marginBottom: 16
        }}>Error 404</p>
        <h1 style={{ fontSize: 36, fontWeight: 700, color: 'var(--text)', marginBottom: 10, letterSpacing: '-0.5px' }}>
          Page not found
        </h1>
        <p style={{ color: 'var(--text-3)', fontSize: 14, marginBottom: 28, lineHeight: 1.6 }}>
          The page you're looking for doesn't exist or has been moved.
        </p>
        <button className="btn btn-primary" onClick={() => navigate('/')}>
          <FiArrowLeft size={13} /> Go to Dashboard
        </button>
      </div>
    </div>
  );
}
