import { Link } from 'react-router-dom';
import { APP_NAME } from '../utils/constants';
import HorairesBoard from '../components/schedules/HorairesBoard';

// Page publique « Horaires » — accessible sans connexion
export default function PublicSchedulesPage() {
  return (
    <div className="public-page">
      <header className="public-page__header">
        <div className="public-page__brand">
          <div className="sidebar__logo">CE</div>
          <div>
            <strong>{APP_NAME}</strong>
            <small>Transport interurbain</small>
          </div>
        </div>
        <Link to="/" className="btn btn--ghost public-page__login">
          Espace agent / Administrateur
        </Link>
      </header>
      <main className="public-page__content">
        <HorairesBoard />
      </main>
    </div>
  );
}
