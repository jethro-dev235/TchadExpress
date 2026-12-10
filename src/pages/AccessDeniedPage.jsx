import { Link } from 'react-router-dom';
import { ShieldX, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

// Page affichée quand un utilisateur tente d'accéder à une page non autorisée pour son rôle
export default function AccessDeniedPage() {
  const { isAdmin } = useAuth();
  const home = isAdmin ? '/dashboard' : '/reservations';

  return (
    <div className="page access-denied">
      <div className="card access-denied__card">
        <ShieldX size={48} className="access-denied__icon" />
        <h2>Accès refusé</h2>
        <p>
          Votre rôle ne vous permet pas de consulter cette page.
          {isAdmin
            ? ''
            : ' En tant qu\'agent, vous avez accès aux réservations et aux billets uniquement.'}
        </p>
        <Link to={home} className="btn btn--primary">
          <ArrowLeft size={16} /> Retour à l'accueil
        </Link>
      </div>
    </div>
  );
}
