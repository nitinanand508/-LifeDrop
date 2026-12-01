
import './App.css';
import { Routes, Route, useNavigate } from 'react-router-dom';

import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';

import AdminDashboard from './pages/AdminDashboard';
import AdminDonors from './pages/AdminDonors';
import AdminRequests from './pages/AdminRequests';
import AdminHospitals from './pages/AdminHospitals';
import AdminBloodInventory from './pages/AdminBloodInventory';

import HospitalDashboard from './pages/HospitalDashboard';

import DonorSearch from './pages/DonorSearch';
import BloodRequest from './pages/BloodRequest';
import MyRequests from './pages/MyRequests';
import Hospitals from './pages/Hospitals';
import BloodInventory from './pages/BloodInventory';

function Home() {
  const navigate = useNavigate();

  return (
    <div className="app">
      <nav className="navbar">
        <div className="logo">
          <span>❤️</span> LifeDrop
        </div>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#about">About</a>
          <a href="#donate">Donate Blood</a>
          <a href="#contact">Contact</a>
        </div>

        <div className="nav-buttons">
          <button className="login-btn" onClick={() => navigate('/login')}>
            Login
          </button>

          <button
            className="register-btn"
            onClick={() => navigate('/register')}
          >
            Register
          </button>
        </div>
      </nav>

      <section className="hero" id="home">
        <div className="hero-content">
          <p className="tagline">GIVE BLOOD, SAVE LIVES</p>

          <h1>
            Every Drop Can
            <span> Save A Life.</span>
          </h1>

          <p className="hero-description">
            Donate blood, spread hope and help people in need.
            Your one donation can make a difference in someone's life.
          </p>

          <div className="hero-buttons">
            <button className="primary-btn" onClick={() => navigate('/login')}>
              Become a Donor
            </button>

            <button className="secondary-btn" onClick={() => navigate('/donors')}>
              Find Blood Donors
            </button>
          </div>

          <div className="stats">
            <div>
              <h2>01</h2>
              <p>Donation can save lives</p>
            </div>

            <div>
              <h2>24/7</h2>
              <p>Support for blood needs</p>
            </div>
          </div>
        </div>

        <div className="hero-image">
          <div className="blood-circle">❤️</div>

          <div className="floating-card">
            <span>❤️</span>
            <div>
              <strong>Be someone's hero</strong>
              <p>Donate blood today</p>
            </div>
          </div>
        </div>
      </section>

      <section className="about" id="about">
        <p className="tagline">ABOUT LIFEDROP</p>
        <h2>Connecting Donors With Those In Need</h2>

        <p>
          LifeDrop is a blood management platform designed to connect
          blood donors, hospitals and people who need blood.
          Together, we can make blood donation easier and faster.
        </p>
      </section>

      <section className="donate" id="donate">
        <h2>Be The Reason Someone Smiles</h2>
        <p>Your small step can give someone a second chance at life.</p>

        <button className="primary-btn" onClick={() => navigate('/blood-request')}>
          Request Blood
        </button>

        <button className="secondary-btn" onClick={() => navigate('/my-requests')}>
          My Blood Requests
        </button>

        <button className="secondary-btn" onClick={() => navigate('/hospitals')}>
          View Hospitals
        </button>

        <button className="secondary-btn" onClick={() => navigate('/inventory')}>
          View Blood Inventory
        </button>
      </section>

      <footer id="contact">
        <h2>❤️ LifeDrop</h2>
        <p>Donate Blood. Save Lives. Spread Humanity.</p>
        <p>© 2026 LifeDrop. All Rights Reserved.</p>
      </footer>
    </div>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/dashboard" element={<Dashboard />} />

      {/* Admin Routes */}
      <Route path="/admin-dashboard" element={<AdminDashboard />} />
      <Route path="/admin-donors" element={<AdminDonors />} />
      <Route path="/admin-requests" element={<AdminRequests />} />
      <Route path="/admin-hospitals" element={<AdminHospitals />} />
      <Route path="/admin-inventory" element={<AdminBloodInventory />} />

      {/* Hospital Route */}
      <Route
        path="/hospital-dashboard"
        element={<HospitalDashboard />}
      />

      {/* Public Routes */}
      <Route path="/donors" element={<DonorSearch />} />
      <Route path="/blood-request" element={<BloodRequest />} />
      <Route path="/my-requests" element={<MyRequests />} />
      <Route path="/hospitals" element={<Hospitals />} />
      <Route path="/inventory" element={<BloodInventory />} />
    </Routes>
  );
}

export default App;
