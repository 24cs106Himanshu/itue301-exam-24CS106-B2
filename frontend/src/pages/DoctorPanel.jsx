import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

const NEXT_STATUS_LABEL = {
  booked: 'Check In',
  'checked-in': 'Start Consultation',
  'in-consultation': 'Complete Visit',
};

function DoctorPanel() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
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
  }, [token, role, logout, navigate]);

  if (role !== 'doctor') {
    return <Navigate to="/my-appointments" replace />;
  }

  const handleAdvanceStatus = async (appointmentId) => {
    setError('');
    try {
      const data = await api.advanceAppointmentStatus(appointmentId, token);
      const updated = data.appointment;
      setAppointments((prev) =>
        prev.map((a) => (a._id === updated._id ? updated : a))
      );
    } catch (err) {
      setError(err.message || 'Failed to advance appointment status.');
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

  const activeCount = appointments.filter(
    (a) => a.status !== 'completed' && a.status !== 'cancelled'
  ).length;
  const availableDoctorsCount = doctors.filter((d) => d.isAvailable).length;

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1>Doctor Panel</h1>
          <p className="subtitle">
            Move scheduled patients forward through consultation and toggle doctor availability.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {loading && <div className="loading-box">Loading doctor schedule...</div>}

      {!loading && (
        <>
          <div className="stats-strip">
            <div className="stat-card">
              <div className="stat-card-label">Total Bookings</div>
              <div className="stat-card-value">{appointments.length}</div>
            </div>
            <div className="stat-card">
              <div className="stat-card-label">Active Queue</div>
              <div className="stat-card-value">{activeCount}</div>
            </div>
            <div className="stat-card">
              <div className="stat-card-label">Available Doctors</div>
              <div className="stat-card-value">
                {availableDoctorsCount} / {doctors.length}
              </div>
            </div>
          </div>

          <div className="doctor-layout">
            <div className="panel">
              <h2>Patient Appointments Queue</h2>
              {appointments.length === 0 ? (
                <p className="subtitle">No appointments scheduled yet.</p>
              ) : (
                <div className="queue-list">
                  {appointments.map((appt) => {
                    const actionLabel = NEXT_STATUS_LABEL[appt.status];
                    return (
                      <div key={appt._id} className="queue-item">
                        <div>
                          <strong>{appt.appointmentNo}</strong> —{' '}
                          {appt.patientId?.name || 'Patient'} with{' '}
                          {appt.doctorId?.name || 'Doctor'}
                          <div className="subtitle">
                            {new Date(appt.date).toLocaleDateString('en-GB', {
                              timeZone: 'UTC',
                            })}{' '}
                            at {appt.timeSlot} ({appt.visitType}) • Status:{' '}
                            <strong>{appt.status}</strong>
                          </div>
                        </div>
                        {actionLabel && (
                          <button
                            type="button"
                            className="btn btn-teal"
                            onClick={() => handleAdvanceStatus(appt._id)}
                          >
                            {actionLabel}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="panel">
              <h2>Doctor Availability Controls</h2>
              <div className="queue-list">
                {doctors.map((doc) => (
                  <div key={doc._id} className="queue-item">
                    <div>
                      <strong>{doc.name}</strong> ({doc.specialization})
                      <div className="subtitle">
                        Fee: ₹{doc.consultationFee} •{' '}
                        {doc.isAvailable ? 'Available' : 'Unavailable'}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => handleToggleAvailability(doc._id)}
                    >
                      {doc.isAvailable ? 'Mark Unavailable' : 'Mark Available'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

export default DoctorPanel;
