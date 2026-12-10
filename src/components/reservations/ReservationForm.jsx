import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import FormField from '../common/FormField';
import { isNotEmpty, isValidPhone } from '../../utils/validators';
import { formatFCFA, formatDate } from '../../utils/validators';

export default function ReservationForm({ departure, route, vehicle, seatNumber, onDone }) {
  const { addReservation, reservations } = useApp();
  const [form, setForm] = useState({ passengerName: '', passengerPhone: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  if (!departure || !seatNumber) return null;

  const set = (name) => (e) => setForm((f) => ({ ...f, [name]: e.target.value }));

  // Avertissement (non bloquant) : même téléphone déjà réservé sur ce départ
  const phone = form.passengerPhone.trim();
  const hasDuplicate = phone.length > 0 && reservations.some(
    (r) =>
      r.departureId === departure.id &&
      r.status === 'confirmée' &&
      r.passengerPhone.trim() === phone
  );

  const validate = () => {
    const errs = {};
    if (!isNotEmpty(form.passengerName)) errs.passengerName = 'Nom du passager obligatoire';
    if (!isValidPhone(form.passengerPhone)) errs.passengerPhone = 'Format attendu : +235 6X XX XX XX';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    const result = addReservation({
      departureId: departure.id,
      passengerName: form.passengerName,
      passengerPhone: form.passengerPhone,
      seatNumber,
    });
    setSubmitting(false);
    if (result) {
      setForm({ passengerName: '', passengerPhone: '' });
      onDone?.();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="form reservation-form" noValidate>
      <h4 className="reservation-form__title">Réserver la place {String(seatNumber).padStart(2, '0')}</h4>
      <div className="reservation-form__summary">
        <div><span>Trajet</span><strong>{route.departureCity} → {route.arrivalCity}</strong></div>
        <div><span>Date</span><strong>{formatDate(departure.departureDate)} à {departure.departureTime}</strong></div>
        <div><span>Véhicule</span><strong>{vehicle.brand} {vehicle.model} ({vehicle.registrationNumber})</strong></div>
        <div><span>Tarif</span><strong>{formatFCFA(departure.price)}</strong></div>
      </div>
      <FormField label="Nom du passager" name="passengerName" error={errors.passengerName} required>
        <input id="passengerName" className={errors.passengerName ? 'input input--error' : 'input'}
          value={form.passengerName} onChange={set('passengerName')} placeholder="Ex : Mahamat Ali" />
      </FormField>
      {hasDuplicate && (
        <div className="warning-banner">
          <AlertTriangle size={16} />
          <span>
            Attention : ce numéro de téléphone possède déjà une réservation confirmée
            sur ce départ. Vous pouvez poursuivre si c'est voulu.
          </span>
        </div>
      )}
      <FormField label="Téléphone" name="passengerPhone" error={errors.passengerPhone} required hint="Format : +235 6X XX XX XX">
        <input id="passengerPhone" className={errors.passengerPhone ? 'input input--error' : 'input'}
          value={form.passengerPhone} onChange={set('passengerPhone')} placeholder="+235 66 12 34 56" />
      </FormField>
      <button type="submit" className="btn btn--primary btn--full" disabled={submitting}>
        {submitting ? 'Réservation...' : 'Confirmer la réservation'}
      </button>
    </form>
  );
}
