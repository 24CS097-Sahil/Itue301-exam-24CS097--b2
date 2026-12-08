const STATUS_COLOR_MAP = {
  booked: '#2563eb',
  'in-transit': '#ea580c',
  'out-for-delivery': '#9333ea',
  delivered: '#16a34a',
  cancelled: '#6b7280',
};

/**
 * Presentational ParcelCard component.
 * Displays parcel metadata, status badge, conditional EXPRESS tag, and conditional Cancel button.
 */
function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  charge,
  status,
  onCancel,
}) {
  const badgeColor = STATUS_COLOR_MAP[status] || '#6b7280';

  return (
    <div className="parcel-card">
      <div className="parcel-header">
        <span className="parcel-tracking">{trackingId}</span>
        <div className="badge-row">
          {serviceType === 'express' && (
            <span className="express-tag">EXPRESS</span>
          )}
          <span
            className="status-pill"
            style={{ backgroundColor: badgeColor }}
          >
            {status}
          </span>
        </div>
      </div>

      <div>
        <strong>Destination:</strong> {destinationCity}
      </div>
      <div>
        <strong>Weight:</strong> {weightKg} kg
      </div>
      <div>
        <strong>Service:</strong> {serviceType}
      </div>
      <div>
        <strong>Charge:</strong> ₹{charge}
      </div>

      {status === 'booked' && onCancel && (
        <button
          type="button"
          className="btn btn-danger"
          onClick={() => onCancel(trackingId)}
        >
          Cancel
        </button>
      )}
    </div>
  );
}

export default ParcelCard;
