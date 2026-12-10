import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { LogOut, KeyRound } from 'lucide-react';
import { APP_NAME, NAV_ITEMS } from '../../utils/constants';
import { useAuth } from '../../context/AuthContext';
import ChangePasswordModal from '../auth/ChangePasswordModal';

const TITLES = Object.fromEntries(NAV_ITEMS.map((i) => [i.to, i.label]));

const ROLE_LABELS = { admin: 'Administrateur', agent: 'Agent' };

export default function Header({ onMenuClick }) {
  const location = useLocation();
  const { user, logout } = useAuth();
  const [pwdOpen, setPwdOpen] = useState(false);
  const title = TITLES[location.pathname] || APP_NAME;
  const today = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  return (
    <header className="header">
      <div className="header__left">
        <button className="icon-btn header__menu" onClick={onMenuClick} aria-label="Ouvrir le menu">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>
        <div>
          <h1 className="header__title">{title}</h1>
          <p className="header__date">{today}</p>
        </div>
      </div>
      <div className="header__right">
        {user && (
          <span className={`role-badge role-badge--${user.role}`}>
            {ROLE_LABELS[user.role] || user.role}
          </span>
        )}
        <span className="header__user">
          <span className="avatar">{user?.username?.slice(0, 2).toUpperCase() || '—'}</span>
          <span className="header__user-name">{user?.username || 'Utilisateur'}</span>
        </span>
        <button className="icon-btn" onClick={() => setPwdOpen(true)} title="Changer le mot de passe" aria-label="Changer le mot de passe">
          <KeyRound size={18} />
        </button>
        <button className="icon-btn" onClick={() => logout('Manuelle')} title="Se déconnecter" aria-label="Se déconnecter">
          <LogOut size={18} />
        </button>
      </div>
      <ChangePasswordModal open={pwdOpen} onClose={() => setPwdOpen(false)} />
    </header>
  );
}
