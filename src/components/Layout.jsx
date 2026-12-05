import { Link, Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar.jsx';

export default function Layout() {
  const { pathname } = useLocation();
  return (
    <>
      <a className="skip-link" href="#contenu">Aller au contenu</a>
      <Navbar />
      {/* key : l'animation d'entrée se rejoue à chaque changement de page */}
      <main id="contenu" key={pathname}>
        <Outlet />
      </main>
      <footer className="sc-footer">
        <div className="container d-flex flex-column flex-sm-row justify-content-between gap-1">
          <span><strong>StageConnect</strong> : trouve ton stage, suis tes candidatures.</span>
          <span>Projet MIAGE · UPB · <Link to="/">Accueil</Link></span>
        </div>
      </footer>
    </>
  );
}

/** Contenu de page standard (largeur conteneur + marges). */
export function Page({ children }) {
  return <div className="container page">{children}</div>;
}
