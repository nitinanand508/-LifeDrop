
import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

function AdminRequests() {
  const navigate = useNavigate();

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const token = localStorage.getItem('token');

  const fetchRequests = useCallback(async () => {
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const response = await fetch(
        'http://localhost:5000/api/requests/all',
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to load requests.');
      }

      setRequests(data.requests || []);

    } catch (err) {
      setError(err.message || 'Server connection failed.');
    } finally {
      setLoading(false);
    }
  }, [token, navigate]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const updateStatus = async (requestId, status) => {
    const action = status === 'approved' ? 'approve' : 'reject';

    if (!window.confirm(`Are you sure you want to ${action} this request?`)) {
      return;
    }

    try {
      setUpdatingId(requestId);

      const response = await fetch(
        `http://localhost:5000/api/requests/${requestId}/status`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ status })
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to update status.');
      }

      alert(data.message);
      await fetchRequests();

    } catch (err) {
      alert(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const pending = requests.filter(r => r.status === 'pending').length;
  const approved = requests.filter(r => r.status === 'approved').length;
  const rejected = requests.filter(r => r.status === 'rejected').length;

  return (
    <div style={pageStyle}>

      <header style={headerStyle}>
        <div>
          <h1 style={{ color: '#b91c1c', marginBottom: '5px' }}>
            ❤️ LifeDrop
          </h1>
          <p>Admin Panel / Manage Blood Requests</p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            style={buttonStyle}
            onClick={() => navigate('/admin-dashboard')}
          >
            Dashboard
          </button>

          <button style={buttonStyle} onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      <section style={cardStyle}>
        <h2>Manage Blood Requests</h2>
        <p>Review and manage all submitted blood requests.</p>

        <div style={statsStyle}>
          <div style={statCard}>
            <h2>{requests.length}</h2>
            <p>Total Requests</p>
          </div>

          <div style={statCard}>
            <h2 style={{ color: '#d97706' }}>{pending}</h2>
            <p>Pending</p>
          </div>

          <div style={statCard}>
            <h2 style={{ color: '#16a34a' }}>{approved}</h2>
            <p>Approved</p>
          </div>

          <div style={statCard}>
            <h2 style={{ color: '#dc2626' }}>{rejected}</h2>
            <p>Rejected</p>
          </div>
        </div>
      </section>

      {loading && <p>Loading blood requests...</p>}

      {error && (
        <p style={{ color: 'red', background: 'white', padding: '15px' }}>
          {error}
        </p>
      )}

      {!loading && !error && (
        <section style={cardStyle}>
          {requests.length === 0 ? (
            <p>No blood requests found.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={tableStyle}>
                <thead>
                  <tr style={{ background: '#b91c1c', color: 'white' }}>
                    {[
                      'ID',
                      'Requester',
                      'Email',
                      'Phone',
                      'Hospital',
                      'City',
                      'Blood Group',
                      'Units',
                      'Required By',
                      'Status',
                      'Actions'
                    ].map(item => (
                      <th key={item} style={cellStyle}>{item}</th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {requests.map(request => (
                    <tr key={request.request_id}>
                      <td style={cellStyle}>{request.request_id}</td>
                      <td style={cellStyle}>{request.full_name}</td>
                      <td style={cellStyle}>{request.email}</td>
                      <td style={cellStyle}>{request.phone}</td>
                      <td style={cellStyle}>{request.hospital_name}</td>
                      <td style={cellStyle}>{request.city}</td>

                      <td style={cellStyle}>
                        <strong style={{ color: '#b91c1c' }}>
                          {request.blood_group}
                        </strong>
                      </td>

                      <td style={cellStyle}>{request.units}</td>

                      <td style={cellStyle}>
                        {request.required_by
                          ? new Date(request.required_by).toLocaleDateString()
                          : 'Not provided'}
                      </td>

                      <td style={cellStyle}>
                        <strong style={{
                          color:
                            request.status === 'approved' ? '#16a34a' :
                            request.status === 'rejected' ? '#dc2626' :
                            '#d97706'
                        }}>
                          {request.status?.toUpperCase()}
                        </strong>
                      </td>

                      <td style={cellStyle}>
                        {request.status === 'pending' ? (
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button
                              disabled={updatingId === request.request_id}
                              onClick={() => updateStatus(request.request_id, 'approved')}
                              style={{
                                ...actionButton,
                                background: '#16a34a'
                              }}
                            >
                              Approve
                            </button>

                            <button
                              disabled={updatingId === request.request_id}
                              onClick={() => updateStatus(request.request_id, 'rejected')}
                              style={{
                                ...actionButton,
                                background: '#dc2626'
                              }}
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span>Action completed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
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
  marginBottom: '20px'
};

const statsStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
  gap: '15px',
  marginTop: '20px'
};

const statCard = {
  background: '#f4f6fa',
  padding: '15px',
  borderRadius: '10px',
  textAlign: 'center'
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
  padding: '8px 10px',
  color: 'white',
  border: 'none',
  borderRadius: '5px',
  cursor: 'pointer'
};

const tableStyle = {
  width: '100%',
  borderCollapse: 'collapse',
  minWidth: '1250px'
};

const cellStyle = {
  padding: '12px',
  borderBottom: '1px solid #ddd',
  textAlign: 'left',
  fontSize: '13px'
};

export default AdminRequests;
