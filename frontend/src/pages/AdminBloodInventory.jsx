
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

function AdminBloodInventory() {
  const navigate = useNavigate();

  const [inventory, setInventory] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    hospital_id: '',
    blood_group: 'A+',
    units: ''
  });

  const token = localStorage.getItem('token');

  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      setMessage('');

      const [inventoryResponse, hospitalResponse] = await Promise.all([
        fetch('http://localhost:5000/api/inventory/all', {
          headers
        }),
        fetch('http://localhost:5000/api/hospitals/all', {
          headers
        })
      ]);

      const inventoryData = await inventoryResponse.json();
      const hospitalData = await hospitalResponse.json();

      if (!inventoryResponse.ok || !inventoryData.success) {
        throw new Error(inventoryData.message || 'Inventory load failed');
      }

      if (!hospitalResponse.ok || !hospitalData.success) {
        throw new Error(hospitalData.message || 'Hospitals load failed');
      }

      setInventory(inventoryData.inventory || []);
      setHospitals(hospitalData.hospitals || []);

    } catch (error) {
      console.error(error);
      setMessage(error.message || 'Unable to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }

    const savedUser = localStorage.getItem('user');

    try {
      const user = JSON.parse(savedUser);

      if (!user || user.role !== 'admin') {
        navigate('/dashboard');
        return;
      }
    } catch {
      navigate('/login');
      return;
    }

    fetchData();
  }, []);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const resetForm = () => {
    setForm({
      hospital_id: '',
      blood_group: 'A+',
      units: ''
    });
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');

    if (!form.hospital_id || form.units === '') {
      setMessage('Please fill all fields.');
      return;
    }

    const units = Number(form.units);

    if (!Number.isInteger(units) || units < 0) {
      setMessage('Units must be a valid non-negative whole number.');
      return;
    }

    try {
      const url = editingId
        ? `http://localhost:5000/api/inventory/${editingId}`
        : 'http://localhost:5000/api/inventory/add';

      const response = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers,
        body: JSON.stringify({
          hospital_id: Number(form.hospital_id),
          blood_group: form.blood_group,
          units
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to save inventory');
      }

      setMessage(data.message);
      resetForm();
      await fetchData();

    } catch (error) {
      setMessage(error.message);
    }
  };

  const handleEdit = (item) => {
    setEditingId(item.id);

    setForm({
      hospital_id: String(item.hospital_id),
      blood_group: item.blood_group,
      units: String(item.units)
    });

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this inventory record?'
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `http://localhost:5000/api/inventory/${id}`,
        {
          method: 'DELETE',
          headers
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to delete inventory');
      }

      setMessage(data.message);
      await fetchData();

    } catch (error) {
      setMessage(error.message);
    }
  };

  return (
    <div style={styles.container}>
      <button
        style={styles.backButton}
        onClick={() => navigate('/admin-dashboard')}
      >
        ← Back to Dashboard
      </button>

      <h1 style={styles.heading}>❤️ LifeDrop</h1>
      <h2 style={styles.title}>Admin Blood Inventory</h2>

      <p style={styles.subtitle}>
        Add, update and manage hospital blood stock.
      </p>

      <form style={styles.form} onSubmit={handleSubmit}>
        <h2>{editingId ? 'Edit Blood Stock' : 'Add Blood Stock'}</h2>

        <label style={styles.label}>Select Hospital</label>

        <select
          name="hospital_id"
          value={form.hospital_id}
          onChange={handleChange}
          style={styles.input}
          required
        >
          <option value="">Select Hospital</option>

          {hospitals.map((hospital) => (
            <option key={hospital.id} value={hospital.id}>
              {hospital.hospital_name} - {hospital.city}
            </option>
          ))}
        </select>

        <label style={styles.label}>Blood Group</label>

        <select
          name="blood_group"
          value={form.blood_group}
          onChange={handleChange}
          style={styles.input}
        >
          {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(
            (group) => (
              <option key={group} value={group}>
                {group}
              </option>
            )
          )}
        </select>

        <label style={styles.label}>Available Units</label>

        <input
          type="number"
          name="units"
          min="0"
          step="1"
          value={form.units}
          onChange={handleChange}
          placeholder="Enter available units"
          style={styles.input}
          required
        />

        <button type="submit" style={styles.saveButton}>
          {editingId ? 'Update Stock' : 'Add Stock'}
        </button>

        {editingId && (
          <button
            type="button"
            style={styles.cancelButton}
            onClick={resetForm}
          >
            Cancel Edit
          </button>
        )}
      </form>

      {message && (
        <p style={styles.message}>{message}</p>
      )}

      <h2 style={styles.listTitle}>All Blood Inventory Records</h2>

      {loading ? (
        <p style={styles.message}>Loading inventory...</p>
      ) : inventory.length === 0 ? (
        <p style={styles.message}>No inventory records found.</p>
      ) : (
        <div style={styles.tableWrapper}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Hospital</th>
                <th style={styles.th}>City</th>
                <th style={styles.th}>Blood Group</th>
                <th style={styles.th}>Units</th>
                <th style={styles.th}>Actions</th>
              </tr>
            </thead>

            <tbody>
              {inventory.map((item) => (
                <tr key={item.id}>
                  <td style={styles.td}>{item.hospital_name}</td>
                  <td style={styles.td}>{item.city || '-'}</td>
                  <td style={styles.td}>
                    <strong style={styles.bloodGroup}>
                      {item.blood_group}
                    </strong>
                  </td>
                  <td style={styles.td}>{item.units}</td>
                  <td style={styles.td}>
                    <button
                      style={styles.editButton}
                      onClick={() => handleEdit(item)}
                    >
                      Edit
                    </button>

                    <button
                      style={styles.deleteButton}
                      onClick={() => handleDelete(item.id)}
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

const styles = {
  container: {
    maxWidth: '1150px',
    margin: '30px auto',
    padding: '20px',
    fontFamily: 'Arial, sans-serif'
  },
  heading: {
    textAlign: 'center',
    color: '#c62828'
  },
  title: {
    textAlign: 'center',
    color: '#333',
    fontSize: '30px'
  },
  subtitle: {
    textAlign: 'center',
    color: '#666'
  },
  backButton: {
    padding: '10px 16px',
    background: '#333',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer'
  },
  form: {
    maxWidth: '550px',
    margin: '30px auto',
    padding: '25px',
    background: '#fff',
    borderRadius: '12px',
    boxShadow: '0 3px 15px rgba(0,0,0,0.1)'
  },
  label: {
    display: 'block',
    marginTop: '15px',
    marginBottom: '7px',
    fontWeight: 'bold'
  },
  input: {
    width: '100%',
    padding: '12px',
    border: '1px solid #ccc',
    borderRadius: '6px',
    boxSizing: 'border-box'
  },
  saveButton: {
    width: '100%',
    marginTop: '20px',
    padding: '12px',
    background: '#c62828',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer'
  },
  cancelButton: {
    width: '100%',
    marginTop: '10px',
    padding: '10px',
    background: '#666',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer'
  },
  message: {
    textAlign: 'center',
    margin: '20px',
    color: '#c62828'
  },
  listTitle: {
    marginTop: '40px',
    color: '#333'
  },
  tableWrapper: {
    overflowX: 'auto'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    marginTop: '20px',
    background: 'white'
  },
  th: {
    padding: '13px',
    background: '#c62828',
    color: 'white',
    textAlign: 'left'
  },
  td: {
    padding: '12px',
    borderBottom: '1px solid #ddd'
  },
  bloodGroup: {
    color: '#c62828',
    fontSize: '18px'
  },
  editButton: {
    padding: '7px 12px',
    marginRight: '6px',
    background: '#1976d2',
    color: 'white',
    border: 'none',
    borderRadius: '5px',
    cursor: 'pointer'
  },
  deleteButton: {
    padding: '7px 12px',
    background: '#c62828',
    color: 'white',
    border: 'none',
    borderRadius: '5px',
    cursor: 'pointer'
  }
};

export default AdminBloodInventory;
