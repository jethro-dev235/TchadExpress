import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Route, Bus, CalendarClock, Armchair, Ticket, BarChart3,
  ScrollText, Clock, CalendarRange,
} from 'lucide-react';
import { APP_NAME, NAV_ITEMS } from '../../utils/constants';
import { useAuth } from '../../context/AuthContext';

const ICONS = {
  LayoutDashboard, Route, Bus, CalendarClock, Armchair, Ticket, BarChart3, ScrollText, Clock, CalendarRange,
};

export default function Sidebar({ open, onClose }) {
  const { isAdmin } = useAuth();
  const items = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  return (
    <>
      <aside className={`sidebar ${open ? 'sidebar--open' : ''}`}>
        <div className="sidebar__brand">
          <div className="sidebar__logo">CE</div>
          <div className="sidebar__brand-text">
            <strong>{APP_NAME}</strong>
            <small>Transport interurbain</small>
          </div>
        </div>
        <nav className="sidebar__nav">
          {items.map((item) => {
            const Icon = ICONS[item.icon];
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `nav-link ${isActive ? 'nav-link--active' : ''}`}
                onClick={onClose}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
        <div className="sidebar__footer">
          <small>Version 1.0 — Démonstration académique</small>
        </div>
      </aside>
      {open && <div className="sidebar-overlay" onClick={onClose} />}
    </>
  );
}
