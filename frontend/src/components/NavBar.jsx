import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function getInitials(name) {
  if (!name) return 'U';
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

function NavBar() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const linkClass = (path) =>
    location.pathname === path ? 'nav-link active' : 'nav-link';

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link
          to={token ? (role === 'doctor' ? '/doctor' : '/my-appointments') : '/'}
          className="brand"
        >
          <span className="brand-icon">M+</span>
          <span>MediSlot</span>
        </Link>

        <nav className="nav-links">
          {!token && (
            <Link to="/" className={linkClass('/')}>
              Sign In
            </Link>
          )}
          {token && role !== 'doctor' && (
            <>
              <Link to="/book" className={linkClass('/book')}>
                Book Appointment
              </Link>
              <Link to="/my-appointments" className={linkClass('/my-appointments')}>
                My Appointments
              </Link>
            </>
          )}
          {token && role === 'doctor' && (
            <Link to="/doctor" className={linkClass('/doctor')}>
              Doctor Panel
            </Link>
          )}
        </nav>

        {token && (
          <div className="nav-user">
            <span className="user-pill">
              <span className="user-avatar">{getInitials(user?.name)}</span>
              <span>{user?.name}</span>
              <span className="role-badge">{role}</span>
            </span>
            <button type="button" className="btn btn-outline" onClick={handleLogout}>
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

export default NavBar;
