import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Page } from './Layout.jsx';
import useTitre from './useTitre.js';

function Chargement() {
  return (
    <Page>
      <div className="empty" role="status"><p className="mb-0">Chargement…</p></div>
    </Page>
  );
}

function Refuse() {
  useTitre('Accès refusé');
  return (
    <Page>
      <div className="empty">
        <div className="empty-icon">!</div>
        <h2>Accès refusé</h2>
        <p>Ton profil n'a pas accès à cette page.</p>
        <Link className="btn btn-primary" to="/">Retour à l'accueil</Link>
      </div>
    </Page>
  );
}

/** Protège une page : il faut être connecté, avec le bon rôle (sinon redirection ou « Accès refusé »). */
export default function RequireRole({ role, children }) {
  const { utilisateur, session, chargement } = useAuth();
  const location = useLocation();

  if (chargement) return <Chargement />;
  if (!session || !utilisateur) {
    return <Navigate to="/login" replace state={{ depuis: location.pathname, message: 'Connecte-toi pour continuer.' }} />;
  }
  if (role && utilisateur.role !== role) return <Refuse />;
  return children;
}
