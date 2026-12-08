const STATUS_COLOURS = {
  booked: { bg: '#dbeafe', color: '#1d4ed8', border: '#93c5fd' },
  'checked-in': { bg: '#ccfbf1', color: '#0f766e', border: '#5eead4' },
  'in-consultation': { bg: '#ffedd5', color: '#c2410c', border: '#fdba74' },
  completed: { bg: '#dcfce7', color: '#15803d', border: '#86efac' },
  cancelled: { bg: '#f3f4f6', color: '#4b5563', border: '#d1d5db' },
};

/**
 * Formats an ISO/Date value as DD/MM/YYYY using UTC date parts.
 */
function formatDateDDMMYYYY(dateValue) {
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return String(dateValue);
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Presentational appointment card. Receives props and an onCancel callback;
 * never performs API calls directly.
 */
function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const pillStyle = STATUS_COLOURS[status] || STATUS_COLOURS.booked;

  return (
    <article className="appointment-card">
      <div className="appointment-card-header">
        <div>
          <span className="appointment-no">{appointmentNo}</span>
          {visitType === 'video' && <span className="video-tag">VIDEO</span>}
        </div>
        <span
          className="status-pill"
          style={{
            backgroundColor: pillStyle.bg,
            color: pillStyle.color,
            borderColor: pillStyle.border,
          }}
        >
          {status}
        </span>
      </div>

      <h3 className="doctor-title">{doctorName}</h3>

      <div className="appointment-meta">
        <div>
          <span className="meta-label">Date</span>
          <span>{formatDateDDMMYYYY(date)}</span>
        </div>
        <div>
          <span className="meta-label">Time Slot</span>
          <span>{timeSlot}</span>
        </div>
        <div>
          <span className="meta-label">Visit Type</span>
          <span>{visitType}</span>
        </div>
        <div>
          <span className="meta-label">Fee</span>
          <span>₹{fee}</span>
        </div>
      </div>

      {status === 'booked' && (
        <div className="appointment-card-actions">
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => onCancel(appointmentNo)}
          >
            Cancel
          </button>
        </div>
      )}
    </article>
  );
}

export default AppointmentCard;
