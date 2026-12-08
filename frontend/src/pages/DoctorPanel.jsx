import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

const AVATAR_COLORS = ['#3b82f6', '#10b981', '#8b5cf6', '#f59e0b', '#0d9488'];

const NEXT_STATUS_LABEL = {
  booked: 'Check In',
  'checked-in': 'Start Consultation',
  'in-consultation': 'Complete Visit',
};

const STATUS_STYLE = {
  booked: { bg: '#dbeafe', color: '#1d4ed8' },
  'checked-in': { bg: '#ccfbf1', color: '#0f766e' },
  'in-consultation': { bg: '#ffedd5', color: '#c2410c' },
  completed: { bg: '#dcfce7', color: '#15803d' },
  cancelled: { bg: '#f3f4f6', color: '#4b5563' },
};

function formatDateDDMMYYYY(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

function DoctorPanel() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [doctorFilter, setDoctorFilter] = useState('all');
  const [refreshTick, setRefreshTick] = useState(0);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (role !== 'doctor') return;
    let ignore = false;

    async function loadDoctorData() {
      setLoading(true);
      setError('');
      try {
        const [apptRes, docRes] = await Promise.all([
          api.getAllAppointments(token),
          api.getDoctors(),
        ]);
        if (!ignore) {
          setAppointments(apptRes.appointments || []);
          setDoctors(docRes.doctors || []);
        }
      } catch (err) {
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        if (!ignore) {
          setError(err.message || 'Unable to load doctor panel data.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadDoctorData();
    return () => {
      ignore = true;
    };
  }, [token, role, refreshTick, logout, navigate]);

  if (role !== 'doctor') {
    return <Navigate to="/my-appointments" replace />;
  }

  const handleAdvanceStatus = async (appointmentId) => {
    setError('');
    setUpdatingId(appointmentId);
    try {
      const data = await api.advanceAppointmentStatus(appointmentId, token);
      const updated = data.appointment;
      setAppointments((prev) =>
        prev.map((a) => (a._id === updated._id ? updated : a))
      );
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Failed to advance appointment status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleToggleAvailability = async (doctorId) => {
    setError('');
    try {
      const data = await api.toggleDoctorAvailability(doctorId, token);
      const updated = data.doctor;
      setDoctors((prev) =>
        prev.map((d) => (d._id === updated._id ? updated : d))
      );
    } catch (err) {
      setError(err.message || 'Failed to update doctor availability.');
    }
  };

  const filteredAppointments = appointments.filter((appt) => {
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active'
        ? appt.status === 'checked-in' || appt.status === 'in-consultation'
        : appt.status === statusFilter);
    const matchesDoctor =
      doctorFilter === 'all' || appt.doctorId?._id === doctorFilter;
    return matchesStatus && matchesDoctor;
  });

  const stats = [
    {
      label: 'Total Bookings',
      value: appointments.length,
      color: '#2563eb',
      bg: '#eff6ff',
      key: 'all',
      icon: 'All',
    },
    {
      label: 'Booked Queue',
      value: appointments.filter((a) => a.status === 'booked').length,
      color: '#1d4ed8',
      bg: '#dbeafe',
      key: 'booked',
      icon: 'New',
    },
    {
      label: 'In Consultation',
      value: appointments.filter(
        (a) => a.status === 'checked-in' || a.status === 'in-consultation'
      ).length,
      color: '#0d9488',
      bg: '#f0fdfa',
      key: 'active',
      icon: 'Live',
    },
    {
      label: 'Completed',
      value: appointments.filter((a) => a.status === 'completed').length,
      color: '#15803d',
      bg: '#dcfce7',
      key: 'completed',
      icon: 'Done',
    },
  ];

  return (
    <section className="page-container animate-fade-in">
      <div className="doctor-welcome">
        <div className="auth-grid-overlay" />
        <div className="doctor-welcome-content">
          <div>
            <h1>Doctor Panel — {user?.name || 'Clinic Console'}</h1>
            <p>
              Advance patient visits step-by-step and manage specialist availability (invalidates doctor cache).
            </p>
          </div>
          <div className="doctor-welcome-badge">
            <span>●</span>
            <span>
              {doctors.filter((d) => d.isAvailable).length} / {doctors.length} Doctors Available
            </span>
          </div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="pd-stats-grid">
        {stats.map((s) => (
          <div
            key={s.key}
            className="stat-card"
            onClick={() => setStatusFilter(s.key)}
          >
            <div
              className="stat-card-icon"
              style={{ background: s.bg, color: s.color }}
            >
              {s.icon}
            </div>
            <div>
              <div className="stat-card-value">{loading ? '—' : s.value}</div>
              <div className="stat-card-label">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="doctor-toolbar">
        {[
          'all',
          'booked',
          'checked-in',
          'in-consultation',
          'completed',
          'cancelled',
        ].map((f) => (
          <button
            key={f}
            type="button"
            className={`spec-btn ${statusFilter === f ? 'active' : ''}`}
            onClick={() => setStatusFilter(f)}
          >
            {f === 'all' ? 'All' : f}
          </button>
        ))}

        <select
          value={doctorFilter}
          onChange={(e) => setDoctorFilter(e.target.value)}
          style={{
            marginLeft: 'auto',
            padding: '7px 12px',
            borderRadius: '10px',
            border: '1.5px solid #e2e8f0',
            fontFamily: 'inherit',
            fontSize: '0.82rem',
            fontWeight: 600,
          }}
        >
          <option value="all">All Doctors</option>
          {doctors.map((d) => (
            <option key={d._id} value={d._id}>
              {d.name}
            </option>
          ))}
        </select>

        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => setRefreshTick((n) => n + 1)}
        >
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="panel loading-box">
          <div className="spinner" style={{ margin: '0 auto 12px' }} />
          Loading appointments...
        </div>
      ) : filteredAppointments.length === 0 ? (
        <div className="panel empty-state">
          No appointments match the selected filter.
        </div>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Booking #</th>
                <th>Patient</th>
                <th>Doctor</th>
                <th>Date & Slot</th>
                <th>Visit / Fee</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredAppointments.map((appt, idx) => {
                const actionLabel = NEXT_STATUS_LABEL[appt.status];
                const badgeStyle = STATUS_STYLE[appt.status] || STATUS_STYLE.booked;
                const avatarColor = AVATAR_COLORS[idx % AVATAR_COLORS.length];

                return (
                  <tr key={appt._id}>
                    <td>
                      <span className="appointment-no">{appt.appointmentNo}</span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 8,
                            background: avatarColor,
                            color: '#fff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 700,
                            fontSize: '0.8rem',
                          }}
                        >
                          {(appt.patientId?.name || 'P')[0].toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700 }}>
                            {appt.patientId?.name || 'Patient'}
                          </div>
                          <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                            {appt.patientId?.phone || ''}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>
                        {appt.doctorId?.name || 'Doctor'}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: '#64748b' }}>
                        {appt.doctorId?.specialization || ''}
                      </div>
                    </td>
                    <td>
                      <div>{formatDateDDMMYYYY(appt.date)}</div>
                      <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                        {appt.timeSlot}
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-primary">{appt.visitType}</span>{' '}
                      <strong style={{ marginLeft: 4 }}>₹{appt.fee}</strong>
                    </td>
                    <td>
                      <span
                        className="badge"
                        style={{
                          background: badgeStyle.bg,
                          color: badgeStyle.color,
                        }}
                      >
                        {appt.status}
                      </span>
                    </td>
                    <td>
                      {actionLabel ? (
                        <button
                          type="button"
                          className="btn btn-teal btn-sm"
                          disabled={updatingId === appt._id}
                          onClick={() => handleAdvanceStatus(appt._id)}
                        >
                          {updatingId === appt._id ? 'Updating...' : actionLabel}
                        </button>
                      ) : (
                        <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>
                          —
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="panel">
        <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: 14 }}>
          Clinic Doctor Availability
        </h2>
        <div className="doctors-select-grid">
          {doctors.map((doc, idx) => {
            const color = AVATAR_COLORS[idx % AVATAR_COLORS.length];
            return (
              <div key={doc._id} className="doctor-select-card" style={{ cursor: 'default' }}>
                <div
                  className="dsc-avatar"
                  style={{
                    background: `linear-gradient(135deg, ${color}, ${color}99)`,
                  }}
                >
                  {(doc.name || 'D').replace(/^Dr\.\s*/i, '')[0]}
                </div>
                <div style={{ flex: 1 }}>
                  <div className="dsc-name">{doc.name}</div>
                  <div className="dsc-spec">
                    {doc.specialization} • ₹{doc.consultationFee}
                  </div>
                  <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      className={`badge ${
                        doc.isAvailable ? 'badge-success' : 'badge-error'
                      }`}
                    >
                      {doc.isAvailable ? 'Available' : 'Unavailable'}
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => handleToggleAvailability(doc._id)}
                    >
                      Toggle
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default DoctorPanel;
