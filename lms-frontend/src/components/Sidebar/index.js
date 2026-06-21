import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import {
  FiHome, FiBook, FiMessageSquare, FiLogOut, FiGrid
} from 'react-icons/fi';
import './style.css';

const studentLinks = [
  { to: '/student/dashboard', icon: <FiHome size={15} />,          label: 'Dashboard' },
  { to: '/courses',           icon: <FiBook size={15} />,          label: 'Browse Courses' },
  { to: '/messages',          icon: <FiMessageSquare size={15} />, label: 'Messages' },
];

const teacherLinks = [
  { to: '/teacher/dashboard', icon: <FiHome size={15} />,          label: 'Dashboard' },
  { to: '/courses',           icon: <FiBook size={15} />,          label: 'My Courses' },
  { to: '/messages',          icon: <FiMessageSquare size={15} />, label: 'Messages' },
];

const adminLinks = [
  { to: '/admin/dashboard', icon: <FiHome size={15} />,          label: 'Dashboard' },
  { to: '/courses',         icon: <FiBook size={15} />,          label: 'All Courses' },
  { to: '/messages',        icon: <FiMessageSquare size={15} />, label: 'Messages' },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const links =
    user?.role === 'teacher' ? teacherLinks :
    user?.role === 'admin'   ? adminLinks   :
    studentLinks;

  const handleLogout = () => {
    logout();
    toast.success('You have been logged out.');
    navigate('/login');
  };

  const initials = user?.full_name
    ?.split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || '?';

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-mark">
          <FiGrid size={16} color="#fff" />
        </div>
        <div>
          <span className="sidebar-logo-name">LMS</span>
          <span className="sidebar-logo-sub">Education Platform</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        <p className="nav-section-label">Navigation</p>
        {links.map(link => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            <span className="nav-icon">{link.icon}</span>
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="avatar">{initials}</div>
          <div className="sidebar-user-info">
            <span className="sidebar-user-name">{user?.full_name}</span>
            <span className="sidebar-user-role">{user?.role}</span>
          </div>
        </div>
        <button className="sidebar-logout-btn" onClick={handleLogout}>
          <FiLogOut size={13} />
          Sign out
        </button>
      </div>
    </aside>
  );
}
