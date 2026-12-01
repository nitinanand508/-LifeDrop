
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

function AdminHospitals() {
  const navigate = useNavigate();

  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    hospital_name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: ''
  });

  const token = localStorage.getItem('token');

  const fetchHospitals = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await fetch(
        'http://localhost:5000/api/hospitals/all',
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to load hospitals.');
      }

      setHospitals(data.hospitals || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }

    fetchHospitals();
  }, []);

  const handleVerify = async (hospital) => {
    const newStatus = Number(hospital.verified) === 1 ? 0 : 1;

    const confirmed = window.confirm(
      newStatus === 1
        ? 'Are you sure you want to verify this hospital?'
        : 'Are you sure you want to unverify this hospital?'
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `http://localhost:5000/api/hospitals/${hospital.id}/verify`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ verified: newStatus })
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to update verification status.');
      }

      alert(
        newStatus === 1
          ? 'Hospital verified successfully!'
          : 'Hospital verification removed successfully!'
      );

      fetchHospitals();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleEdit = (hospital) => {
    setEditingId(hospital.id);

    setForm({
      hospital_name: hospital.hospital_name || '',
      email: hospital.email || '',
      phone: hospital.phone || '',
      address: hospital.address || '',
      city: hospital.city || '',
      state: hospital.state || ''
    });
  };

  const handleFormChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const handleUpdate = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch(
        `http://localhost:5000/api/hospitals/${editingId}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(form)
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to update hospital details.');
      }

      alert('Hospital details updated successfully!');
      setEditingId(null);
      fetchHospitals();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDelete = async (hospital) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${hospital.hospital_name}? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `http://localhost:5000/api/hospitals/${hospital.id}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to delete hospital.');
      }

      alert('Hospital deleted successfully!');
      fetchHospitals();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div style={{
      padding: '25px',
      fontFamily: 'Arial, sans-serif',
      background: '#f5f6fa',
      minHeight: '100vh'
    }}>

      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div>
          <h1>🏥 Hospital Management</h1>
          <p>View and manage all registered hospitals.</p>
        </div>

        <button
          onClick={() => navigate('/admin-dashboard')}
          style={buttonStyle('#34495e')}
        >
          Back to Dashboard
        </button>
      </div>

      <div style={{
        background: 'white',
        padding: '18px',
        borderRadius: '10px',
        marginTop: '20px'
      }}>
        <h3>Total Hospitals: {hospitals.length}</h3>
        <p>
          Verified: {hospitals.filter(h => Number(h.verified) === 1).length}
          {' | '}
          Pending Verification: {hospitals.filter(h => Number(h.verified) !== 1).length}
        </p>
      </div>

      {editingId !== null && (
        <form
          onSubmit={handleUpdate}
          style={{
            background: 'white',
            padding: '20px',
            borderRadius: '10px',
            marginTop: '20px'
          }}
        >
          <h2>Edit Hospital Details</h2>

          {[
            ['hospital_name', 'Hospital Name'],
            ['email', 'Email'],
            ['phone', 'Phone'],
            ['address', 'Address'],
            ['city', 'City'],
            ['state', 'State']
          ].map(([name, label]) => (
            <div key={name} style={{ marginBottom: '12px' }}>
              <label style={{ display: 'block', marginBottom: '5px' }}>
                {label}
              </label>

              <input
                type="text"
                name={name}
                value={form[name]}
                onChange={handleFormChange}
                required
                style={{
                  width: '100%',
                  padding: '10px',
                  boxSizing: 'border-box',
                  border: '1px solid #ccc',
                  borderRadius: '5px'
                }}
              />
            </div>
          ))}

          <button type="submit" style={buttonStyle('#16a085')}>
            Save Changes
          </button>

          <button
            type="button"
            onClick={() => setEditingId(null)}
            style={{ ...buttonStyle('#777'), marginLeft: '10px' }}
          >
            Cancel
          </button>
        </form>
      )}

      {error && (
        <p style={{ color: 'red', marginTop: '20px' }}>{error}</p>
      )}

      {loading ? (
        <p>Loading hospitals...</p>
      ) : hospitals.length === 0 ? (
        <p>No hospitals found.</p>
      ) : (
        <div style={{
          overflowX: 'auto',
          background: 'white',
          marginTop: '20px',
          borderRadius: '10px',
          padding: '15px'
        }}>
          <table style={{
            width: '100%',
            borderCollapse: 'collapse',
            minWidth: '850px'
          }}>
            <thead>
              <tr style={{ background: '#e9edf3' }}>
                {[
                  'ID',
                  'Hospital Name',
                  'Email',
                  'Phone',
                  'City',
                  'State',
                  'Status',
                  'Actions'
                ].map(item => (
                  <th key={item} style={cellStyle}>{item}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {hospitals.map(hospital => (
                <tr key={hospital.id}>
                  <td style={cellStyle}>{hospital.id}</td>
                  <td style={cellStyle}>{hospital.hospital_name}</td>
                  <td style={cellStyle}>{hospital.email}</td>
                  <td style={cellStyle}>{hospital.phone}</td>
                  <td style={cellStyle}>{hospital.city}</td>
                  <td style={cellStyle}>{hospital.state}</td>

                  <td style={cellStyle}>
                    {Number(hospital.verified) === 1 ? (
                      <span style={{ color: 'green', fontWeight: 'bold' }}>
                        Verified
                      </span>
                    ) : (
                      <span style={{ color: '#d97706', fontWeight: 'bold' }}>
                        Not Verified
                      </span>
                    )}
                  </td>

                  <td style={cellStyle}>
                    <button
                      onClick={() => handleVerify(hospital)}
                      style={buttonStyle(
                        Number(hospital.verified) === 1 ? '#d97706' : '#16a085'
                      )}
                    >
                      {Number(hospital.verified) === 1 ? 'Unverify' : 'Verify'}
                    </button>

                    <button
                      onClick={() => handleEdit(hospital)}
                      style={{ ...buttonStyle('#2980b9'), marginTop: '5px' }}
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => handleDelete(hospital)}
                      style={{ ...buttonStyle('#dc2626'), marginTop: '5px' }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const cellStyle = {
  padding: '12px',
  borderBottom: '1px solid #ddd',
  textAlign: 'left',
  verticalAlign: 'top'
};

const buttonStyle = (background) => ({
  background,
  color: 'white',
  border: 'none',
  padding: '8px 12px',
  borderRadius: '5px',
  cursor: 'pointer',
  marginRight: '5px'
});

export default AdminHospitals;
