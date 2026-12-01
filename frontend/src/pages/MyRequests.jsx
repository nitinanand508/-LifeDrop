
import { useEffect, useState } from 'react';

function MyRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  const fetchRequests = async () => {
    try {
      const token = localStorage.getItem('token');

      if (!token) {
        setMessage('Please login first.');
        setLoading(false);
        return;
      }

      const response = await fetch(
        'http://localhost:5000/api/requests/my-requests',
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || 'Unable to fetch requests');
        return;
      }

      setRequests(data.requests || []);

      if (!data.requests || data.requests.length === 0) {
        setMessage('You have not submitted any blood requests yet.');
      }

    } catch (error) {
      setMessage('Server se connection nahi ho pa raha hai.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  return (
    <div style={{
      maxWidth: '1000px',
      margin: '40px auto',
      padding: '20px'
    }}>
      <h1 style={{
        color: '#c62828',
        textAlign: 'center'
      }}>
        ❤️ LifeDrop
      </h1>

      <h2 style={{ textAlign: 'center' }}>
        My Blood Requests
      </h2>

      <p style={{
        textAlign: 'center',
        color: '#666'
      }}>
        Track all your blood requests here.
      </p>

      {loading && <p style={{ textAlign: 'center' }}>Loading requests...</p>}

      {!loading && message && (
        <p style={{ textAlign: 'center' }}>{message}</p>
      )}

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
        gap: '20px',
        marginTop: '30px'
      }}>
        {requests.map((request) => (
          <div
            key={request.id}
            style={{
              padding: '22px',
              borderRadius: '12px',
              background: '#fff',
              boxShadow: '0 4px 15px rgba(0,0,0,0.1)',
              borderTop: '5px solid #c62828'
            }}
          >
            <h3 style={{ color: '#c62828' }}>
              Request #{request.id}
            </h3>

            <p><strong>Blood Group:</strong> {request.blood_group}</p>
            <p><strong>Units:</strong> {request.units}</p>
            <p><strong>Hospital:</strong> {request.hospital_name}</p>
            <p><strong>City:</strong> {request.city}</p>

            <p>
              <strong>Required By:</strong>{' '}
              {new Date(request.required_by).toLocaleDateString('en-IN')}
            </p>

            <p>
              <strong>Status:</strong>{' '}
              <span style={{
                color: request.status === 'fulfilled' ? 'green' : '#c77700',
                fontWeight: 'bold'
              }}>
                {request.status.toUpperCase()}
              </span>
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default MyRequests;
