import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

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
        <Link to={token ? (role === 'doctor' ? '/doctor' : '/my-appointments') : '/'} className="brand">
          MediSlot Clinic
        </Link>

        <nav className="nav-links">
          {!token && (
            <Link to="/" className={linkClass('/')}>
              Login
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
            <span className="user-chip">
              {user?.name} ({role})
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
