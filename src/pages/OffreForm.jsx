import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { MODES, aujourdhui, listeCompetences } from '../lib/format.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Page } from '../components/Layout.jsx';
import Icon from '../components/Icon.jsx';
import { ChargementBloc, ErreurBloc } from '../components/Etats.jsx';
import useTitre from '../components/useTitre.js';

const VIDE = { titre: '', description: '', lieu: '', mode: 'sur_site', duree_mois: '3', competences: '', date_limite: '' };

function Compteur({ valeur, max }) {
  return <div className={`counter${valeur.length > max * 0.9 ? ' is-near' : ''}`}>{valeur.length} / {max}</div>;
}

export default function OffreForm() {
  const { id } = useParams(); // absent = nouvelle offre
  const modification = Boolean(id);
  useTitre(modification ? "Modifier l'offre" : 'Publier une offre');
  const { utilisateur } = useAuth();
  const notifier = useToast();
  const navigate = useNavigate();

  const [valeurs, setValeurs] = useState(VIDE);
  const [existante, setExistante] = useState(null);
  const [etat, setEtat] = useState(modification ? 'chargement' : 'pret'); // chargement | pret | introuvable | erreur
  const [erreurs, setErreurs] = useState([]);
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    if (!modification) return;
    let annule = false;
    supabase
      .from('offre')
      .select('*')
      .eq('id', Number(id))
      .eq('id_entreprise', utilisateur.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (annule) return;
        if (error) return setEtat('erreur');
        if (!data) return setEtat('introuvable');
        setExistante(data);
        setValeurs({ ...data, duree_mois: String(data.duree_mois), date_limite: String(data.date_limite).slice(0, 10) });
        setEtat('pret');
      });
    return () => {
      annule = true;
    };
  }, [id, modification, utilisateur.id]);

  if (etat === 'chargement') return <Page><ChargementBloc /></Page>;
  if (etat === 'erreur') return <Page><ErreurBloc /></Page>;
  if (etat === 'introuvable') {
    return (
      <Page>
        <div className="empty">
          <h2>Offre introuvable</h2>
          <p>Cette offre n'existe pas ou ne t'appartient pas.</p>
          <Link className="btn btn-primary" to="/company">Retour à mes offres</Link>
        </div>
      </Page>
    );
  }

  const maj = (nom) => (e) => setValeurs((v) => ({ ...v, [nom]: e.target.value }));

  const soumettre = async (e) => {
    e.preventDefault();
    if (envoi) return;
    const titre = valeurs.titre.trim();
    const description = valeurs.description.trim();
    const lieu = valeurs.lieu.trim();
    const competences = valeurs.competences.trim();
    const duree = Number(valeurs.duree_mois);
    const date = valeurs.date_limite;

    const liste = [];
    if (!titre || !description || !lieu) liste.push('Titre, description et lieu sont obligatoires.');
    if (titre.length > 150 || lieu.length > 100 || competences.length > 255 || description.length > 3000) {
      liste.push('Un des champs dépasse la longueur autorisée.');
    }
    if (!MODES[valeurs.mode]) liste.push('Mode invalide.');
    if (!Number.isInteger(duree) || duree < 1 || duree > 12) liste.push('La durée doit être comprise entre 1 et 12 mois.');
    const dateInchangee = existante && date === String(existante.date_limite).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) liste.push('Date limite invalide.');
    else if (!dateInchangee && date < aujourdhui()) liste.push('La date limite doit être dans le futur.');
    setErreurs(liste);
    if (liste.length) return;

    setEnvoi(true);
    const champs = { titre, description, lieu, mode: valeurs.mode, duree_mois: duree, competences, date_limite: date };
    let erreur;
    if (modification) {
      const { data, error } = await supabase.from('offre').update(champs).eq('id', existante.id).select('id');
      erreur = error || (!data?.length ? new Error('refusé') : null);
    } else {
      ({ error: erreur } = await supabase.from('offre').insert({ ...champs, id_entreprise: utilisateur.id }));
    }
    if (erreur) {
      setErreurs(["L'offre n'a pas pu être enregistrée. Réessaie dans un instant."]);
      setEnvoi(false);
      return;
    }
    notifier(modification ? 'Offre modifiée.' : 'Offre publiée !');
    navigate('/company');
  };

  const pastilles = listeCompetences(valeurs.competences, 12);

  return (
    <Page>
      <Link className="crumb" to="/company"><Icon name="arrow" size={16} /> Mes offres</Link>
      <div className="form-card">
        <div className="page-head">
          <div>
            <h1>{modification ? "Modifier l'offre" : 'Publier une offre'}</h1>
            <p>{modification ? 'Tes changements sont visibles tout de suite par les étudiants.' : "Décris le stage : plus c'est précis, plus les candidatures sont pertinentes."}</p>
          </div>
        </div>
        <div className="surface">
          {erreurs.map((err) => <div className="alert alert-danger py-2" role="alert" key={err}>{err}</div>)}
          <form onSubmit={soumettre} noValidate>
            <div className="mb-3">
              <label className="form-label" htmlFor="titre">Titre du stage</label>
              <input className="form-control" id="titre" maxLength={150} placeholder="Stagiaire développeur web" value={valeurs.titre} onChange={maj('titre')} required />
              <Compteur valeur={valeurs.titre} max={150} />
            </div>
            <div className="mb-3">
              <label className="form-label" htmlFor="description">Description</label>
              <textarea className="form-control" id="description" rows="6" maxLength={3000} placeholder="Missions, outils utilisés, profil recherché…" value={valeurs.description} onChange={maj('description')} required />
              <Compteur valeur={valeurs.description} max={3000} />
            </div>
            <div className="row g-3 mb-3">
              <div className="col-md-6">
                <label className="form-label" htmlFor="lieu">Lieu</label>
                <input className="form-control" id="lieu" maxLength={100} placeholder="Abidjan" value={valeurs.lieu} onChange={maj('lieu')} required />
              </div>
              <div className="col-md-6">
                <label className="form-label" htmlFor="mode">Mode</label>
                <select className="form-select" id="mode" value={valeurs.mode} onChange={maj('mode')}>
                  {Object.entries(MODES).map(([cle, libelle]) => <option key={cle} value={cle}>{libelle}</option>)}
                </select>
              </div>
              <div className="col-md-6">
                <label className="form-label" htmlFor="duree_mois">Durée (en mois)</label>
                <input className="form-control" id="duree_mois" type="number" min="1" max="12" value={valeurs.duree_mois} onChange={maj('duree_mois')} required />
              </div>
              <div className="col-md-6">
                <label className="form-label" htmlFor="date_limite">Date limite de candidature</label>
                <input className="form-control" id="date_limite" type="date" min={modification ? undefined : aujourdhui()} value={valeurs.date_limite} onChange={maj('date_limite')} required />
              </div>
            </div>
            <div className="mb-4">
              <label className="form-label" htmlFor="competences">Compétences recherchées</label>
              <input className="form-control" id="competences" maxLength={255} placeholder="PHP, MySQL, Bootstrap" value={valeurs.competences} onChange={maj('competences')} aria-describedby="aide-competences" />
              <div className="field-hint mt-1" id="aide-competences">Sépare-les par des virgules, elles s'affichent en pastilles.</div>
              <div className="chips-preview" aria-live="polite">
                {pastilles.map((c, i) => <span className="tag" key={`${c}-${i}`}>{c}</span>)}
              </div>
            </div>
            <div className="d-flex gap-2 flex-wrap">
              <button className={`btn btn-primary px-4${envoi ? ' is-loading' : ''}`} type="submit" disabled={envoi}>
                <span className="btn-text">{envoi ? 'Enregistrement…' : modification ? 'Enregistrer les changements' : "Publier l'offre"}</span>
              </button>
              <Link className="btn btn-outline-ink" to="/company">Annuler</Link>
            </div>
          </form>
        </div>
      </div>
    </Page>
  );
}
