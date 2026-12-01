import { useEffect, useState } from 'react';

function Hospitals() {
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const fetchHospitals = async () => {
      try {
        const response = await fetch(
          'http://localhost:5000/api/hospitals/list'
        );

        const data = await response.json();

        if (!response.ok) {
          setMessage(data.message || 'Unable to fetch hospitals');
          return;
        }

        setHospitals(data.hospitals || []);

        if (!data.hospitals || data.hospitals.length === 0) {
          setMessage('No verified hospitals found.');
        }
      } catch (error) {
        setMessage('Server se connection nahi ho pa raha hai.');
      } finally {
        setLoading(false);
      }
    };

    fetchHospitals();
  }, []);

  return (
    <div style={{
      maxWidth: '1000px',
      margin: '40px auto',
      padding: '20px'
    }}>
      <h1 style={{ color: '#c62828', textAlign: 'center' }}>
        ❤️ LifeDrop
      </h1>

      <h2 style={{ textAlign: 'center' }}>Verified Hospitals</h2>

      <p style={{ textAlign: 'center', color: '#666' }}>
        Find hospitals registered with LifeDrop.
      </p>

      {loading && <p>Loading hospitals...</p>}

      {!loading && message && <p>{message}</p>}

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
        gap: '20px',
        marginTop: '30px'
      }}>
        {hospitals.map(hospital => (
          <div key={hospital.id} style={{
            padding: '22px',
            borderRadius: '12px',
            background: '#fff',
            boxShadow: '0 4px 15px rgba(0,0,0,0.1)',
            borderTop: '5px solid #c62828'
          }}>
            <h3 style={{ color: '#c62828' }}>
              {hospital.hospital_name}
            </h3>

            <p><strong>Address:</strong> {hospital.address || 'Not provided'}</p>
            <p><strong>City:</strong> {hospital.city || 'Not provided'}</p>
            <p><strong>State:</strong> {hospital.state || 'Not provided'}</p>
            <p><strong>Phone:</strong> {hospital.phone || 'Not provided'}</p>
            <p><strong>Email:</strong> {hospital.email || 'Not provided'}</p>

            <p style={{ color: 'green', fontWeight: 'bold' }}>
              ✓ Verified Hospital
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Hospitals;