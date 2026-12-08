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

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const AVATAR_COLORS = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#0d9488'];

function toYyyyMmDd(dateObj) {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDisplayDate(yyyyMmDd) {
  if (!yyyyMmDd) return '—';
  const [y, m, d] = yyyyMmDd.split('-');
  return `${d}/${m}/${y}`;
}

function MiniCalendar({ selectedDateString, onSelectDateString, todayZero }) {
  const [viewDate, setViewDate] = useState(() => new Date());

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div className="mini-calendar">
      <div className="cal-header">
        <button
          type="button"
          className="cal-nav-btn"
          onClick={() => setViewDate(new Date(year, month - 1, 1))}
          aria-label="Previous month"
        >
          ‹
        </button>
        <span className="cal-month-label">
          {MONTHS[month]} {year}
        </span>
        <button
          type="button"
          className="cal-nav-btn"
          onClick={() => setViewDate(new Date(year, month + 1, 1))}
          aria-label="Next month"
        >
          ›
        </button>
      </div>

      <div className="cal-days-header">
        {DAYS.map((d) => (
          <div key={d} className="cal-day-name">
            {d}
          </div>
        ))}
      </div>

      <div className="cal-grid">
        {cells.map((day, idx) => {
          if (!day) return <div key={`empty-${idx}`} />;
          const cellDate = new Date(year, month, day);
          const cellStr = toYyyyMmDd(cellDate);
          const isToday = cellDate.getTime() === todayZero.getTime();
          const isSelected = selectedDateString === cellStr;
          const isPast = cellDate < todayZero;

          return (
            <button
              key={cellStr}
              type="button"
              disabled={isPast}
              className={`cal-day ${isToday ? 'today' : ''} ${
                isSelected ? 'selected' : ''
              } ${isPast ? 'past' : ''}`}
              onClick={() => !isPast && onSelectDateString(cellStr)}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function getInitials(name) {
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

  const [step, setStep] = useState(1);
  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorLoadError, setDoctorLoadError] = useState('');
  const [filterSpec, setFilterSpec] = useState('All');

  const [todayZero] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  });
  const [todayString] = useState(() => toYyyyMmDd(new Date()));

  // Controlled form state for Task 1
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(() => todayString);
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
  const filteredDoctors =
    filterSpec === 'All'
      ? doctors
      : doctors.filter((d) => d.specialization === filterSpec);

  // Derived during render (never stored in separate state)
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  const handleBook = async (e) => {
    e.preventDefault();
    setSubmitError('');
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

  const handleReset = () => {
    setBookedAppointment(null);
    setSubmitError('');
    setStep(1);
  };

  return (
    <section className="page-container">
      <div className="appointment-page">
        <div className="appt-tabs">
          <span className="appt-tab active">+ Book Appointment</span>
          <Link to="/my-appointments" className="appt-tab">
            My Appointments
          </Link>
        </div>

        <div className="book-flow">
          <div className="book-steps">
            {['Choose Doctor', 'Select Date & Time', 'Confirm'].map((label, idx) => {
              const num = idx + 1;
              const isDone = bookedAppointment ? true : step > num;
              const isActive = !bookedAppointment && step === num;
              return (
                <div
                  key={label}
                  className={`book-step ${isDone ? 'done' : ''} ${
                    isActive ? 'active' : ''
                  }`}
                >
                  <div className="book-step-num">{isDone ? '✓' : num}</div>
                  <span>{label}</span>
                  {idx < 2 && <div className="book-step-line" />}
                </div>
              );
            })}
          </div>

          {loadingDoctors && (
            <div className="loading-box">
              <div className="spinner" style={{ margin: '0 auto 12px' }} />
              Loading clinic specialists...
            </div>
          )}

          {doctorLoadError && (
            <div className="alert alert-error">{doctorLoadError}</div>
          )}

          {/* Step 1: Choose Doctor */}
          {!loadingDoctors && !doctorLoadError && !bookedAppointment && step === 1 && (
            <div className="animate-fade-in">
              <div className="spec-filter">
                {specializations.map((spec) => (
                  <button
                    key={spec}
                    type="button"
                    className={`spec-btn ${filterSpec === spec ? 'active' : ''}`}
                    onClick={() => setFilterSpec(spec)}
                  >
                    {spec}
                  </button>
                ))}
              </div>

              <div className="doctors-select-grid">
                {filteredDoctors.map((doc, i) => {
                  const color = AVATAR_COLORS[i % AVATAR_COLORS.length];
                  const isSelected = doctorId === doc._id;
                  return (
                    <button
                      key={doc._id}
                      type="button"
                      disabled={!doc.isAvailable}
                      onClick={() => setDoctorId(doc._id)}
                      className={`doctor-select-card ${
                        isSelected ? 'selected' : ''
                      } ${!doc.isAvailable ? 'unavailable' : ''}`}
                    >
                      <div
                        className="dsc-avatar"
                        style={{
                          background: `linear-gradient(135deg, ${color}, ${color}99)`,
                        }}
                      >
                        {getInitials(doc.name)}
                      </div>
                      <div>
                        <div className="dsc-name">{doc.name}</div>
                        <div className="dsc-spec">{doc.specialization}</div>
                        <div className="dsc-meta">
                          <span>₹{doc.consultationFee}</span>
                          <span>• {doc.isAvailable ? 'Available' : 'Unavailable'}</span>
                        </div>
                      </div>
                      {!doc.isAvailable && (
                        <span
                          className="badge badge-error"
                          style={{ position: 'absolute', top: 10, right: 10 }}
                        >
                          Unavailable
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 16,
                  flexWrap: 'wrap',
                  marginTop: 22,
                }}
              >
                <div className="fee-banner" style={{ flex: 1, minWidth: 220 }}>
                  <span>Payable fee ({visitType}):</span>
                  <strong>₹{payableFee}</strong>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!selectedDoctor?.isAvailable}
                  onClick={() => setStep(2)}
                >
                  Continue →
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Select Date, Time Slot & Visit Type */}
          {!loadingDoctors && !doctorLoadError && !bookedAppointment && step === 2 && (
            <div className="step2-grid animate-fade-in">
              <div>
                <h4 className="step-subtitle">Select Date</h4>
                <MiniCalendar
                  selectedDateString={date}
                  onSelectDateString={setDate}
                  todayZero={todayZero}
                />
                <label className="field" style={{ marginTop: 12 }}>
                  <span>Or enter date</span>
                  <input
                    type="date"
                    value={date}
                    min={todayString}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </label>
              </div>

              <div>
                <h4 className="step-subtitle">
                  Available Slots — {formatDisplayDate(date)}
                </h4>
                <div className="time-slots-grid">
                  {TIME_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      className={`time-slot ${timeSlot === slot ? 'selected' : ''}`}
                      onClick={() => setTimeSlot(slot)}
                    >
                      {slot}
                    </button>
                  ))}
                </div>

                <h4 className="step-subtitle">Visit Type</h4>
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
                    <span>In-Person (₹{selectedDoctor?.consultationFee || 0})</span>
                  </label>
                  <label
                    className={`visit-option ${
                      visitType === 'video' ? 'selected' : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name="visitType"
                      value="video"
                      checked={visitType === 'video'}
                      onChange={(e) => setVisitType(e.target.value)}
                    />
                    <span>
                      Video Visit · 20% Off (₹
                      {selectedDoctor
                        ? Math.round(selectedDoctor.consultationFee * 0.8)
                        : 0}
                      )
                    </span>
                  </label>
                </div>

                <div className="fee-banner">
                  <span>Payable fee:</span>
                  <strong>₹{payableFee}</strong>
                </div>
              </div>

              <div
                style={{
                  gridColumn: '1 / -1',
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginTop: 8,
                }}
              >
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setStep(1)}
                >
                  ← Back
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!date || !timeSlot}
                  onClick={() => setStep(3)}
                >
                  Continue →
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Review & Confirm */}
          {!loadingDoctors && !doctorLoadError && !bookedAppointment && step === 3 && (
            <form onSubmit={handleBook} className="confirm-card animate-fade-in">
              <h4 className="step-subtitle">Confirm Your Appointment</h4>

              <div className="confirm-details">
                <div className="confirm-row">
                  <span className="confirm-label">Doctor</span>
                  <span className="confirm-value">
                    {selectedDoctor?.name} ({selectedDoctor?.specialization})
                  </span>
                </div>
                <div className="confirm-row">
                  <span className="confirm-label">Date & Time</span>
                  <span className="confirm-value">
                    {formatDisplayDate(date)} at {timeSlot}
                  </span>
                </div>
                <div className="confirm-row">
                  <span className="confirm-label">Visit Type</span>
                  <span className="confirm-value" style={{ textTransform: 'capitalize' }}>
                    {visitType}
                  </span>
                </div>
                <div className="confirm-row">
                  <span className="confirm-label">Payable fee</span>
                  <span className="confirm-value" style={{ color: '#1d4ed8', fontSize: '1.1rem' }}>
                    ₹{payableFee}
                  </span>
                </div>
              </div>

              {submitError && <div className="alert alert-error">{submitError}</div>}

              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setSubmitError('');
                    setStep(2);
                  }}
                >
                  ← Change Slot
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? 'Booking...' : 'Confirm Appointment'}
                </button>
              </div>
            </form>
          )}

          {/* Success State */}
          {bookedAppointment && (
            <div className="success-card animate-fade-in">
              <div className="success-icon">✓</div>
              <h3>Appointment Confirmed!</h3>
              <p>
                Booking Reference: <strong>{bookedAppointment.appointmentNo}</strong> •{' '}
                {bookedAppointment.doctorId?.name || selectedDoctor?.name} on{' '}
                {formatDisplayDate(date)} at {bookedAppointment.timeSlot} (₹
                {bookedAppointment.fee})
              </p>
              <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
                <Link to="/my-appointments" className="btn btn-primary">
                  View My Appointments
                </Link>
                <button type="button" className="btn btn-outline" onClick={handleReset}>
                  Book Another Slot
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default BookAppointmentPage;
