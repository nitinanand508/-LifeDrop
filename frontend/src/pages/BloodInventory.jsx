
import { useEffect, useState } from 'react';

function BloodInventory() {
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const fetchInventory = async () => {
      try {
        const response = await fetch(
          'http://localhost:5000/api/inventory/list'
        );

        const data = await response.json();

        if (!response.ok) {
          setMessage(data.message || 'Unable to fetch blood inventory');
          return;
        }

        setInventory(data.inventory || []);

        if (!data.inventory || data.inventory.length === 0) {
          setMessage('No blood stock available currently.');
        }
      } catch (error) {
        setMessage('Server se connection nahi ho pa raha hai.');
      } finally {
        setLoading(false);
      }
    };

    fetchInventory();
  }, []);

  return (
    <div style={styles.container}>
      <h1 style={styles.heading}>❤️ LifeDrop</h1>

      <h2 style={styles.title}>Blood Inventory</h2>

      <p style={styles.subtitle}>
        Check available blood stock at verified hospitals.
      </p>

      {loading && <p style={styles.message}>Loading blood inventory...</p>}

      {!loading && message && (
        <p style={styles.message}>{message}</p>
      )}

      <div style={styles.grid}>
        {inventory.map((item) => (
          <div key={item.id} style={styles.card}>
            <div style={styles.bloodIcon}>🩸</div>

            <h2 style={styles.bloodGroup}>
              {item.blood_group}
            </h2>

            <h3 style={styles.units}>
              {item.units} Units
            </h3>

            <p style={styles.hospital}>
              {item.hospital_name}
            </p>

            <p style={styles.city}>
              📍 {item.city || 'Location not provided'}
            </p>

            <p style={styles.available}>
              ✓ Stock Listed
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

const styles = {
  container: {
    maxWidth: '1100px',
    margin: '40px auto',
    padding: '20px',
    fontFamily: 'Arial, sans-serif'
  },
  heading: {
    textAlign: 'center',
    color: '#c62828'
  },
  title: {
    textAlign: 'center',
    fontSize: '30px',
    color: '#333'
  },
  subtitle: {
    textAlign: 'center',
    color: '#666'
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '20px',
    marginTop: '35px'
  },
  card: {
    background: '#fff',
    padding: '25px',
    textAlign: 'center',
    borderRadius: '15px',
    boxShadow: '0 4px 15px rgba(0,0,0,0.1)',
    borderTop: '5px solid #c62828'
  },
  bloodIcon: {
    fontSize: '35px'
  },
  bloodGroup: {
    color: '#c62828',
    fontSize: '32px',
    margin: '10px'
  },
  units: {
    color: '#333'
  },
  hospital: {
    fontWeight: 'bold',
    color: '#444'
  },
  city: {
    color: '#666'
  },
  available: {
    color: 'green',
    fontWeight: 'bold'
  },
  message: {
    textAlign: 'center',
    marginTop: '25px'
  }
};

export default BloodInventory;
