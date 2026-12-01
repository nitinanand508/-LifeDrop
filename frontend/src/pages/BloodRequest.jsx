
import { useState } from 'react';

function BloodRequest() {
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [units, setUnits] = useState(1);
  const [requiredBy, setRequiredBy] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setLoading(true);

    try {
      const token = localStorage.getItem('token');

      if (!token) {
        setMessage('Please login first.');
        return;
      }

      const response = await fetch(
        'http://localhost:5000/api/requests/create',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            hospital_id: 1,
            blood_group: bloodGroup,
            units: Number(units),
            required_by: requiredBy
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || 'Request failed');
        return;
      }

      setMessage('Blood request submitted successfully! ❤️');
      setBloodGroup('O+');
      setUnits(1);
      setRequiredBy('');
    } catch (error) {
      setMessage('Server se connection nahi ho pa raha hai.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      maxWidth: '550px',
      margin: '50px auto',
      padding: '30px',
      background: '#fff',
      borderRadius: '15px',
      boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
    }}>
      <h1 style={{ color: '#c62828', textAlign: 'center' }}>
        ❤️ LifeDrop
      </h1>

      <h2 style={{ textAlign: 'center' }}>Request Blood</h2>

      <p style={{ textAlign: 'center', color: '#666' }}>
        Fill in the details to request blood.
      </p>

      <form onSubmit={handleSubmit}>
        <label>Hospital</label>
        <input
          value="LifeDrop Demo Hospital, Rourkela"
          readOnly
          style={inputStyle}
        />

        <label>Blood Group</label>
        <select
          value={bloodGroup}
          onChange={(e) => setBloodGroup(e.target.value)}
          style={inputStyle}
        >
          {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(group => (
            <option key={group} value={group}>{group}</option>
          ))}
        </select>

        <label>Units Required</label>
        <input
          type="number"
          min="1"
          value={units}
          onChange={(e) => setUnits(e.target.value)}
          required
          style={inputStyle}
        />

        <label>Required By</label>
        <input
          type="date"
          value={requiredBy}
          onChange={(e) => setRequiredBy(e.target.value)}
          min={new Date().toLocaleDateString('en-CA')}
          required
          style={inputStyle}
        />

        <button
          type="submit"
          disabled={loading}
          style={{
            width: '100%',
            padding: '13px',
            background: '#c62828',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            fontSize: '16px',
            cursor: 'pointer',
            marginTop: '15px'
          }}
        >
          {loading ? 'Submitting...' : 'Submit Blood Request'}
        </button>
      </form>

      {message && (
        <p style={{ textAlign: 'center', marginTop: '15px' }}>
          {message}
        </p>
      )}
    </div>
  );
}

const inputStyle = {
  display: 'block',
  width: '100%',
  padding: '12px',
  margin: '8px 0 18px',
  border: '1px solid #ccc',
  borderRadius: '7px',
  boxSizing: 'border-box'
};

export default BloodRequest;
