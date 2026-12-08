import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (token) {
      navigate(role === 'doctor' ? '/doctor' : '/my-appointments', { replace: true });
    }
  }, [token, role, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data =
        mode === 'login'
          ? await api.login({ email, password })
          : await api.register({ name, email, password, phone });

      login(data.user, data.token);
      navigate(data.user.role === 'doctor' ? '/doctor' : '/my-appointments', {
        replace: true,
      });
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-page">
      <div className="auth-left">
        <div className="auth-orb auth-orb-1" />
        <div className="auth-orb auth-orb-2" />
        <div className="auth-grid-overlay" />

        <div className="auth-left-content">
          <span className="auth-hero-pill">Multi-Speciality Clinic Booking</span>
          <h1 className="auth-left-title">
            Smart Appointment Scheduling, Zero Double Bookings.
          </h1>
          <p className="auth-left-subtitle">
            Book in-person or discounted video consultations, track live visit progress, and manage doctor schedules from one unified portal.
          </p>

          <div className="auth-features">
            <div className="auth-feature-item">
              <span className="auth-feature-dot" />
              <span>Real-time slot clash protection across clinic specialists</span>
            </div>
            <div className="auth-feature-item">
              <span className="auth-feature-dot" />
              <span>Instant 20% fee discount on video consultations</span>
            </div>
            <div className="auth-feature-item">
              <span className="auth-feature-dot" />
              <span>Live visit tracking: booked to completed</span>
            </div>
          </div>

          <div className="auth-left-stats">
            <div>
              <div className="auth-stat-value">8 Slots</div>
              <div className="auth-stat-label">09:00 – 12:30 Daily</div>
            </div>
            <div className="auth-stat-divider" />
            <div>
              <div className="auth-stat-value">20% Off</div>
              <div className="auth-stat-label">Video Visits</div>
            </div>
            <div className="auth-stat-divider" />
            <div>
              <div className="auth-stat-value">Instant</div>
              <div className="auth-stat-label">Booking ID</div>
            </div>
          </div>
        </div>
      </div>

      <div className="auth-right">
        <div className="auth-form-wrapper">
          <h2 className="auth-form-title">
            {mode === 'login' ? 'Welcome back' : 'Create patient account'}
          </h2>
          <p className="auth-form-subtitle">
            {mode === 'login'
              ? 'Sign in with your patient or doctor credentials.'
              : 'Register to book and track your clinic appointments.'}
          </p>

          <div className="tab-row">
            <button
              type="button"
              className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              Register Patient
            </button>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit} className="form-stack">
            {mode === 'register' && (
              <>
                <label className="field">
                  <span>Full Name</span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    required
                  />
                </label>

                <label className="field">
                  <span>Phone (10 digits)</span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    pattern="\d{10}"
                    required
                  />
                </label>
              </>
            )}

            <label className="field">
              <span>Email Address</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                required
              />
            </label>

            <label className="field">
              <span>Password</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                minLength={6}
                required
              />
            </label>

            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In to MediSlot'
                : 'Register & Continue'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}

export default LoginPage;
