import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { accueilPour } from '../lib/format.js';
import Icon from '../components/Icon.jsx';
import PasswordField from '../components/PasswordField.jsx';
import useTitre from '../components/useTitre.js';

export function PanneauAuth({ titre, texte, etapes }) {
  return (
    <section className="auth-side" aria-label="Présentation">
      <h1>{titre}</h1>
      <p>{texte}</p>
      <div className="mini-track" aria-hidden="true">
        {etapes.map(([icone, libelle]) => (
          <div className="mini-step" key={libelle}>
            <span className="mini-dot"><Icon name={icone} size={16} /></span>{libelle}
          </div>
        ))}
      </div>
    </section>
  );
}

export default function Login() {
  useTitre('Connexion');
  const { utilisateur, connecter } = useAuth();
  const notifier = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);

  // Message laissé par une page protégée (« Connecte-toi pour continuer. ») : affiché une fois.
  const [info] = useState(location.state?.message ?? '');

  if (utilisateur && !envoi) return <Navigate to={location.state?.depuis ?? accueilPour(utilisateur.role)} replace />;

  const soumettre = async (e) => {
    e.preventDefault();
    if (envoi) return;
    setEnvoi(true);
    setErreur('');
    const { error, profil } = await connecter(email.trim(), motDePasse);
    if (error) {
      setErreur(
        /confirm/i.test(error.message)
          ? 'Confirme ton adresse e-mail (lien reçu par message) avant de te connecter.'
          : 'Email ou mot de passe incorrect.',
      );
      setEnvoi(false);
      return;
    }
    if (!profil) {
      setErreur('Profil introuvable pour ce compte. Contacte un administrateur.');
      setEnvoi(false);
      return;
    }
    notifier(`Bienvenue ${profil.nom} !`);
    navigate(location.state?.depuis ?? accueilPour(profil.role), { replace: true });
  };

  return (
    <div className="auth">
      <PanneauAuth
        titre="Ton prochain stage commence ici."
        texte="Une seule plateforme pour trouver une offre, postuler et suivre la réponse de l'entreprise."
        etapes={[['search', 'Trouve une offre'], ['upload', 'Envoie ton CV'], ['check', 'Suis la réponse']]}
      />
      <section className="auth-main">
        <div className="auth-card">
          <h2>Connexion</h2>
          <p className="lead-s">Content de te revoir. Entre tes identifiants pour continuer.</p>
          {info && !erreur && <div className="alert alert-info py-2" role="status">{info}</div>}
          {erreur && <div className="alert alert-danger py-2" role="alert">{erreur}</div>}
          <form onSubmit={soumettre}>
            <div className="mb-3">
              <label className="form-label" htmlFor="email">Email</label>
              <input className="form-control" id="email" type="email" autoComplete="email" value={email}
                     onChange={(e) => setEmail(e.target.value)} required autoFocus />
            </div>
            <div className="mb-4">
              <label className="form-label" htmlFor="password">Mot de passe</label>
              <PasswordField id="password" value={motDePasse} onChange={setMotDePasse} autoComplete="current-password" />
            </div>
            <button className={`btn btn-primary w-100 py-2${envoi ? ' is-loading' : ''}`} type="submit" disabled={envoi}>
              <span className="btn-text">{envoi ? 'Connexion…' : 'Se connecter'}</span>
            </button>
          </form>
          <p className="text-center mt-4 mb-0 text-muted">
            Pas encore de compte ? <Link className="fw-semibold" to="/register">Crée-le en une minute</Link>
          </p>
        </div>
      </section>
    </div>
  );
}
