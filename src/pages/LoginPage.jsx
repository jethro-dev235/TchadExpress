import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { isNotEmpty } from '../utils/validators';
import loginBg from '../assets/login-bg.jpg';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (name) => (e) => {
    setForm((f) => ({ ...f, [name]: e.target.value }));
    setErrors((er) => ({ ...er, [name]: '' }));
    setServerError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!isNotEmpty(form.username)) errs.username = 'Identifiant obligatoire';
    if (!isNotEmpty(form.password)) errs.password = 'Mot de passe obligatoire';
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setLoading(true);
    const result = await login(form.username, form.password);
    setLoading(false);
    if (result.ok) {
      navigate(result.role === 'admin' ? '/dashboard' : '/reservations', { replace: true });
    } else {
      setServerError(result.error);
    }
  };

  return (
    <div
      className="login-page"
      style={{
        backgroundImage: `linear-gradient(120deg, rgba(11,37,69,0.85) 0%, rgba(11,37,69,0.65) 50%, rgba(11,37,69,0.45) 100%), url(${loginBg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      }}
    >
      <div className="login-card">
        <div className="login-card__brand">
          <div className="sidebar__logo login-card__logo">CE</div>
          <div>
            <h1>Tchad Express</h1>
            <p>Gestion du transport interurbain</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="form" noValidate>
          {serverError && <div className="login-error">{serverError}</div>}
          <div className="form-field">
            <label className="form-field__label" htmlFor="username">Identifiant</label>
            <input
              id="username" className={errors.username ? 'input input--error' : 'input'}
              value={form.username} onChange={set('username')}
              placeholder="admin ou agent" autoComplete="username" autoFocus
            />
            {errors.username && <small className="form-field__error">{errors.username}</small>}
          </div>
          <div className="form-field">
            <label className="form-field__label" htmlFor="password">Mot de passe</label>
            <input
              id="password" type="password" className={errors.password ? 'input input--error' : 'input'}
              value={form.password} onChange={set('password')}
              placeholder="••••••••" autoComplete="current-password"
            />
            {errors.password && <small className="form-field__error">{errors.password}</small>}
          </div>
          <button type="submit" className="btn btn--primary btn--full" disabled={loading}>
            {loading ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>
      </div>
    </div>
  );
}
