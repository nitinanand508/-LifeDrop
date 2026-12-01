
import { useState } from 'react';
import './DonorSearch.css';

function DonorSearch() {
  const [bloodGroup, setBloodGroup] = useState('');
  const [city, setCity] = useState('');
  const [donors, setDonors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleSearch = async (e) => {
    e.preventDefault();

    setLoading(true);
    setMessage('');
    setDonors([]);

    try {
      const params = new URLSearchParams();

      if (bloodGroup) params.append('blood_group', bloodGroup);
      if (city.trim()) params.append('city', city.trim());

      const response = await fetch(
        `http://localhost:5000/api/donors/search?${params.toString()}`
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || 'Search failed');
        return;
      }

      setDonors(data.donors || []);

      if (!data.donors || data.donors.length === 0) {
        setMessage('No available donors found.');
      }
    } catch (error) {
      setMessage('Server se connection nahi ho pa raha hai.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="donor-search-page">
      <nav className="search-navbar">
        <h2>❤️ LifeDrop</h2>
      </nav>

      <div className="search-container">
        <h1>Find Blood Donors</h1>
        <p>Search available blood donors near your city.</p>

        <form className="search-form" onSubmit={handleSearch}>
          <label>Blood Group</label>

          <select
            value={bloodGroup}
            onChange={(e) => setBloodGroup(e.target.value)}
          >
            <option value="">All Blood Groups</option>
            <option value="A+">A+</option>
            <option value="A-">A-</option>
            <option value="B+">B+</option>
            <option value="B-">B-</option>
            <option value="AB+">AB+</option>
            <option value="AB-">AB-</option>
            <option value="O+">O+</option>
            <option value="O-">O-</option>
          </select>

          <label>City</label>

          <input
            type="text"
            placeholder="Enter city name"
            value={city}
            onChange={(e) => setCity(e.target.value)}
          />

          <button type="submit" disabled={loading}>
            {loading ? 'Searching...' : 'Search Donors'}
          </button>
        </form>

        {message && <p className="search-message">{message}</p>}

        <div className="donor-results">
          {donors.map((donor, index) => (
            <div className="donor-card" key={index}>
              <div className="blood-badge">
                {donor.blood_group}
              </div>

              <h3>{donor.full_name}</h3>
              <p>📍 {donor.city}, {donor.state}</p>
              <p>Available Donor</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default DonorSearch;
