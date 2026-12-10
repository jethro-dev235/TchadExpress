import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import { formatDate } from '../../utils/validators';

// Modale d'annulation de réservation : motif obligatoire
export default function CancelReservationModal({ reservation, departure, route, onClose }) {
  const { cancelReservation } = useApp();
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  if (!reservation) return null;

  const handleConfirm = () => {
    if (!reason.trim()) {
      setError('Veuillez saisir un motif d\'annulation.');
      return;
    }
    const ok = cancelReservation(reservation.id, reason);
    if (ok) {
      setReason('');
      setError('');
      onClose();
    }
  };

  return (
    <Modal open={!!reservation} onClose={onClose} title="Annuler la réservation">
      <div className="cancel-reservation">
        <div className="cancel-reservation__info">
          <div><span>Passager</span><strong>{reservation.passengerName}</strong></div>
          <div><span>Place</span><strong>n°{reservation.seatNumber}</strong></div>
          <div><span>Trajet</span><strong>{route ? `${route.departureCity} → ${route.arrivalCity}` : '—'}</strong></div>
          <div><span>Départ</span><strong>{departure ? `${formatDate(departure.departureDate)} à ${departure.departureTime}` : '—'}</strong></div>
          <div><span>Montant</span><strong>{reservation.amount.toLocaleString('fr-FR')} FCFA</strong></div>
        </div>

        <div className="form-field">
          <label className="form-field__label" htmlFor="cancelReason">
            Motif d'annulation <span className="required">*</span>
          </label>
          <textarea
            id="cancelReason"
            className={`input ${error ? 'input--error' : ''}`}
            rows={3}
            value={reason}
            onChange={(e) => { setReason(e.target.value); setError(''); }}
            placeholder="Ex : demande du passager, empêchement, erreur de réservation..."
          />
          {error && <small className="form-field__error">{error}</small>}
          <small className="form-field__hint">
            L'annulation libère la place, invalide le billet et est consignée au journal d'audit.
            Possible uniquement plus de 60 minutes avant le départ.
          </small>
        </div>

        <div className="form__actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>Retour</button>
          <button type="button" className="btn btn--danger" onClick={handleConfirm}>
            Confirmer l'annulation
          </button>
        </div>
      </div>
    </Modal>
  );
}
