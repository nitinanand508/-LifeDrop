
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Login.css';

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setMessage('');
    setLoading(true);

    try {
      const response = await fetch(
        'http://localhost:5000/api/auth/login',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
            password
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || 'Login failed');
        return;
      }

      if (!data.token || !data.user) {
        setMessage('Invalid server response');
        return;
      }

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));

      if (data.user.role === 'admin') {
        navigate('/admin-dashboard');
      } 
      else if (data.user.role === 'hospital') {
        navigate('/hospital-dashboard');
      } 
      else if (data.user.role === 'donor') {
        navigate('/dashboard');
      } 
      else {
        setMessage('Unknown user role');
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }

    } catch (error) {
      setMessage('Server se connection nahi ho pa raha hai.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <h1>❤️ LifeDrop</h1>
        <h2>Welcome Back!</h2>
        <p>Login to your LifeDrop account</p>

        <form onSubmit={handleLogin}>
          <label>Email Address</label>
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label>Password</label>
          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button type="submit" disabled={loading}>
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        {message && (
          <div className="login-message">{message}</div>
        )}

        <p className="login-footer">
          Donate Blood. Save Lives.
        </p>
      </div>
    </div>
  );
}

export default Login;
