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
    <div
      className="parcel-card"
      style={{ borderTop: `4px solid ${badgeColor}` }}
    >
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

      <div className="parcel-details-box">
        <div className="parcel-detail-item">
          <span className="parcel-detail-label">Destination</span>
          <span className="parcel-detail-value">{destinationCity}</span>
        </div>
        <div className="parcel-detail-item">
          <span className="parcel-detail-label">Weight</span>
          <span className="parcel-detail-value">{weightKg} kg</span>
        </div>
        <div className="parcel-detail-item">
          <span className="parcel-detail-label">Service</span>
          <span
            className="parcel-detail-value"
            style={{ textTransform: 'capitalize' }}
          >
            {serviceType}
          </span>
        </div>
        <div className="parcel-detail-item">
          <span className="parcel-detail-label">Charge</span>
          <span className="parcel-detail-value">₹{charge}</span>
        </div>
      </div>

      {status === 'booked' && onCancel && (
        <div className="parcel-card-footer">
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => onCancel(trackingId)}
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}

export default ParcelCard;
