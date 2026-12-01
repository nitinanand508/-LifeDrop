
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Dashboard.css';

function Dashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [donor, setDonor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState('');

  const [form, setForm] = useState({
    blood_group: '',
    city: '',
    state: '',
    last_donation_date: '',
    available: '1'
  });

  useEffect(() => {
    const token = localStorage.getItem('token');

    if (!token) {
      navigate('/login');
      return;
    }

    const fetchProfile = async () => {
      try {
        const response = await fetch(
          'http://localhost:5000/api/auth/donor-profile',
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await response.json();

        if (!response.ok) {
          setMessage(data.message || 'Profile load nahi ho payi.');
          return;
        }

        setDonor(data.donor);
        setUser({
          full_name: data.donor.full_name,
          email: data.donor.email
        });

      } catch (error) {
        setMessage('Server se connection nahi ho pa raha hai.');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [navigate]);

  const handleEdit = () => {
    setForm({
      blood_group: donor.blood_group || '',
      city: donor.city || '',
      state: donor.state || '',
      last_donation_date: donor.last_donation_date
        ? String(donor.last_donation_date).slice(0, 10)
        : '',
      available: String(donor.available)
    });

    setMessage('');
    setEditing(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();

    const token = localStorage.getItem('token');
    setSaving(true);
    setMessage('');

    try {
      const response = await fetch(
        'http://localhost:5000/api/auth/donor-profile',
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            blood_group: form.blood_group,
            city: form.city,
            state: form.state,
            last_donation_date: form.last_donation_date || null,
            available: Number(form.available)
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || 'Profile update nahi ho payi.');
        return;
      }

      setDonor((prev) => ({
        ...prev,
        ...form,
        available: Number(form.available),
        last_donation_date: form.last_donation_date || null
      }));

      setEditing(false);
      setMessage('Profile successfully updated! ❤️');

    } catch (error) {
      setMessage('Server se connection nahi ho pa raha hai.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  if (loading) {
    return <h2 className="dashboard-loading">Loading Dashboard...</h2>;
  }

  return (
    <div className="dashboard-page">

      <nav className="dashboard-navbar">
        <h2>❤️ LifeDrop</h2>
        <button onClick={handleLogout}>Logout</button>
      </nav>

      <main className="dashboard-content">

        <h1>
          Welcome, {user?.full_name || 'User'}! ❤️
        </h1>

        <p className="dashboard-subtitle">
          Welcome to your LifeDrop Dashboard.
        </p>

        {message && <p className="dashboard-error">{message}</p>}

        {donor && (
          <div className="profile-card">
            <h2>My Donor Profile</h2>

            {!editing ? (
              <>
                <div className="profile-details">
                  <p><strong>Name:</strong> {donor.full_name}</p>
                  <p><strong>Email:</strong> {donor.email}</p>
                  <p><strong>Phone:</strong> {donor.phone}</p>
                  <p><strong>Blood Group:</strong> {donor.blood_group}</p>
                  <p><strong>City:</strong> {donor.city}</p>
                  <p><strong>State:</strong> {donor.state}</p>
                  <p>
                    <strong>Last Donation:</strong>{' '}
                    {donor.last_donation_date
                      ? String(donor.last_donation_date).slice(0, 10)
                      : 'Not provided'}
                  </p>
                  <p>
                    <strong>Availability:</strong>{' '}
                    {Number(donor.available) === 1
                      ? 'Available'
                      : 'Not Available'}
                  </p>
                </div>

                <button className="edit-profile-btn" onClick={handleEdit}>
                  Edit Profile
                </button>
              </>
            ) : (
              <form className="edit-profile-form" onSubmit={handleSave}>

                <label>Blood Group</label>
                <select
                  name="blood_group"
                  value={form.blood_group}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select Blood Group</option>
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(
                    (group) => (
                      <option key={group} value={group}>{group}</option>
                    )
                  )}
                </select>

                <label>City</label>
                <input
                  type="text"
                  name="city"
                  value={form.city}
                  onChange={handleChange}
                  required
                />

                <label>State</label>
                <input
                  type="text"
                  name="state"
                  value={form.state}
                  onChange={handleChange}
                  required
                />

                <label>Last Donation Date</label>
                <input
                  type="date"
                  name="last_donation_date"
                  value={form.last_donation_date}
                  onChange={handleChange}
                />

                <label>Donor Availability</label>
                <select
                  name="available"
                  value={form.available}
                  onChange={handleChange}
                >
                  <option value="1">Available</option>
                  <option value="0">Not Available</option>
                </select>

                <div className="edit-buttons">
                  <button type="submit" disabled={saving}>
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                </div>

              </form>
            )}
          </div>
        )}

      </main>

    </div>
  );
}

export default Dashboard;
