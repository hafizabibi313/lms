import './style.css';
import { useState, useEffect } from 'react';
import { FiUsers, FiBook, FiUserCheck, FiToggleLeft, FiToggleRight } from 'react-icons/fi';
import Sidebar from '../../../components/Sidebar';
import API from '../../../api/axios';
import toast from 'react-hot-toast';

export default function AdminDashboard() {
  const [stats,   setStats]   = useState(null);
  const [users,   setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    try {
      const [statsRes, usersRes] = await Promise.all([
        API.get('/admin/stats'),
        API.get('/admin/users'),
      ]);
      setStats(statsRes.data.data);
      setUsers(usersRes.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const toggleUser = async (id, name) => {
    try {
      await API.patch(`/admin/users/${id}/toggle`);
      toast.success(`${name} status updated.`);
      fetchAll();
    } catch {
      toast.error('Failed to update user.');
    }
  };

  const roleColors = { admin: 'badge-red', teacher: 'badge-blue', student: 'badge-green' };

  return (
    <div className="layout">
      <Sidebar />
      <main className="main-content">

        <div className="page-header">
          <div>
            <h1 className="page-title">Admin Dashboard</h1>
            <p className="page-subtitle">Platform overview and user management.</p>
          </div>
        </div>

        {stats && (
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon blue"><FiUsers size={17} /></div>
              <div className="stat-info">
                <div className="stat-value">{stats.users?.total || 0}</div>
                <div className="stat-label">Total Users</div>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon green"><FiUserCheck size={17} /></div>
              <div className="stat-info">
                <div className="stat-value">{stats.users?.teachers || 0}</div>
                <div className="stat-label">Teachers</div>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon orange"><FiUserCheck size={17} /></div>
              <div className="stat-info">
                <div className="stat-value">{stats.users?.students || 0}</div>
                <div className="stat-label">Students</div>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon purple"><FiBook size={17} /></div>
              <div className="stat-info">
                <div className="stat-value">{stats.courses || 0}</div>
                <div className="stat-label">Total Courses</div>
              </div>
            </div>
          </div>
        )}

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">All Users</h2>
            <span className="badge badge-gray">{users.length} total</span>
          </div>

          {loading ? (
            <div className="loading-page"><div className="spinner" /></div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Joined</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.user_id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                          <div className="avatar" style={{ width: 28, height: 28, fontSize: 10 }}>
                            {u.full_name?.slice(0, 2).toUpperCase()}
                          </div>
                          <span style={{ fontWeight: 500 }}>{u.full_name}</span>
                        </div>
                      </td>
                      <td style={{ color: 'var(--text-3)' }}>{u.email}</td>
                      <td>
                        <span className={`badge ${roleColors[u.role] || 'badge-gray'}`}>
                          {u.role}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${u.is_active ? 'badge-green' : 'badge-gray'}`}>
                          {u.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-3)' }}>
                        {new Date(u.created_at).toLocaleDateString()}
                      </td>
                      <td>
                        <button
                          className={`btn btn-sm ${u.is_active ? 'btn-outline' : 'btn-success'}`}
                          onClick={() => toggleUser(u.user_id, u.full_name)}
                        >
                          {u.is_active
                            ? <><FiToggleLeft size={13} /> Deactivate</>
                            : <><FiToggleRight size={13} /> Activate</>}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </main>
    </div>
  );
}
