
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './AdminDashboard.css';

function AdminDashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');

    if (!token || !savedUser) {
      navigate('/login');
      return;
    }

    let parsedUser;

    try {
      parsedUser = JSON.parse(savedUser);
    } catch {
      localStorage.removeItem('user');
      navigate('/login');
      return;
    }

    if (parsedUser.role !== 'admin') {
      navigate('/dashboard');
      return;
    }

    setUser(parsedUser);

    const fetchStats = async () => {
      try {
        const response = await fetch(
          'http://localhost:5000/api/admin/stats',
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || 'Statistics load nahi ho paye.'
          );
        }

        setStats(data.statistics);
      } catch (err) {
        console.error('Statistics error:', err);
        setError(err.message);
      }
    };

    fetchStats();
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  if (!user) {
    return <p>Loading Admin Dashboard...</p>;
  }

  return (
    <div className="admin-page">

      <aside className="admin-sidebar">
        <h2>❤️ LifeDrop</h2>
        <p className="admin-label">ADMIN PANEL</p>

        <button onClick={() => navigate('/admin-dashboard')}>
          Dashboard
        </button>

        <button onClick={() => navigate('/admin-donors')}>
          Manage Donors
        </button>

        <button onClick={() => navigate('/admin-requests')}>
          Manage Blood Requests
        </button>

        <button onClick={() => navigate('/admin-hospitals')}>
          Manage Hospitals
        </button>

        <button onClick={() => navigate('/admin-inventory')}>
          Blood Inventory
        </button>

        <button className="admin-logout" onClick={handleLogout}>
          Logout
        </button>
      </aside>

      <main className="admin-main">

        <header className="admin-header">
          <div>
            <h1>Admin Dashboard</h1>
            <p>Welcome to LifeDrop Management System</p>
          </div>

          <div className="admin-profile">
            <span>👤</span>
            <div>
              <strong>{user.full_name}</strong>
              <p>Administrator</p>
            </div>
          </div>
        </header>

        <section className="admin-welcome">
          <h2>Hello, {user.full_name}! 👋</h2>
          <p>Manage your blood donation platform from one place.</p>
        </section>

        <h2>Platform Statistics</h2>

        {error && (
          <p style={{ color: 'red' }}>{error}</p>
        )}

        {!stats && !error && (
          <p>Loading statistics...</p>
        )}

        {stats && (
          <section className="admin-cards">

            <div className="admin-card">
              <span>👤</span>
              <h3>Total Users</h3>
              <h2>{stats.totalUsers}</h2>
            </div>

            <div className="admin-card">
              <span>👥</span>
              <h3>Total Donors</h3>
              <h2>{stats.totalDonors}</h2>
            </div>

            <div className="admin-card">
              <span>🏥</span>
              <h3>Total Hospitals</h3>
              <h2>{stats.totalHospitals}</h2>
            </div>

            <div className="admin-card">
              <span>📋</span>
              <h3>Total Requests</h3>
              <h2>{stats.totalRequests}</h2>
            </div>

            <div className="admin-card">
              <span>⏳</span>
              <h3>Pending Requests</h3>
              <h2>{stats.pendingRequests}</h2>
            </div>

            <div className="admin-card">
              <span>🩸</span>
              <h3>Available Blood Units</h3>
              <h2>{stats.availableBloodUnits}</h2>
            </div>

          </section>
        )}

        <h2>Management Sections</h2>

        <section className="admin-cards">

          <div className="admin-card">
            <span>🩸</span>
            <h3>Blood Inventory</h3>
            <p>Add, edit and manage hospital blood stock.</p>
            <button onClick={() => navigate('/admin-inventory')}>
              Manage Inventory
            </button>
          </div>

          <div className="admin-card">
            <span>👥</span>
            <h3>Donors</h3>
            <p>Search and manage registered donors.</p>
            <button onClick={() => navigate('/admin-donors')}>
              View Donors
            </button>
          </div>

          <div className="admin-card">
            <span>📋</span>
            <h3>Blood Requests</h3>
            <p>View, approve and reject blood requests.</p>
            <button onClick={() => navigate('/admin-requests')}>
              Manage Requests
            </button>
          </div>

          <div className="admin-card">
            <span>🏥</span>
            <h3>Hospitals</h3>
            <p>Verify, edit and manage registered hospitals.</p>
            <button onClick={() => navigate('/admin-hospitals')}>
              Manage Hospitals
            </button>
          </div>

        </section>

      </main>
    </div>
  );
}

export default AdminDashboard;
