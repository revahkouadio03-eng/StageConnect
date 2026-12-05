import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';

export function Vide({ icone, titre, texte, lien, libelleLien, classeBouton = 'btn-accent', niveau = 2 }) {
  const Titre = `h${niveau}`;
  return (
    <div className="empty">
      <div className="empty-icon"><Icon name={icone} size={28} /></div>
      <Titre>{titre}</Titre>
      <p>{texte}</p>
      {lien && <Link className={`btn ${classeBouton}`} to={lien}>{libelleLien}</Link>}
    </div>
  );
}

export function ChargementBloc({ texte = 'Chargement…' }) {
  return (
    <div className="empty" role="status">
      <p className="mb-0">{texte}</p>
    </div>
  );
}

export function ErreurBloc({ texte = 'Impossible de charger les données. Vérifie ta connexion et réessaie.', onRetry }) {
  return (
    <div className="empty" role="alert">
      <div className="empty-icon"><Icon name="x" size={28} /></div>
      <h2>Un problème est survenu</h2>
      <p>{texte}</p>
      {onRetry && <button type="button" className="btn btn-primary" onClick={onRetry}>Réessayer</button>}
    </div>
  );
}
