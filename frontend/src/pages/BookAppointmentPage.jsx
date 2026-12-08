import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

const TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getDoctorInitials(name) {
  return String(name || 'DR')
    .replace(/^Dr\.\s*/i, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorLoadError, setDoctorLoadError] = useState('');
  const [specFilter, setSpecFilter] = useState('All');

  // Controlled form state
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTodayDateString);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [bookedAppointment, setBookedAppointment] = useState(null);

  useEffect(() => {
    let ignore = false;

    async function fetchDoctors() {
      setLoadingDoctors(true);
      setDoctorLoadError('');
      try {
        const data = await api.getDoctors();
        if (!ignore) {
          const list = data.doctors || [];
          setDoctors(list);
          const firstAvailable = list.find((d) => d.isAvailable) || list[0];
          if (firstAvailable) {
            setDoctorId(firstAvailable._id);
          }
        }
      } catch (err) {
        if (!ignore) {
          setDoctorLoadError(err.message || 'Unable to load doctors.');
        }
      } finally {
        if (!ignore) {
          setLoadingDoctors(false);
        }
      }
    }

    fetchDoctors();
    return () => {
      ignore = true;
    };
  }, []);

  const specializations = [
    'All',
    ...Array.from(new Set(doctors.map((d) => d.specialization))),
  ];

  const visibleDoctors =
    specFilter === 'All'
      ? doctors
      : doctors.filter((d) => d.specialization === specFilter);

  // Derive payable fee directly during render from selected doctor and visitType
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setBookedAppointment(null);
    setSubmitting(true);

    try {
      const data = await api.bookAppointment(
        { doctorId, date, timeSlot, visitType },
        token
      );
      setBookedAppointment(data.appointment);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setSubmitError(err.message || 'Failed to book appointment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1>Book an Appointment</h1>
          <p className="subtitle">
            Choose a specialist, select your date and time slot, and pick in-person or video consultation.
          </p>
        </div>
        <Link to="/my-appointments" className="btn btn-outline">
          View My Appointments
        </Link>
      </div>

      <div className="panel">
        {loadingDoctors && <div className="loading-box">Loading doctors...</div>}
        {doctorLoadError && <div className="alert alert-error">{doctorLoadError}</div>}

        {!loadingDoctors && !doctorLoadError && (
          <form onSubmit={handleSubmit} className="form-stack">
            <div>
              <div className="field" style={{ marginBottom: '10px' }}>
                <span>1. Select Specialist</span>
              </div>

              <div className="spec-filter">
                {specializations.map((spec) => (
                  <button
                    key={spec}
                    type="button"
                    className={`spec-btn ${specFilter === spec ? 'active' : ''}`}
                    onClick={() => setSpecFilter(spec)}
                  >
                    {spec}
                  </button>
                ))}
              </div>

              <div className="doctors-select-grid">
                {visibleDoctors.map((doc) => (
                  <button
                    key={doc._id}
                    type="button"
                    disabled={!doc.isAvailable}
                    onClick={() => setDoctorId(doc._id)}
                    className={`doctor-select-card ${
                      doctorId === doc._id ? 'selected' : ''
                    } ${!doc.isAvailable ? 'unavailable' : ''}`}
                  >
                    <div className="dsc-avatar">{getDoctorInitials(doc.name)}</div>
                    <div>
                      <div className="dsc-name">{doc.name}</div>
                      <div className="dsc-spec">{doc.specialization}</div>
                      <div className="dsc-meta">
                        ₹{doc.consultationFee} •{' '}
                        {doc.isAvailable ? 'Available' : 'Unavailable'}
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              <label className="field">
                <span>Selected Doctor</span>
                <select
                  value={doctorId}
                  onChange={(e) => setDoctorId(e.target.value)}
                  required
                >
                  {doctors.map((doc) => (
                    <option key={doc._id} value={doc._id} disabled={!doc.isAvailable}>
                      {doc.name} — {doc.specialization} (₹{doc.consultationFee})
                      {!doc.isAvailable ? ' [Unavailable]' : ''}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="form-row">
              <label className="field">
                <span>2. Appointment Date</span>
                <input
                  type="date"
                  value={date}
                  min={getTodayDateString()}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </label>

              <label className="field">
                <span>3. Time Slot</span>
                <select
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  required
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="slots-grid">
              {TIME_SLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  className={`slot-pill ${timeSlot === slot ? 'selected' : ''}`}
                  onClick={() => setTimeSlot(slot)}
                >
                  {slot}
                </button>
              ))}
            </div>

            <div className="field">
              <span>4. Visit Type</span>
              <div className="visit-type-grid">
                <label
                  className={`visit-option ${
                    visitType === 'in-person' ? 'selected' : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="visitType"
                    value="in-person"
                    checked={visitType === 'in-person'}
                    onChange={(e) => setVisitType(e.target.value)}
                  />
                  <span>In-Person Clinic Visit (Full Fee)</span>
                </label>
                <label
                  className={`visit-option ${visitType === 'video' ? 'selected' : ''}`}
                >
                  <input
                    type="radio"
                    name="visitType"
                    value="video"
                    checked={visitType === 'video'}
                    onChange={(e) => setVisitType(e.target.value)}
                  />
                  <span>Video Consultation (20% Discount)</span>
                </label>
              </div>
            </div>

            <div className="fee-banner">
              <span>Payable fee:</span>
              <strong>₹{payableFee}</strong>
            </div>

            {submitError && <div className="alert alert-error">{submitError}</div>}

            {bookedAppointment && (
              <div className="alert alert-success">
                Appointment confirmed! Number:{' '}
                <strong>{bookedAppointment.appointmentNo}</strong> (₹
                {bookedAppointment.fee}).{' '}
                <Link to="/my-appointments">View in My Appointments</Link>
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || !selectedDoctor?.isAvailable}
            >
              {submitting ? 'Confirming Booking...' : 'Confirm Appointment'}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

export default BookAppointmentPage;
