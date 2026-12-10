import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import FormField from '../common/FormField';
import { isNotEmpty, isPositiveNumber, citiesAreDifferent } from '../../utils/validators';

const EMPTY = { departureCity: '', arrivalCity: '', distance: '', estimatedDuration: '', basePrice: '', description: '', status: 'actif' };

export default function RouteForm({ open, onClose, route = null }) {
  const { addRoute, updateRoute } = useApp();
  const [form, setForm] = useState(route ? { ...EMPTY, ...route } : EMPTY);
  const [errors, setErrors] = useState({});

  // Réinitialise le formulaire quand on ouvre pour un autre trajet
  const [prevRoute, setPrevRoute] = useState(route);
  if (route !== prevRoute) {
    setPrevRoute(route);
    setForm(route ? { ...EMPTY, ...route } : EMPTY);
    setErrors({});
  }

  const set = (name) => (e) => setForm((f) => ({ ...f, [name]: e.target.value }));

  const validate = () => {
    const errs = {};
    if (!isNotEmpty(form.departureCity)) errs.departureCity = 'Ville de départ obligatoire';
    if (!isNotEmpty(form.arrivalCity)) errs.arrivalCity = 'Ville d\'arrivée obligatoire';
    if (isNotEmpty(form.departureCity) && isNotEmpty(form.arrivalCity) && !citiesAreDifferent(form.departureCity, form.arrivalCity)) {
      errs.arrivalCity = 'Doit être différente de la ville de départ';
    }
    if (!isPositiveNumber(form.distance)) errs.distance = 'Distance positive requise (km)';
    if (!isNotEmpty(form.estimatedDuration)) errs.estimatedDuration = 'Durée estimée requise';
    if (!isPositiveNumber(form.basePrice)) errs.basePrice = 'Tarif strictement positif';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    const ok = route ? updateRoute(route.id, form) : addRoute(form);
    if (ok) { setForm(EMPTY); onClose(); }
  };

  return (
    <Modal open={open} onClose={onClose} title={route ? 'Modifier le trajet' : 'Nouveau trajet'}>
      <form onSubmit={handleSubmit} className="form" noValidate>
        <div className="form-grid">
          <FormField label="Ville de départ" name="departureCity" error={errors.departureCity} required>
            <input id="departureCity" className={errors.departureCity ? 'input input--error' : 'input'}
              value={form.departureCity} onChange={set('departureCity')} placeholder="Ex : N'Djamena" />
          </FormField>
          <FormField label="Ville d'arrivée" name="arrivalCity" error={errors.arrivalCity} required>
            <input id="arrivalCity" className={errors.arrivalCity ? 'input input--error' : 'input'}
              value={form.arrivalCity} onChange={set('arrivalCity')} placeholder="Ex : Moundou" />
          </FormField>
          <FormField label="Distance (km)" name="distance" error={errors.distance} required>
            <input id="distance" type="number" min="1" className={errors.distance ? 'input input--error' : 'input'}
              value={form.distance} onChange={set('distance')} placeholder="466" />
          </FormField>
          <FormField label="Durée estimée" name="estimatedDuration" error={errors.estimatedDuration} required hint='Ex : "6h", "1h30"'>
            <input id="estimatedDuration" className={errors.estimatedDuration ? 'input input--error' : 'input'}
              value={form.estimatedDuration} onChange={set('estimatedDuration')} placeholder="6h" />
          </FormField>
          <FormField label="Tarif de base (FCFA)" name="basePrice" error={errors.basePrice} required>
            <input id="basePrice" type="number" min="1" className={errors.basePrice ? 'input input--error' : 'input'}
              value={form.basePrice} onChange={set('basePrice')} placeholder="10000" />
          </FormField>
          <FormField label="Statut" name="status">
            <select id="status" className="input" value={form.status} onChange={set('status')}>
              <option value="actif">Actif</option>
              <option value="inactif">Inactif</option>
            </select>
          </FormField>
        </div>
        <FormField label="Description" name="description">
          <textarea id="description" className="input" rows={2} value={form.description}
            onChange={set('description')} placeholder="Description facultative du trajet" />
        </FormField>
        <div className="form__actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>Annuler</button>
          <button type="submit" className="btn btn--primary">{route ? 'Enregistrer' : 'Ajouter'}</button>
        </div>
      </form>
    </Modal>
  );
}
