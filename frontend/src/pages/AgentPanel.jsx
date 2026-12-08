import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

function AgentPanel() {
  const { token, role } = useAuth();
  const [hubs, setHubs] = useState([]);
  const [parcelId, setParcelId] = useState('');
  const [nextStatus, setNextStatus] = useState('in-transit');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (role !== 'agent') return;
    api
      .get('/api/v1/hubs')
      .then((res) => setHubs(res.data.hubs || []))
      .catch(() => {});
  }, [role]);

  if (role !== 'agent') {
    return <Navigate to="/my-parcels" replace />;
  }

  async function handleStatusUpdate(e) {
    e.preventDefault();
    setFeedback('');
    setError('');
    try {
      const res = await api.patch(
        `/api/v1/parcels/${parcelId.trim()}/status`,
        { status: nextStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setFeedback(
        `Parcel ${res.data.parcel.trackingId} moved to ${res.data.parcel.status}`
      );
      setParcelId('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update parcel status');
    }
  }

  async function handleToggleHub(hubId) {
    setFeedback('');
    setError('');
    try {
      const res = await api.patch(
        `/api/v1/hubs/${hubId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const updated = res.data.hub;
      setHubs((prev) => prev.map((h) => (h._id === updated._id ? updated : h)));
      setFeedback(
        `${updated.name} is now ${updated.isOperational ? 'Operational' : 'Inactive'}`
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to toggle hub');
    }
  }

  return (
    <div className="form-grid">
      <div className="card">
        <h2>Agent Panel — Parcel Status Updates</h2>
        <p style={{ color: '#475569' }}>
          Advance booked parcels sequentially: booked → in-transit → out-for-delivery → delivered.
        </p>

        {feedback && (
          <div className="alert-success" style={{ marginBottom: '1rem' }}>
            {feedback}
          </div>
        )}
        {error && (
          <div className="alert-error" style={{ marginBottom: '1rem' }}>
            {error}
          </div>
        )}

        <form className="form-grid" onSubmit={handleStatusUpdate}>
          <div className="form-group">
            <label htmlFor="parcelId">Parcel ID or Tracking ID</label>
            <input
              id="parcelId"
              type="text"
              value={parcelId}
              onChange={(e) => setParcelId(e.target.value)}
              placeholder="e.g. SP173..."
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="nextStatus">Target Status</label>
            <select
              id="nextStatus"
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value)}
            >
              <option value="in-transit">in-transit</option>
              <option value="out-for-delivery">out-for-delivery</option>
              <option value="delivered">delivered</option>
            </select>
          </div>

          <button type="submit" className="btn btn-primary">
            Update Status
          </button>
        </form>
      </div>

      <div className="card">
        <h3>Hub Operational Controls</h3>
        {hubs.length === 0 ? (
          <p>No hubs loaded.</p>
        ) : (
          <div className="form-grid">
            {hubs.map((hub) => (
              <div
                key={hub._id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  borderBottom: '1px solid #e2e8f0',
                  paddingBottom: '0.5rem',
                }}
              >
                <div>
                  <strong>{hub.name}</strong> ({hub.city} - {hub.pincode}) —{' '}
                  <span>{hub.isOperational ? 'Operational' : 'Inactive'}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => handleToggleHub(hub._id)}
                >
                  Toggle
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default AgentPanel;
