import { Link } from 'react-router-dom';
import { Page } from '../components/Layout.jsx';
import Icon from '../components/Icon.jsx';
import useTitre from '../components/useTitre.js';

export default function NotFound() {
  useTitre('Page introuvable');
  return (
    <Page>
      <div className="empty">
        <div className="empty-icon"><Icon name="search" size={28} /></div>
        <h2>Page introuvable</h2>
        <p>Cette adresse n'existe pas ou a changé.</p>
        <Link className="btn btn-primary" to="/">Retour à l'accueil</Link>
      </div>
    </Page>
  );
}
