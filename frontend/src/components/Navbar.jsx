import { useMemo, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Menu, Sprout, UserCog, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const alertsCount = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('crop-alerts') || '[]').length;
    } catch {
      return 0;
    }
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  const navLinkClass = ({ isActive }) =>
    `transition ${isActive ? 'text-white' : 'text-green-100 hover:text-white'}`;

  return (
    <nav className="sticky top-0 z-40 border-b border-white/10 bg-gradient-to-r from-emerald-950 via-green-900 to-lime-900 text-white shadow-lg backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-3">
          <div className="rounded-2xl bg-white/10 p-2 ring-1 ring-white/20">
            <Sprout className="h-6 w-6 text-lime-200" />
          </div>
          <div>
            <div className="text-lg font-bold tracking-wide">Crop Price Tracker</div>
            <div className="text-xs text-green-100">Smart mandi insights for Telangana</div>
          </div>
        </Link>

        <div className="hidden items-center gap-6 md:flex">
          <a href="#today" className="text-green-100 transition hover:text-white">
            Today&apos;s Prices
          </a>
          <a href="#prediction" className="text-green-100 transition hover:text-white">
            AI Forecast
          </a>
          <a href="#insights" className="text-green-100 transition hover:text-white">
            Insights
          </a>
          <div className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm text-green-50 ring-1 ring-white/15">
            <Bell className="h-4 w-4" />
            <span>{alertsCount} alerts</span>
          </div>
          {user ? (
            <>
              <NavLink to="/admin/dashboard" className={navLinkClass}>
                Dashboard
              </NavLink>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/20"
              >
                <LogOut className="h-4 w-4" /> Logout
              </button>
            </>
          ) : (
            <Link
              to="/admin/login"
              className="inline-flex items-center gap-2 rounded-full bg-lime-300 px-4 py-2 text-sm font-semibold text-green-950 transition hover:bg-lime-200"
            >
              <UserCog className="h-4 w-4" /> Login as Admin
            </Link>
          )}
        </div>

        <button className="md:hidden" onClick={() => setMobileOpen((current) => !current)}>
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="space-y-3 border-t border-white/10 px-4 py-4 md:hidden">
          <a href="#today" className="block text-green-100">Today&apos;s Prices</a>
          <a href="#prediction" className="block text-green-100">AI Forecast</a>
          <a href="#insights" className="block text-green-100">Insights</a>
          <div className="text-sm text-green-100">Alerts saved: {alertsCount}</div>
          {user ? (
            <>
              <NavLink to="/admin/dashboard" className="block text-green-100">Dashboard</NavLink>
              <button onClick={handleLogout} className="block text-left text-green-100">Logout</button>
            </>
          ) : (
            <Link to="/admin/login" className="block text-green-100">Login as Admin</Link>
          )}
        </div>
      )}
    </nav>
  );
}
