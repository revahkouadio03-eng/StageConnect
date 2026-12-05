import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { STATUTS, etapeCandidature, formatDate } from '../lib/format.js';
import { ouvrirCv } from '../lib/cv.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Page } from '../components/Layout.jsx';
import Icon from '../components/Icon.jsx';
import Avatar from '../components/Avatar.jsx';
import { ChargementBloc, ErreurBloc, Vide } from '../components/Etats.jsx';
import useTitre from '../components/useTitre.js';

export default function StudentCandidatures() {
  useTitre('Mes candidatures');
  const { utilisateur } = useAuth();
  const notifier = useToast();
  const [liste, setListe] = useState(null);
  const [erreur, setErreur] = useState(false);

  const charger = useCallback(async () => {
    setErreur(false);
    const { data, error } = await supabase
      .from('candidature')
      .select('id, id_offre, cv_fichier, statut, cree_le, offre(titre, lieu, entreprise(nom))')
      .eq('id_etudiant', utilisateur.id)
      .order('cree_le', { ascending: false });
    if (error) setErreur(true);
    else setListe(data);
  }, [utilisateur.id]);

  useEffect(() => {
    charger();
  }, [charger]);

  if (erreur) return <Page><ErreurBloc onRetry={charger} /></Page>;
  if (liste === null) return <Page><ChargementBloc /></Page>;

  const nb = liste.length;
  const decisions = liste.filter((c) => c.statut === 'acceptee' || c.statut === 'refusee').length;
  const sous = nb === 0
    ? "Tu n'as pas encore postulé."
    : `${nb} candidature${nb > 1 ? 's' : ''} · ${decisions} réponse${decisions > 1 ? 's' : ''} reçue${decisions > 1 ? 's' : ''}`;

  return (
    <Page>
      <div className="page-head">
        <div>
          <h1>Mes candidatures</h1>
          <p>{sous}</p>
        </div>
        <Link className="btn btn-primary btn-icon" to="/"><Icon name="search" size={16} /> Chercher des offres</Link>
      </div>

      {nb === 0 ? (
        <Vide
          icone="briefcase"
          titre="Ta première candidature t'attend"
          texte="Ouvre une offre, dépose ton CV en PDF et suis ici la réponse de l'entreprise."
          lien="/"
          libelleLien="Voir les offres"
        />
      ) : (
        <div className="cand-list">
          {liste.map((c, i) => {
            const etape = etapeCandidature(c.statut);
            const decision = c.statut === 'acceptee' ? ' is-accept' : c.statut === 'refusee' ? ' is-refuse' : '';
            const texteDecision = c.statut === 'acceptee' ? 'Acceptée' : c.statut === 'refusee' ? 'Refusée' : 'Décision';
            const nomEntreprise = c.offre?.entreprise?.nom;
            return (
              <article className="cand-card" style={{ '--i': i }} key={c.id}>
                <div className="cand-top">
                  <Avatar nom={nomEntreprise} />
                  <div className="grow">
                    <h2><Link to={`/offre/${c.id_offre}`}>{c.offre?.titre}</Link></h2>
                    <div className="text-muted small">{nomEntreprise} · {c.offre?.lieu}</div>
                  </div>
                  <span className={`statut statut-${c.statut}`}>{STATUTS[c.statut]}</span>
                </div>

                <ol className="track list-unstyled mb-0" aria-label="Avancement de la candidature">
                  <li className={`track-step is-done${etape === 1 ? ' is-current' : ''}`}>Envoyée</li>
                  <li className={`track-step${etape >= 2 ? ' is-done' : ''}${etape === 2 ? ' is-current' : ''}`}>En cours d'examen</li>
                  <li className={`track-step${etape === 3 ? ` is-done is-current${decision}` : ''}`}>{texteDecision}</li>
                </ol>

                <div className="cand-meta">
                  <span>Envoyée le {formatDate(c.cree_le)}</span>
                  <button type="button" className="link-cv btn btn-link p-0" onClick={() => ouvrirCv(c.cv_fichier, notifier)}>
                    <Icon name="file" size={16} /> Voir mon CV
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </Page>
  );
}
