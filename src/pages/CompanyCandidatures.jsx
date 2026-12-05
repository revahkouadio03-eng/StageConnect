import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { STATUTS } from '../lib/format.js';
import { ouvrirCv } from '../lib/cv.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Page } from '../components/Layout.jsx';
import Icon from '../components/Icon.jsx';
import Avatar from '../components/Avatar.jsx';
import { ChargementBloc, ErreurBloc, Vide } from '../components/Etats.jsx';
import useTitre from '../components/useTitre.js';

export default function CompanyCandidatures() {
  const { id } = useParams();
  const { utilisateur } = useAuth();
  const notifier = useToast();
  const [offre, setOffre] = useState(undefined); // undefined = chargement, null = introuvable
  const [liste, setListe] = useState([]);
  const [erreur, setErreur] = useState(false);
  const [filtre, setFiltre] = useState('');
  const [enregistrement, setEnregistrement] = useState(null);

  useTitre('Candidatures');

  const charger = useCallback(async () => {
    setErreur(false);
    const idOffre = Number(id);
    const { data: o, error } = await supabase
      .from('offre')
      .select('id, titre')
      .eq('id', idOffre)
      .eq('id_entreprise', utilisateur.id)
      .maybeSingle();
    if (error) return setErreur(true);
    setOffre(o);
    if (!o) return undefined;
    const { data, error: e2 } = await supabase
      .from('candidature')
      .select('id, cv_fichier, message, statut, cree_le, profil_etudiant(filiere, niveau, profiles(nom, email))')
      .eq('id_offre', idOffre)
      .order('cree_le', { ascending: false });
    if (e2) return setErreur(true);
    setListe(data);
    return undefined;
  }, [id, utilisateur.id]);

  useEffect(() => {
    charger();
  }, [charger]);

  // Changement de statut sans recharger la page (mise à jour immédiate, retour arrière en cas d'erreur)
  const changerStatut = async (candidature, statut) => {
    const avant = candidature.statut;
    setListe((l) => l.map((c) => (c.id === candidature.id ? { ...c, statut } : c)));
    setEnregistrement(candidature.id);
    const { data, error } = await supabase
      .from('candidature')
      .update({ statut })
      .eq('id', candidature.id)
      .select('id');
    setEnregistrement(null);
    if (error || !data?.length) {
      setListe((l) => l.map((c) => (c.id === candidature.id ? { ...c, statut: avant } : c)));
      notifier("Le statut n'a pas pu être modifié. Réessaie.", 'danger');
      return;
    }
    notifier(`Statut mis à jour : ${STATUTS[statut]}`);
  };

  if (erreur) return <Page><ErreurBloc onRetry={charger} /></Page>;
  if (offre === undefined) return <Page><ChargementBloc /></Page>;
  if (offre === null) {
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

  const q = filtre.trim().toLowerCase();
  const nomDe = (c) => c.profil_etudiant?.profiles?.nom ?? '';
  const visibles = liste.filter((c) => {
    if (!q) return true;
    const p = c.profil_etudiant;
    return [p?.profiles?.nom, p?.profiles?.email, p?.filiere, p?.niveau, c.message].join(' ').toLowerCase().includes(q);
  });

  return (
    <Page>
      <Link className="crumb" to="/company"><Icon name="arrow" size={16} /> Mes offres</Link>
      <div className="page-head">
        <div>
          <h1>Candidatures</h1>
          <p>{offre.titre} · {liste.length} reçue{liste.length > 1 ? 's' : ''}</p>
        </div>
        {liste.length > 0 && (
          <div className="table-search">
            <Icon name="search" size={16} />
            <input className="form-control" type="search" placeholder="Filtrer par nom ou filière…" aria-label="Filtrer les candidatures" value={filtre} onChange={(e) => setFiltre(e.target.value)} />
          </div>
        )}
      </div>

      {liste.length === 0 ? (
        <div className="empty">
          <div className="empty-icon"><Icon name="inbox" size={28} /></div>
          <h2>Pas encore de candidature</h2>
          <p>Dès qu'un étudiant postule à cette offre, tu retrouves ici son CV et son message.</p>
          <Link className="btn btn-outline-ink" to="/company">Retour à mes offres</Link>
        </div>
      ) : (
        <div className="table-card">
          <div className="table-responsive">
            <table className="table sc-table align-middle">
              <thead><tr><th>Candidat</th><th>Filière</th><th>Message</th><th>CV</th><th>Statut</th></tr></thead>
              <tbody>
                {visibles.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        <Avatar nom={nomDe(c)} classe="avatar-sm" />
                        <div>
                          <div className="cell-title">{nomDe(c)}</div>
                          <div className="cell-sub">{c.profil_etudiant?.profiles?.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>{c.profil_etudiant?.filiere}<div className="cell-sub">{c.profil_etudiant?.niveau}</div></td>
                    <td className="message-cell">{c.message ? c.message : <span className="text-muted">Aucun message</span>}</td>
                    <td>
                      <button type="button" className="link-cv btn btn-link p-0" onClick={() => ouvrirCv(c.cv_fichier, notifier)}>
                        <Icon name="file" size={16} /> Voir
                      </button>
                    </td>
                    <td>
                      <select
                        className={`form-select form-select-sm statut-select${enregistrement === c.id ? ' is-saving' : ''}`}
                        data-statut={c.statut}
                        value={c.statut}
                        onChange={(e) => changerStatut(c, e.target.value)}
                        disabled={enregistrement === c.id}
                        aria-label={`Statut de la candidature de ${nomDe(c)}`}
                      >
                        {Object.entries(STATUTS).map(([cle, libelle]) => <option key={cle} value={cle}>{libelle}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {visibles.length === 0 && <div className="empty border-0"><p className="mb-0">Aucun candidat ne correspond à ce filtre.</p></div>}
        </div>
      )}
    </Page>
  );
}
