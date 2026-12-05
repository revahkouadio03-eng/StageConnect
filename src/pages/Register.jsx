import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { accueilPour } from '../lib/format.js';
import Icon from '../components/Icon.jsx';
import PasswordField from '../components/PasswordField.jsx';
import useTitre from '../components/useTitre.js';
import { PanneauAuth } from './Login.jsx';

const EMAIL_VALIDE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Register() {
  useTitre('Inscription');
  const { utilisateur, inscrire } = useAuth();
  const notifier = useToast();
  const navigate = useNavigate();

  const [role, setRole] = useState('etudiant');
  const [champs, setChamps] = useState({ nom: '', email: '', ville: '', filiere: '', niveau: '', secteur: '', description: '' });
  const [motDePasse, setMotDePasse] = useState('');
  const [erreurs, setErreurs] = useState([]);
  const [envoi, setEnvoi] = useState(false);
  const [confirmation, setConfirmation] = useState(false);

  if (utilisateur && !envoi) return <Navigate to={accueilPour(utilisateur.role)} replace />;

  const maj = (nom) => (e) => setChamps((c) => ({ ...c, [nom]: e.target.value }));

  const soumettre = async (e) => {
    e.preventDefault();
    if (envoi) return;
    const nom = champs.nom.trim();
    const email = champs.email.trim();
    const liste = [];
    if (!['etudiant', 'entreprise'].includes(role)) liste.push('Choisis un profil.');
    if (!nom) liste.push('Le nom est obligatoire.');
    if (nom.length > 100 || email.length > 150 || champs.ville.trim().length > 100) liste.push("Le nom, l'email ou la ville est trop long.");
    if (!EMAIL_VALIDE.test(email)) liste.push('Email invalide.');
    if (motDePasse.length < 8) liste.push('Le mot de passe doit contenir au moins 8 caractères.');
    setErreurs(liste);
    if (liste.length) return;

    setEnvoi(true);
    const donnees = { nom, role, ville: champs.ville.trim() };
    if (role === 'etudiant') {
      donnees.filiere = champs.filiere.trim();
      donnees.niveau = champs.niveau.trim();
    } else {
      donnees.secteur = champs.secteur.trim();
      donnees.description = champs.description.trim();
    }

    const { data, error } = await inscrire({ email, motDePasse, donnees });
    if (error) {
      const deja = /already|registered|exist/i.test(error.message);
      setErreurs([deja ? 'Cet email est déjà utilisé.' : "L'inscription a échoué. Réessaie dans un instant."]);
      setEnvoi(false);
      return;
    }
    // Quand la confirmation d'e-mail est active, un e-mail déjà inscrit renvoie un utilisateur sans identité.
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      setErreurs(['Cet email est déjà utilisé.']);
      setEnvoi(false);
      return;
    }
    if (data.session) {
      notifier('Bienvenue sur StageConnect !');
      navigate(accueilPour(role), { replace: true });
      return;
    }
    setConfirmation(true); // confirmation d'e-mail requise
    setEnvoi(false);
  };

  return (
    <div className="auth">
      <PanneauAuth
        titre="Rejoins StageConnect."
        texte="Étudiants et entreprises se retrouvent au même endroit, avec un suivi clair de chaque candidature."
        etapes={[['users', 'Crée ton compte'], ['briefcase', 'Publie ou postule'], ['check', 'Décroche le stage']]}
      />
      <section className="auth-main">
        <div className="auth-card">
          <h2>Créer un compte</h2>
          {confirmation ? (
            <>
              <div className="alert alert-info" role="status">
                Compte créé. Un message de confirmation vient d'être envoyé à <strong>{champs.email.trim()}</strong> :
                clique sur le lien, puis connecte-toi.
              </div>
              <Link className="btn btn-primary w-100" to="/login">Aller à la connexion</Link>
            </>
          ) : (
            <>
              <p className="lead-s">Choisis ton profil, le reste du formulaire s'adapte.</p>
              {erreurs.map((err) => <div className="alert alert-danger py-2" role="alert" key={err}>{err}</div>)}
              <form onSubmit={soumettre} noValidate>
                <div className="role-cards" role="radiogroup" aria-label="Type de compte">
                  <div className="role-card">
                    <input type="radio" name="role" id="r1" value="etudiant" checked={role === 'etudiant'} onChange={() => setRole('etudiant')} />
                    <label htmlFor="r1"><Icon name="users" size={22} /><b>Je suis étudiant</b><small>Je cherche un stage</small></label>
                  </div>
                  <div className="role-card">
                    <input type="radio" name="role" id="r2" value="entreprise" checked={role === 'entreprise'} onChange={() => setRole('entreprise')} />
                    <label htmlFor="r2"><Icon name="building" size={22} /><b>Je suis une entreprise</b><small>Je publie des offres</small></label>
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label" htmlFor="nom">Nom (ou nom de l'entreprise)</label>
                  <input className="form-control" id="nom" maxLength={100} autoComplete="name" value={champs.nom} onChange={maj('nom')} required />
                </div>
                <div className="mb-3">
                  <label className="form-label" htmlFor="email">Email</label>
                  <input className="form-control" id="email" type="email" maxLength={150} autoComplete="email" value={champs.email} onChange={maj('email')} required />
                </div>
                <div className="mb-3">
                  <label className="form-label" htmlFor="password">Mot de passe</label>
                  <PasswordField id="password" value={motDePasse} onChange={setMotDePasse} autoComplete="new-password" force minLength={8} />
                </div>
                <div className="mb-3">
                  <label className="form-label" htmlFor="ville">Ville</label>
                  <input className="form-control" id="ville" maxLength={100} value={champs.ville} onChange={maj('ville')} />
                </div>

                {role === 'etudiant' ? (
                  <div className="bloc-anime" key="etudiant">
                    <div className="row g-3 mb-3">
                      <div className="col-sm-7">
                        <label className="form-label" htmlFor="filiere">Filière</label>
                        <input className="form-control" id="filiere" maxLength={100} placeholder="MIAGE" value={champs.filiere} onChange={maj('filiere')} />
                      </div>
                      <div className="col-sm-5">
                        <label className="form-label" htmlFor="niveau">Niveau</label>
                        <input className="form-control" id="niveau" maxLength={50} placeholder="Licence 2" value={champs.niveau} onChange={maj('niveau')} />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bloc-anime" key="entreprise">
                    <div className="mb-3">
                      <label className="form-label" htmlFor="secteur">Secteur d'activité</label>
                      <input className="form-control" id="secteur" maxLength={100} value={champs.secteur} onChange={maj('secteur')} />
                    </div>
                    <div className="mb-3">
                      <label className="form-label" htmlFor="description">Présentation</label>
                      <textarea className="form-control" id="description" rows="3" maxLength={1000} value={champs.description} onChange={maj('description')} />
                      <div className={`counter${champs.description.length > 900 ? ' is-near' : ''}`}>{champs.description.length} / 1000</div>
                    </div>
                  </div>
                )}

                <button className={`btn btn-primary w-100 py-2 mt-2${envoi ? ' is-loading' : ''}`} type="submit" disabled={envoi}>
                  <span className="btn-text">{envoi ? 'Création du compte…' : 'Créer mon compte'}</span>
                </button>
              </form>
              <p className="text-center mt-4 mb-0 text-muted">
                Déjà inscrit ? <Link className="fw-semibold" to="/login">Connecte-toi</Link>
              </p>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
