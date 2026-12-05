import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Avatar from './Avatar.jsx';
import ThemeToggle from './ThemeToggle.jsx';

const lien = ({ isActive }) => `nav-link${isActive ? ' active' : ''}`;

export default function Navbar() {
  const { utilisateur, deconnecter } = useAuth();
  const [ouvert, setOuvert] = useState(false);
  const [defile, setDefile] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => setOuvert(false), [pathname]);
  useEffect(() => {
    const surDefilement = () => setDefile(window.scrollY > 8);
    surDefilement();
    window.addEventListener('scroll', surDefilement, { passive: true });
    return () => window.removeEventListener('scroll', surDefilement);
  }, []);

  const quitter = async () => {
    await deconnecter();
    navigate('/login');
  };

  return (
    <nav className={`navbar navbar-expand-lg sc-navbar${defile ? ' is-scrolled' : ''}`} id="navbar">
      <div className="container">
        <Link className="navbar-brand" to="/">
          <span className="brand-mark" aria-hidden="true" />
          StageConnect
        </Link>
        <button
          className="navbar-toggler"
          type="button"
          aria-controls="nav"
          aria-expanded={ouvert}
          aria-label="Ouvrir le menu"
          onClick={() => setOuvert((o) => !o)}
        >
          <span className="navbar-toggler-icon" />
        </button>
        <div className={`collapse navbar-collapse${ouvert ? ' show' : ''}`} id="nav">
          <ul className="navbar-nav ms-auto align-items-lg-center gap-lg-1">
            <li className="nav-item"><NavLink className={lien} to="/" end>Offres</NavLink></li>
            {utilisateur?.role === 'etudiant' && (
              <li className="nav-item"><NavLink className={lien} to="/student/candidatures">Mes candidatures</NavLink></li>
            )}
            {utilisateur?.role === 'entreprise' && (
              <>
                <li className="nav-item"><NavLink className={lien} to="/company" end>Mes offres</NavLink></li>
                <li className="nav-item"><NavLink className={lien} to="/company/offre/nouvelle">Publier une offre</NavLink></li>
              </>
            )}
            {utilisateur?.role === 'admin' && (
              <li className="nav-item"><NavLink className={lien} to="/admin">Administration</NavLink></li>
            )}
            <li className="nav-item ms-lg-1"><ThemeToggle /></li>
            {utilisateur ? (
              <>
                <li className="nav-item d-flex align-items-center gap-2 ms-lg-2 nav-user">
                  <Avatar nom={utilisateur.nom} classe="avatar-sm" />
                  <span className="nav-user-name">{utilisateur.nom}</span>
                </li>
                <li className="nav-item ms-lg-2">
                  <button type="button" className="btn btn-sm btn-outline-ink" onClick={quitter}>Déconnexion</button>
                </li>
              </>
            ) : (
              <>
                <li className="nav-item"><NavLink className={lien} to="/login">Connexion</NavLink></li>
                <li className="nav-item ms-lg-2"><Link className="btn btn-sm btn-accent" to="/register">Créer un compte</Link></li>
              </>
            )}
          </ul>
        </div>
      </div>
    </nav>
  );
}
