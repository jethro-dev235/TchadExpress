import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import FormField from '../common/FormField';
import { isNotEmpty, isPositiveInteger } from '../../utils/validators';
import { VEHICLE_TYPES, VEHICLE_STATUS } from '../../utils/constants';

const EMPTY = { registrationNumber: '', brand: '', model: '', type: 'Bus', capacity: '', status: 'disponible' };

export default function VehicleForm({ open, onClose, vehicle = null }) {
  const { addVehicle, updateVehicle } = useApp();
  const [form, setForm] = useState(vehicle ? { ...EMPTY, ...vehicle } : EMPTY);
  const [errors, setErrors] = useState({});

  const [prevVehicle, setPrevVehicle] = useState(vehicle);
  if (vehicle !== prevVehicle) {
    setPrevVehicle(vehicle);
    setForm(vehicle ? { ...EMPTY, ...vehicle } : EMPTY);
    setErrors({});
  }

  const set = (name) => (e) => setForm((f) => ({ ...f, [name]: e.target.value }));

  const validate = () => {
    const errs = {};
    if (!isNotEmpty(form.registrationNumber)) errs.registrationNumber = 'Immatriculation obligatoire';
    if (!isNotEmpty(form.brand)) errs.brand = 'Marque obligatoire';
    if (!isNotEmpty(form.model)) errs.model = 'Modèle obligatoire';
    if (!isPositiveInteger(form.capacity)) errs.capacity = 'Capacité : entier strictement positif';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    const ok = vehicle ? updateVehicle(vehicle.id, form) : addVehicle(form);
    if (ok) { setForm(EMPTY); onClose(); }
  };

  return (
    <Modal open={open} onClose={onClose} title={vehicle ? 'Modifier le véhicule' : 'Nouveau véhicule'}>
      <form onSubmit={handleSubmit} className="form" noValidate>
        <div className="form-grid">
          <FormField label="Immatriculation" name="registrationNumber" error={errors.registrationNumber} required>
            <input id="registrationNumber" className={errors.registrationNumber ? 'input input--error' : 'input'}
              value={form.registrationNumber} onChange={set('registrationNumber')} placeholder="TD-0000-XX" />
          </FormField>
          <FormField label="Marque" name="brand" error={errors.brand} required>
            <input id="brand" className={errors.brand ? 'input input--error' : 'input'}
              value={form.brand} onChange={set('brand')} placeholder="Toyota" />
          </FormField>
          <FormField label="Modèle" name="model" error={errors.model} required>
            <input id="model" className={errors.model ? 'input input--error' : 'input'}
              value={form.model} onChange={set('model')} placeholder="Coaster" />
          </FormField>
          <FormField label="Type" name="type">
            <select id="type" className="input" value={form.type} onChange={set('type')}>
              {VEHICLE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </FormField>
          <FormField label="Capacité (places)" name="capacity" error={errors.capacity} required>
            <input id="capacity" type="number" min="1" className={errors.capacity ? 'input input--error' : 'input'}
              value={form.capacity} onChange={set('capacity')} placeholder="29" />
          </FormField>
          <FormField label="Statut" name="status">
            <select id="status" className="input" value={form.status} onChange={set('status')}>
              {Object.values(VEHICLE_STATUS).map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </FormField>
        </div>
        <div className="form__actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>Annuler</button>
          <button type="submit" className="btn btn--primary">{vehicle ? 'Enregistrer' : 'Ajouter'}</button>
        </div>
      </form>
    </Modal>
  );
}
