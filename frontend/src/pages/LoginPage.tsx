import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import logo from '../assets/logo.png';
import './Login.css';

const DEMO = {
  Admin: { email: 'admin@erp-sirh.ma', password: '' },
  RH: { email: 'rh@erp-sirh.ma', password: '' },
  Employé: { email: 'employe@erp-sirh.ma', password: '' },
};

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/', { replace: true });
    } catch (err: any) {
      setError(err.response?.data?.message || 'E-mail ou mot de passe incorrect.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="lg-page">
      <aside className="lg-brand">
        <h2 className="lg-welcome">Bienvenue sur</h2>
        <span className="lg-logo-circle">
          <img src={logo} alt="ERP SIRH" />
        </span>
        <div className="lg-brand-name">ERP · SIRH</div>
        <p>
          Gérez vos employés, contrats, congés, présences et la paie marocaine
          (CNSS, AMO, IR) depuis une seule plateforme.
        </p>
        <div className="lg-brand-foot">
          <span>Gestion des Ressources Humaines</span>
        </div>
      </aside>

      <main className="lg-form-side">
        <form className="lg-card" onSubmit={handleSubmit}>
          <h1>Connexion à votre espace</h1>
          <p className="lg-sub">Espace de gestion RH &amp; Entreprise</p>

          <label className="lg-field">
            <span>Adresse e-mail</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Saisissez votre e-mail"
              autoComplete="username"
              required
            />
            {email.includes('@') && <i className="lg-tick">✓</i>}
          </label>

          <label className="lg-field">
            <span>Mot de passe</span>
            <input
              type={show ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Saisissez votre mot de passe"
              autoComplete="current-password"
              required
            />
            <button type="button" className="lg-eye" onClick={() => setShow(!show)}>
              {show ? 'Masquer' : 'Afficher'}
            </button>
            {password.length >= 6 && <i className="lg-tick">✓</i>}
          </label>

          <label className="lg-remember">
            <input type="checkbox" defaultChecked /> Se souvenir de moi
          </label>

          {error && <div className="lg-error">{error}</div>}

          <div className="lg-actions">
            <button type="submit" className="lg-submit" disabled={loading}>
              {loading ? 'Connexion…' : 'Se connecter'}
            </button>
            <button
              type="button"
              className="lg-ghost"
              onClick={() => setError('Veuillez contacter votre administrateur SIRH pour réinitialiser votre mot de passe.')}
            >
              Mot de passe oublié
            </button>
          </div>

          <div className="lg-divider">
            <span>accès rapide démonstration</span>
          </div>
          <div className="lg-demo">
            {Object.entries(DEMO).map(([label, c]) => (
              <button
                type="button"
                key={label}
                onClick={() => {
                  setEmail(c.email);
                  setPassword(c.password);
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </form>
      </main>
    </div>
  );
}