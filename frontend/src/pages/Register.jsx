
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

function Register() {
  const navigate = useNavigate();

  const [role, setRole] = useState('donor');
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    blood_group: '',
    city: '',
    state: '',
    hospital_name: '',
    address: ''
  });

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage('');
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    const payload = {
      full_name: formData.full_name,
      email: formData.email,
      phone: formData.phone,
      password: formData.password,
      role,
      city: formData.city,
      state: formData.state
    };

    if (role === 'donor') {
      payload.blood_group = formData.blood_group;
    } else {
      payload.hospital_name = formData.hospital_name;
      payload.address = formData.address;
    }

    try {
      setLoading(true);

      const response = await fetch(
        'http://localhost:5000/api/auth/register',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Registration failed');
      }

      setMessage(
        role === 'hospital'
          ? 'Registration successful! Your hospital account is awaiting admin verification.'
          : 'Registration successful! You can now login.'
      );

      setTimeout(() => {
        navigate('/login');
      }, 2000);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>

        <h1 style={styles.title}>❤️ LifeDrop</h1>
        <h2 style={styles.heading}>Create Your Account</h2>
        <p style={styles.subtitle}>
          Join LifeDrop and help save lives.
        </p>

        <form onSubmit={handleSubmit}>

          <label style={styles.label}>Register As</label>

          <select
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setError('');
              setMessage('');
            }}
            style={styles.input}
          >
            <option value="donor">Blood Donor</option>
            <option value="hospital">Hospital</option>
          </select>

          <label style={styles.label}>
            {role === 'hospital' ? 'Contact Person Name' : 'Full Name'}
          </label>

          <input
            name="full_name"
            placeholder="Enter your full name"
            value={formData.full_name}
            onChange={handleChange}
            style={styles.input}
            required
          />

          {role === 'hospital' && (
            <>
              <label style={styles.label}>Hospital Name</label>
              <input
                name="hospital_name"
                placeholder="Enter hospital name"
                value={formData.hospital_name}
                onChange={handleChange}
                style={styles.input}
                required
              />
            </>
          )}

          <label style={styles.label}>Email Address</label>
          <input
            type="email"
            name="email"
            placeholder="Enter email"
            value={formData.email}
            onChange={handleChange}
            style={styles.input}
            required
          />

          <label style={styles.label}>Phone Number</label>
          <input
            type="tel"
            name="phone"
            placeholder="Enter phone number"
            value={formData.phone}
            onChange={handleChange}
            style={styles.input}
            maxLength="15"
            required
          />

          {role === 'donor' && (
            <>
              <label style={styles.label}>Blood Group</label>
              <select
                name="blood_group"
                value={formData.blood_group}
                onChange={handleChange}
                style={styles.input}
                required
              >
                <option value="">Select Blood Group</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
              </select>
            </>
          )}

          {role === 'hospital' && (
            <>
              <label style={styles.label}>Hospital Address</label>
              <input
                name="address"
                placeholder="Enter hospital address"
                value={formData.address}
                onChange={handleChange}
                style={styles.input}
              />
            </>
          )}

          <label style={styles.label}>City</label>
          <input
            name="city"
            placeholder="Enter city"
            value={formData.city}
            onChange={handleChange}
            style={styles.input}
            required
          />

          <label style={styles.label}>State</label>
          <input
            name="state"
            placeholder="Enter state"
            value={formData.state}
            onChange={handleChange}
            style={styles.input}
            required
          />

          <label style={styles.label}>Password</label>
          <input
            type="password"
            name="password"
            placeholder="Minimum 8 characters"
            value={formData.password}
            onChange={handleChange}
            style={styles.input}
            minLength="8"
            required
          />

          <label style={styles.label}>Confirm Password</label>
          <input
            type="password"
            name="confirmPassword"
            placeholder="Re-enter password"
            value={formData.confirmPassword}
            onChange={handleChange}
            style={styles.input}
            required
          />

          {error && <p style={styles.error}>{error}</p>}
          {message && <p style={styles.success}>{message}</p>}

          <button
            type="submit"
            disabled={loading}
            style={styles.button}
          >
            {loading ? 'Registering...' : 'Create Account'}
          </button>

        </form>

        <p style={styles.footer}>
          Already have an account?{' '}
          <Link to="/login" style={styles.link}>
            Login
          </Link>
        </p>

      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    background: '#f3f4f6',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '30px 15px'
  },
  card: {
    width: '100%',
    maxWidth: '480px',
    background: '#ffffff',
    padding: '30px',
    borderRadius: '14px',
    boxShadow: '0 5px 25px rgba(0,0,0,0.1)'
  },
  title: {
    color: '#dc2626',
    textAlign: 'center',
    marginBottom: '10px'
  },
  heading: {
    textAlign: 'center',
    color: '#1f2937'
  },
  subtitle: {
    textAlign: 'center',
    color: '#6b7280',
    marginBottom: '25px'
  },
  label: {
    display: 'block',
    fontWeight: '600',
    marginTop: '14px',
    marginBottom: '6px',
    color: '#374151'
  },
  input: {
    width: '100%',
    padding: '12px',
    border: '1px solid #d1d5db',
    borderRadius: '7px',
    fontSize: '15px',
    boxSizing: 'border-box'
  },
  button: {
    width: '100%',
    padding: '13px',
    background: '#dc2626',
    color: '#ffffff',
    border: 'none',
    borderRadius: '7px',
    fontSize: '16px',
    fontWeight: 'bold',
    cursor: 'pointer',
    marginTop: '22px'
  },
  error: {
    color: '#dc2626',
    marginTop: '12px'
  },
  success: {
    color: '#15803d',
    marginTop: '12px'
  },
  footer: {
    textAlign: 'center',
    marginTop: '20px',
    color: '#4b5563'
  },
  link: {
    color: '#dc2626',
    fontWeight: 'bold',
    textDecoration: 'none'
  }
};

export default Register;
