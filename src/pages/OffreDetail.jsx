import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { MODES, delai, estOuverte, formatDate, listeCompetences } from '../lib/format.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Page } from '../components/Layout.jsx';
import Icon from '../components/Icon.jsx';
import Avatar from '../components/Avatar.jsx';
import Dropzone from '../components/Dropzone.jsx';
import { ChargementBloc, ErreurBloc } from '../components/Etats.jsx';
import useTitre from '../components/useTitre.js';

export default function OffreDetail() {
  const { id } = useParams();
  const { utilisateur } = useAuth();
  const notifier = useToast();
  const navigate = useNavigate();

  const [offre, setOffre] = useState(undefined); // undefined = chargement, null = introuvable
  const [erreurChargement, setErreurChargement] = useState(false);
  const [dejaPostule, setDejaPostule] = useState(false);
  const [fichier, setFichier] = useState(null);
  const [message, setMessage] = useState('');
  const [erreurs, setErreurs] = useState([]);
  const [envoi, setEnvoi] = useState(false);

  useTitre(offre?.titre ?? 'Offre');

  const charger = useCallback(async () => {
    setErreurChargement(false);
    const idOffre = Number(id);
    if (!Number.isInteger(idOffre) || idOffre <= 0) {
      setOffre(null);
      return;
    }
    const { data, error } = await supabase
      .from('offre')
      .select('*, entreprise(nom, secteur)')
      .eq('id', idOffre)
      .maybeSingle();
    if (error) {
      setErreurChargement(true);
      return;
    }
    setOffre(data);
    if (data && utilisateur?.role === 'etudiant') {
      const { data: c } = await supabase
        .from('candidature')
        .select('id')
        .eq('id_offre', idOffre)
        .eq('id_etudiant', utilisateur.id)
        .maybeSingle();
      setDejaPostule(Boolean(c));
    }
  }, [id, utilisateur?.id, utilisateur?.role]);

  useEffect(() => {
    charger();
  }, [charger]);

  if (erreurChargement) return <Page><ErreurBloc onRetry={charger} /></Page>;
  if (offre === undefined) return <Page><ChargementBloc /></Page>;
  if (offre === null) {
    return (
      <Page>
        <div className="empty">
          <div className="empty-icon"><Icon name="search" size={28} /></div>
          <h2>Offre introuvable</h2>
          <p>Cette offre n'existe pas ou a été supprimée.</p>
          <Link className="btn btn-primary" to="/">Voir toutes les offres</Link>
        </div>
      </Page>
    );
  }

  const ouverte = estOuverte(offre);
  const d = delai(offre.date_limite);
  const competences = listeCompetences(offre.competences);

  const postuler = async (e) => {
    e.preventDefault();
    if (envoi) return;
    const liste = [];
    if (!ouverte) liste.push('Cette offre est fermée.');
    if (dejaPostule) liste.push('Tu as déjà postulé à cette offre.');
    if (!fichier) liste.push('Ajoute ton CV au format PDF.');
    setErreurs(liste);
    if (liste.length) return;

    setEnvoi(true);
    // 1. Dépôt du CV dans le bucket privé : <id étudiant>/<identifiant aléatoire>.pdf
    const chemin = `${utilisateur.id}/${crypto.randomUUID()}.pdf`;
    const { error: erreurUpload } = await supabase.storage
      .from('cv')
      .upload(chemin, fichier, { contentType: 'application/pdf', upsert: false });
    if (erreurUpload) {
      setErreurs(["Impossible d'enregistrer le CV. Vérifie que c'est un PDF de 2 Mo maximum."]);
      setEnvoi(false);
      return;
    }

    // 2. Candidature (la contrainte UNIQUE refuse un double envoi)
    const { error } = await supabase.from('candidature').insert({
      id_offre: offre.id,
      id_etudiant: utilisateur.id,
      cv_fichier: chemin,
      message: message.trim().slice(0, 1000),
    });
    if (error) {
      await supabase.storage.from('cv').remove([chemin]); // on ne garde pas de fichier orphelin
      if (error.code === '23505') {
        notifier('Tu as déjà postulé à cette offre.', 'warning');
        navigate('/student/candidatures');
        return;
      }
      setErreurs([
        error.code === '42501'
          ? "Cette offre n'accepte plus de candidatures."
          : "La candidature n'a pas pu être envoyée. Réessaie dans un instant.",
      ]);
      setEnvoi(false);
      return;
    }
    notifier('Candidature envoyée !');
    navigate('/student/candidatures');
  };

  return (
    <Page>
      <Link className="crumb" to="/"><Icon name="arrow" size={16} /> Toutes les offres</Link>
      <div className="row g-4">
        <div className="col-lg-8">
          <article className="surface">
            <div className="offre-hero">
              <Avatar nom={offre.entreprise?.nom} classe="avatar-lg" />
              <div>
                <h1>{offre.titre}</h1>
                <div className="text-muted">
                  {offre.entreprise?.nom}{offre.entreprise?.secteur ? ` · ${offre.entreprise.secteur}` : ''}
                </div>
              </div>
            </div>
            <div className="facts">
              <div className="fact"><small>Lieu</small><b>{offre.lieu}</b></div>
              <div className="fact"><small>Mode</small><b>{MODES[offre.mode]}</b></div>
              <div className="fact"><small>Durée</small><b>{offre.duree_mois} mois</b></div>
              <div className="fact"><small>Date limite</small><b>{formatDate(offre.date_limite)}</b></div>
            </div>
            <h2 className="h5">Mission</h2>
            <p className="prose" style={{ whiteSpace: 'pre-line' }}>{offre.description}</p>
            {competences.length > 0 && (
              <>
                <h2 className="h5 mt-4">Compétences recherchées</h2>
                <div className="tags">
                  {competences.map((c) => <span className="tag" key={c}>{c}</span>)}
                </div>
              </>
            )}
          </article>
        </div>

        <div className="col-lg-4">
          <aside className="surface side-sticky">
            <div className="apply-title">
              <h2>Postuler</h2>
              {ouverte ? (
                <span className={`pill${d.urgent ? ' is-urgent' : ''}`}><Icon name="clock" size={14} />{d.texte}</span>
              ) : (
                <span className="pill is-closed">Offre fermée</span>
              )}
            </div>

            {erreurs.map((err) => <div className="alert alert-danger py-2" role="alert" key={err}>{err}</div>)}

            {!utilisateur ? (
              <>
                <p className="text-muted">Connecte-toi avec un compte étudiant pour envoyer ta candidature.</p>
                <Link className="btn btn-primary w-100 mb-2" to="/login" state={{ depuis: `/offre/${offre.id}` }}>Se connecter</Link>
                <Link className="btn btn-outline-ink w-100" to="/register">Créer un compte</Link>
              </>
            ) : utilisateur.role !== 'etudiant' ? (
              <p className="text-muted mb-0">Seuls les comptes étudiants peuvent postuler.</p>
            ) : !ouverte ? (
              <p className="text-muted mb-0">Cette offre n'accepte plus de candidatures.</p>
            ) : dejaPostule ? (
              <>
                <div className="alert alert-info mb-3">Tu as déjà postulé à cette offre.</div>
                <Link className="btn btn-primary w-100" to="/student/candidatures">Suivre ma candidature</Link>
              </>
            ) : (
              <form onSubmit={postuler} noValidate>
                <div className="mb-3">
                  <label className="form-label" htmlFor="cv">Ton CV</label>
                  <Dropzone fichier={fichier} onChange={setFichier} />
                </div>
                <div className="mb-3">
                  <label className="form-label" htmlFor="message">
                    Message <span className="text-muted fw-normal">(facultatif)</span>
                  </label>
                  <textarea
                    className="form-control"
                    id="message"
                    rows="4"
                    maxLength={1000}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Présente-toi en deux lignes."
                  />
                  <div className={`counter${message.length > 900 ? ' is-near' : ''}`}>{message.length} / 1000</div>
                </div>
                <button className={`btn btn-accent w-100 btn-icon justify-content-center${envoi ? ' is-loading' : ''}`} type="submit" disabled={envoi}>
                  <span className="btn-text">{envoi ? 'Envoi en cours…' : 'Envoyer ma candidature'}</span>
                </button>
              </form>
            )}
          </aside>
        </div>
      </div>
    </Page>
  );
}
