import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import Modal from '../common/Modal';
import FormField from '../common/FormField';
import { isNotEmpty } from '../../utils/validators';

export default function ChangePasswordModal({ open, onClose }) {
  const { changePassword } = useAuth();
  const { notify } = useApp();
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const set = (name) => (e) => {
    setForm((f) => ({ ...f, [name]: e.target.value }));
    setErrors((er) => ({ ...er, [name]: '' }));
  };

  const reset = () => {
    setForm({ current: '', next: '', confirm: '' });
    setErrors({});
  };

  const handleClose = () => { reset(); onClose(); };

  const validate = () => {
    const errs = {};
    if (!isNotEmpty(form.current)) errs.current = 'Mot de passe actuel obligatoire';
    if (!isNotEmpty(form.next)) errs.next = 'Nouveau mot de passe obligatoire';
    else if (form.next.length < 8) errs.next = '8 caractères minimum';
    if (form.next && form.next !== form.confirm) errs.confirm = 'Les mots de passe ne correspondent pas';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    const result = await changePassword(form.current, form.next);
    setLoading(false);
    if (result.ok) {
      notify('Mot de passe modifié avec succès.');
      handleClose();
    } else {
      setErrors({ current: result.error });
    }
  };

  return (
    <Modal open={open} onClose={handleClose} title="Changer mon mot de passe">
      <form onSubmit={handleSubmit} className="form" noValidate>
        <FormField label="Mot de passe actuel" name="current" error={errors.current} required>
          <input id="current" type="password" className={errors.current ? 'input input--error' : 'input'}
            value={form.current} onChange={set('current')} autoComplete="current-password" />
        </FormField>
        <FormField label="Nouveau mot de passe" name="next" error={errors.next} required hint="8 caractères minimum">
          <input id="next" type="password" className={errors.next ? 'input input--error' : 'input'}
            value={form.next} onChange={set('next')} autoComplete="new-password" />
        </FormField>
        <FormField label="Confirmer le nouveau mot de passe" name="confirm" error={errors.confirm} required>
          <input id="confirm" type="password" className={errors.confirm ? 'input input--error' : 'input'}
            value={form.confirm} onChange={set('confirm')} autoComplete="new-password" />
        </FormField>
        <div className="form__actions">
          <button type="button" className="btn btn--ghost" onClick={handleClose}>Annuler</button>
          <button type="submit" className="btn btn--primary" disabled={loading}>
            {loading ? 'Modification...' : 'Modifier'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
