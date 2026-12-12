import { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import FormField from '../common/FormField';
import { isFutureDateTime, isPositiveNumber } from '../../utils/validators';
import { getOccupiedSeats } from '../../utils/calculations';
import { formatFCFA } from '../../utils/validators';

const EMPTY = { routeId: '', vehicleId: '', departureDate: '', departureTime: '', price: '' };

export default function DepartureForm({ open, onClose, departure = null }) {
  const { routes, vehicles, reservations, addDeparture, updateDeparture } = useApp();
  const [form, setForm] = useState(departure ? {
    routeId: departure.routeId, vehicleId: departure.vehicleId,
    departureDate: departure.departureDate, departureTime: departure.departureTime,
    price: departure.price,
  } : EMPTY);
  const [errors, setErrors] = useState({});

  const [prevDeparture, setPrevDeparture] = useState(departure);
  if (departure !== prevDeparture) {
    setPrevDeparture(departure);
    setForm(departure ? {
      routeId: departure.routeId, vehicleId: departure.vehicleId,
      departureDate: departure.departureDate, departureTime: departure.departureTime,
      price: departure.price,
    } : EMPTY);
    setErrors({});
  }

  const activeRoutes = useMemo(() => routes.filter((r) => r.status === 'actif'), [routes]);
  const selectedRoute = routes.find((r) => r.id === form.routeId);
  const selectedVehicle = vehicles.find((v) => v.id === form.vehicleId);

  const set = (name) => (e) => setForm((f) => ({ ...f, [name]: e.target.value }));

  // Pré-remplit le tarif avec le tarif de base quand le trajet change (création seulement)
  const handleRouteChange = (e) => {
    const routeId = e.target.value;
    const route = routes.find((r) => r.id === routeId);
    setForm((f) => ({ ...f, routeId, price: departure ? f.price : (route ? route.basePrice : '') }));
  };

  const now = new Date();
  const minDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  const validate = () => {
    const errs = {};
    if (!form.routeId) errs.routeId = 'Trajet obligatoire';
    if (!form.vehicleId) errs.vehicleId = 'Véhicule obligatoire';
    if (!form.departureDate) errs.departureDate = 'Date obligatoire';
    if (!form.departureTime) errs.departureTime = 'Heure obligatoire';
    if (form.departureDate && form.departureTime && !isFutureDateTime(form.departureDate, form.departureTime)) {
      errs.departureTime = 'Le départ doit être dans le futur';
    }
    if (!isPositiveNumber(form.price)) errs.price = 'Tarif strictement positif';
    else if (selectedRoute && Number(form.price) < selectedRoute.basePrice) {
      errs.price = `Le tarif ne peut pas être inférieur au prix fixe du trajet (${formatFCFA(selectedRoute.basePrice)})`;
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    const ok = departure ? updateDeparture(departure.id, form) : addDeparture(form);
    if (ok) { setForm(EMPTY); onClose(); }
  };

  const occupiedPreview = departure
    ? getOccupiedSeats(departure.id, reservations).length
    : 0;

  return (
    <Modal open={open} onClose={onClose} title={departure ? 'Modifier le départ' : 'Programmer un départ'} wide>
      <form onSubmit={handleSubmit} className="form" noValidate>
        <div className="form-grid">
          <FormField label="Trajet" name="routeId" error={errors.routeId} required>
            <select id="routeId" className={errors.routeId ? 'input input--error' : 'input'}
              value={form.routeId} onChange={handleRouteChange}>
              <option value="">— Sélectionner un trajet —</option>
              {activeRoutes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.departureCity} → {r.arrivalCity} ({r.distance} km, {formatFCFA(r.basePrice)})
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Véhicule" name="vehicleId" error={errors.vehicleId} required>
            <select id="vehicleId" className={errors.vehicleId ? 'input input--error' : 'input'}
              value={form.vehicleId} onChange={set('vehicleId')}>
              <option value="">— Sélectionner un véhicule —</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.registrationNumber} — {v.brand} {v.model} ({v.capacity} places, {v.status})
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Date de départ" name="departureDate" error={errors.departureDate} required>
            <input id="departureDate" type="date" min={minDate}
              className={errors.departureDate ? 'input input--error' : 'input'}
              value={form.departureDate} onChange={set('departureDate')} />
          </FormField>
          <FormField label="Heure de départ" name="departureTime" error={errors.departureTime} required>
            <input id="departureTime" type="time"
              className={errors.departureTime ? 'input input--error' : 'input'}
              value={form.departureTime} onChange={set('departureTime')} />
          </FormField>
          <FormField label="Tarif du départ (FCFA)" name="price" error={errors.price} required
            hint={selectedRoute ? `Prix fixe du trajet : ${formatFCFA(selectedRoute.basePrice)} — montant supérieur accepté` : ''}>
            <input id="price" type="number" min={selectedRoute ? selectedRoute.basePrice : 1}
              className={errors.price ? 'input input--error' : 'input'}
              value={form.price} onChange={set('price')} placeholder={selectedRoute ? String(selectedRoute.basePrice) : '10000'} />
          </FormField>
        </div>

        {(selectedRoute || selectedVehicle || departure) && (
          <div className="departure-preview">
            {selectedRoute && (
              <div><strong>Trajet :</strong> {selectedRoute.departureCity} → {selectedRoute.arrivalCity}
                {' '}({selectedRoute.distance} km, ~{selectedRoute.estimatedDuration})</div>
            )}
            {selectedVehicle && (
              <div><strong>Véhicule :</strong> {selectedVehicle.brand} {selectedVehicle.model}
                {' '}— capacité {selectedVehicle.capacity} places</div>
            )}
            {departure && (
              <div><strong>Places déjà réservées :</strong> {occupiedPreview}</div>
            )}
          </div>
        )}

        <div className="form__actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>Annuler</button>
          <button type="submit" className="btn btn--primary">{departure ? 'Enregistrer' : 'Programmer'}</button>
        </div>
      </form>
    </Modal>
  );
}
