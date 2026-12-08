import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

function BookParcelPage() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [serviceType, setServiceType] = useState('standard');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedTrackingId, setBookedTrackingId] = useState('');

  useEffect(() => {
    async function loadHubs() {
      try {
        const res = await api.get('/api/v1/hubs');
        const loadedHubs = res.data.hubs || [];
        setHubs(loadedHubs);
        const firstOperational = loadedHubs.find((h) => h.isOperational);
        if (firstOperational) {
          setOriginHubId(firstOperational._id);
        }
      } catch {
        setError('Failed to load hubs from server.');
      }
    }
    loadHubs();
  }, []);

  // Derived directly during render (not stored in separate state)
  const parsedWeight = Number(weightKg);
  const estimate =
    Number.isFinite(parsedWeight) && parsedWeight > 0
      ? Math.round((50 + 20 * parsedWeight) * (serviceType === 'express' ? 1.5 : 1))
      : 0;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBookedTrackingId('');
    setSubmitting(true);

    try {
      const res = await api.post(
        '/api/v1/parcels',
        {
          originHubId,
          destinationCity,
          weightKg: Number(weightKg),
          serviceType,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setBookedTrackingId(res.data.parcel.trackingId);
      setDestinationCity('');
      setWeightKg('1');
      setServiceType('standard');
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setError(
        err.response?.data?.message || 'Unable to book parcel. Please check inputs.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="card card-accent" style={{ maxWidth: '560px', margin: '0 auto' }}>
      <h2 className="page-title" style={{ marginBottom: '0.25rem' }}>
        Book a Parcel
      </h2>
      <p className="page-subtitle" style={{ marginBottom: '1.25rem' }}>
        Select an operational origin hub and enter shipment details.
      </p>

      {role !== 'customer' && (
        <div className="alert-warning" style={{ marginBottom: '1rem' }}>
          Signed in as <strong>{role}</strong>. Booking parcels requires a{' '}
          <strong>customer</strong> account.
        </div>
      )}

      {error && (
        <div className="alert-error" style={{ marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {bookedTrackingId && (
        <div className="alert-success" style={{ marginBottom: '1rem' }}>
          Parcel booked successfully! Tracking ID:{' '}
          <strong>{bookedTrackingId}</strong>
        </div>
      )}

      <form className="form-grid" onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="originHub">Origin Hub</label>
          <select
            id="originHub"
            value={originHubId}
            onChange={(e) => setOriginHubId(e.target.value)}
            required
          >
            <option value="">-- Select Origin Hub --</option>
            {hubs.map((hub) => (
              <option key={hub._id} value={hub._id}>
                {hub.name} ({hub.city}){!hub.isOperational ? ' [Inactive]' : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="destinationCity">Destination City</label>
          <input
            id="destinationCity"
            type="text"
            value={destinationCity}
            onChange={(e) => setDestinationCity(e.target.value)}
            required
            placeholder="e.g. Mumbai"
          />
        </div>

        <div className="form-group">
          <label htmlFor="weightKg">Weight (kg)</label>
          <input
            id="weightKg"
            type="number"
            step="0.1"
            min="0.1"
            max="30"
            value={weightKg}
            onChange={(e) => setWeightKg(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="serviceType">Service Type</label>
          <select
            id="serviceType"
            value={serviceType}
            onChange={(e) => setServiceType(e.target.value)}
          >
            <option value="standard">Standard</option>
            <option value="express">Express (1.5x)</option>
          </select>
        </div>

        <div className="estimate-box">Estimated charge: ₹{estimate}</div>

        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Booking...' : 'Book Parcel'}
        </button>
      </form>
    </div>
  );
}

export default BookParcelPage;
