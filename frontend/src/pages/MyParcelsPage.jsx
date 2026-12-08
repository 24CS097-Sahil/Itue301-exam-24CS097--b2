import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import ParcelCard from '../components/ParcelCard';

const STATUS_OPTIONS = [
  'All',
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
  'cancelled',
];

function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [cancelError, setCancelError] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function fetchParcels() {
      setLoading(true);
      setError('');

      try {
        const res = await api.get('/api/v1/parcels/my', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (isMounted) {
          setParcels(res.data.parcels || []);
        }
      } catch (err) {
        if (err.response?.status === 401) {
          logout();
          navigate('/');
          return;
        }
        if (isMounted) {
          setError('Unable to load your parcels. Please try again.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchParcels();

    return () => {
      isMounted = false;
    };
  }, [token, logout, navigate]);

  async function handleCancel(trackingId) {
    setCancelError('');
    try {
      const res = await api.patch(
        `/api/v1/parcels/${trackingId}/cancel`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const updatedParcel = res.data.parcel;
      setParcels((prev) =>
        prev.map((p) => (p.trackingId === trackingId ? updatedParcel : p))
      );
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setCancelError(
        err.response?.data?.message || 'Could not cancel parcel.'
      );
    }
  }

  // Filter already-fetched parcels at render time without making a new API call
  const filteredParcels =
    statusFilter === 'All'
      ? parcels
      : parcels.filter((parcel) => parcel.status === statusFilter);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">My Parcels</h2>
          <p className="page-subtitle">
            Track your shipments, filter by status, or cancel booked parcels.
          </p>
        </div>

        <div className="form-group" style={{ minWidth: '210px' }}>
          <label htmlFor="statusFilter">Filter by Status</label>
          <select
            id="statusFilter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>
      </div>

      {cancelError && (
        <div className="alert-error" style={{ marginTop: '1rem' }}>
          {cancelError}
        </div>
      )}

      {loading && <p>Loading your parcels...</p>}

      {!loading && error && <div className="alert-error">{error}</div>}

      {!loading && !error && filteredParcels.length === 0 && (
        <div className="card" style={{ marginTop: '1rem' }}>
          No parcels found for the selected filter.
        </div>
      )}

      {!loading && !error && filteredParcels.length > 0 && (
        <div className="parcels-grid">
          {filteredParcels.map((parcel) => (
            <ParcelCard
              key={parcel._id || parcel.trackingId}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              charge={parcel.charge}
              status={parcel.status}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default MyParcelsPage;
