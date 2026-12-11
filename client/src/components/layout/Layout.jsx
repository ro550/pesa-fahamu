
import { Gift, LayoutDashboard, PiggyBank, Receipt, RotateCcw, Sparkles, Wallet } from 'lucide-react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { isDemo } from '../../services/api.js';
import { resetDemoData } from '../../services/demoApi.js';

const linkClass = ({ isActive }) =>
  `flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
    isActive ? 'bg-emerald-50 text-emerald-700' : 'text-slate-600 hover:bg-slate-100'
  }`;

function handleReset() {
  resetDemoData();
  window.location.reload();
}

export default function Layout() {
  const { user, logout } = useAuth();
  const location = useLocation();

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
          <span className="flex items-center gap-2 text-lg font-bold tracking-tight text-emerald-700">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <Wallet size={18} aria-hidden="true" />
            </span>
            pesa-fahamu
          </span>

          <nav className="order-last flex w-full flex-wrap gap-1 sm:order-none sm:w-auto" aria-label="Main">
            <NavLink to="/" end className={linkClass}>
              <LayoutDashboard size={16} aria-hidden="true" />
              Dashboard
            </NavLink>

            <NavLink to="/expenses" className={linkClass}>
              <Receipt size={16} aria-hidden="true" />
              Expenses
            </NavLink>

            <NavLink to="/budgets" className={linkClass}>
              <PiggyBank size={16} aria-hidden="true" />
              Budgets
            </NavLink>

            <NavLink to="/insights" className={linkClass}>
              <Sparkles size={16} aria-hidden="true" />
              Insights
            </NavLink>

            <NavLink to="/wrapped" className={linkClass}>
              <Gift size={16} aria-hidden="true" />
              Wrapped
            </NavLink>
          </nav>

          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-slate-600 sm:inline">{user.name}</span>
            <button type="button" onClick={logout} className="btn-secondary">
              Log out
            </button>
          </div>
        </div>
      </header>

      {isDemo() && (
        <div className="border-b border-amber-200 bg-amber-50 text-sm text-amber-900">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2">
            <p>
              <span className="font-semibold">Demo workspace:</span> sample Kenyan KES data, stored only in this browser.
            </p>
            <button type="button" onClick={handleReset} className="flex items-center gap-1.5 font-medium hover:underline">
              <RotateCcw size={14} aria-hidden="true" />
              Reset sample data
            </button>
          </div>
        </div>
      )}

      <main key={location.pathname} className="route-enter mx-auto max-w-5xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
