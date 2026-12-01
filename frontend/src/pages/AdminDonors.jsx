
import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

function AdminDonors() {
  const navigate = useNavigate();

  const [donors, setDonors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingDonor, setEditingDonor] = useState(null);
  const [saving, setSaving] = useState(false);

  const token = localStorage.getItem('token');

  const fetchDonors = useCallback(async () => {
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const response = await fetch(
        'http://localhost:5000/api/donors/all',
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to load donors.');
      }

      setDonors(data.donors || []);
    } catch (err) {
      setError(err.message || 'Server connection failed.');
    } finally {
      setLoading(false);
    }
  }, [token, navigate]);

  useEffect(() => {
    fetchDonors();
  }, [fetchDonors]);

  const handleEdit = (donor) => {
    setEditingDonor({
      ...donor,
      last_donation_date: donor.last_donation_date
        ? String(donor.last_donation_date).slice(0, 10)
        : '',
      available: Number(donor.available)
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);

      const response = await fetch(
        `http://localhost:5000/api/donors/${editingDonor.donor_id}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            blood_group: editingDonor.blood_group,
            city: editingDonor.city,
            state: editingDonor.state,
            last_donation_date: editingDonor.last_donation_date || null,
            available: Number(editingDonor.available)
          })
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to update donor.');
      }

      alert('Donor updated successfully!');
      setEditingDonor(null);
      await fetchDonors();

    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (donor) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete the donor profile of ${donor.full_name}? The user's login account will remain safe.`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `http://localhost:5000/api/donors/${donor.donor_id}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to delete donor.');
      }

      alert('Donor profile deleted successfully!');
      await fetchDonors();

    } catch (err) {
      alert(err.message);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <div style={pageStyle}>

      <header style={headerStyle}>
        <div>
          <h1 style={{ color: '#b91c1c', marginBottom: '5px' }}>
            ❤️ LifeDrop
          </h1>
          <p>Admin Panel / Manage Donors</p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={() => navigate('/admin-dashboard')}
            style={buttonStyle}
          >
            Dashboard
          </button>

          <button onClick={handleLogout} style={buttonStyle}>
            Logout
          </button>
        </div>
      </header>

      <section style={cardStyle}>
        <h2>Manage Donors</h2>
        <p>View, edit and delete registered donor profiles.</p>

        <h3 style={{ color: '#b91c1c' }}>
          Total Registered Donors: {donors.length}
        </h3>
      </section>

      {editingDonor && (
        <form onSubmit={handleSave} style={cardStyle}>
          <h2>Edit Donor Details</h2>

          <label>Donor Name</label>
          <input
            value={editingDonor.full_name || ''}
            disabled
            style={inputStyle}
          />

          <label>Email</label>
          <input
            value={editingDonor.email || ''}
            disabled
            style={inputStyle}
          />

          <label>Blood Group</label>
          <select
            value={editingDonor.blood_group}
            onChange={(e) => setEditingDonor({
              ...editingDonor,
              blood_group: e.target.value
            })}
            style={inputStyle}
            required
          >
            {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(group => (
              <option key={group} value={group}>{group}</option>
            ))}
          </select>

          <label>City</label>
          <input
            value={editingDonor.city || ''}
            onChange={(e) => setEditingDonor({
              ...editingDonor,
              city: e.target.value
            })}
            style={inputStyle}
            required
          />

          <label>State</label>
          <input
            value={editingDonor.state || ''}
            onChange={(e) => setEditingDonor({
              ...editingDonor,
              state: e.target.value
            })}
            style={inputStyle}
            required
          />

          <label>Last Donation Date</label>
          <input
            type="date"
            value={editingDonor.last_donation_date}
            onChange={(e) => setEditingDonor({
              ...editingDonor,
              last_donation_date: e.target.value
            })}
            style={inputStyle}
          />

          <label>Availability</label>
          <select
            value={editingDonor.available}
            onChange={(e) => setEditingDonor({
              ...editingDonor,
              available: Number(e.target.value)
            })}
            style={inputStyle}
          >
            <option value={1}>Available</option>
            <option value={0}>Unavailable</option>
          </select>

          <div style={{ display: 'flex', gap: '10px', marginTop: '15px' }}>
            <button type="submit" disabled={saving} style={buttonStyle}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>

            <button
              type="button"
              onClick={() => setEditingDonor(null)}
              style={{ ...buttonStyle, background: '#555' }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading && <p>Loading donors...</p>}

      {error && (
        <p style={{ color: 'red', background: 'white', padding: '15px' }}>
          {error}
        </p>
      )}

      {!loading && !error && (
        <div style={cardStyle}>
          {donors.length === 0 ? (
            <p>No registered donors found.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{
                width: '100%',
                borderCollapse: 'collapse',
                minWidth: '1050px'
              }}>
                <thead>
                  <tr style={{ background: '#b91c1c', color: 'white' }}>
                    {[
                      'ID', 'Name', 'Email', 'Phone',
                      'Blood Group', 'City', 'State',
                      'Last Donation', 'Availability', 'Actions'
                    ].map(heading => (
                      <th key={heading} style={cellStyle}>{heading}</th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {donors.map(donor => (
                    <tr key={donor.donor_id}>
                      <td style={cellStyle}>{donor.donor_id}</td>
                      <td style={cellStyle}>{donor.full_name}</td>
                      <td style={cellStyle}>{donor.email}</td>
                      <td style={cellStyle}>{donor.phone}</td>
                      <td style={cellStyle}>
                        <strong style={{ color: '#b91c1c' }}>
                          {donor.blood_group}
                        </strong>
                      </td>
                      <td style={cellStyle}>{donor.city}</td>
                      <td style={cellStyle}>{donor.state}</td>
                      <td style={cellStyle}>
                        {donor.last_donation_date
                          ? new Date(donor.last_donation_date).toLocaleDateString()
                          : 'Not provided'}
                      </td>
                      <td style={cellStyle}>
                        {Number(donor.available) === 1
                          ? 'Available'
                          : 'Unavailable'}
                      </td>
                      <td style={cellStyle}>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            onClick={() => handleEdit(donor)}
                            style={{ ...actionButton, background: '#2563eb' }}
                          >
                            Edit
                          </button>

                          <button
                            onClick={() => handleDelete(donor)}
                            style={{ ...actionButton, background: '#dc2626' }}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

    </div>
  );
}

const pageStyle = {
  minHeight: '100vh',
  background: '#f4f6fa',
  padding: '25px',
  fontFamily: 'Arial, sans-serif'
};

const headerStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: '12px',
  marginBottom: '25px'
};

const cardStyle = {
  background: 'white',
  padding: '22px',
  borderRadius: '12px',
  marginBottom: '20px',
  overflowX: 'auto'
};

const buttonStyle = {
  padding: '10px 16px',
  background: '#b91c1c',
  color: 'white',
  border: 'none',
  borderRadius: '6px',
  cursor: 'pointer'
};

const actionButton = {
  padding: '8px 12px',
  color: 'white',
  border: 'none',
  borderRadius: '5px',
  cursor: 'pointer'
};

const inputStyle = {
  display: 'block',
  width: '100%',
  maxWidth: '450px',
  padding: '10px',
  margin: '7px 0 15px',
  border: '1px solid #ccc',
  borderRadius: '6px',
  boxSizing: 'border-box'
};

const cellStyle = {
  padding: '12px',
  borderBottom: '1px solid #ddd',
  textAlign: 'left',
  fontSize: '14px'
};

export default AdminDonors;
