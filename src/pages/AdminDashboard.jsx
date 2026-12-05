import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { estOuverte, formatDate } from '../lib/format.js';
import { useToast } from '../context/ToastContext.jsx';
import { useConfirm } from '../context/ConfirmContext.jsx';
import { Page } from '../components/Layout.jsx';
import Icon from '../components/Icon.jsx';
import Avatar from '../components/Avatar.jsx';
import CountUp from '../components/CountUp.jsx';
import { ChargementBloc, ErreurBloc } from '../components/Etats.jsx';
import useTitre from '../components/useTitre.js';

const compter = (table, filtre) => {
  let req = supabase.from(table).select('*', { count: 'exact', head: true });
  if (filtre) req = req.eq(filtre[0], filtre[1]);
  return req;
};

export default function AdminDashboard() {
  useTitre('Administration');
  const notifier = useToast();
  const confirmer = useConfirm();
  const [stats, setStats] = useState(null);
  const [offres, setOffres] = useState([]);
  const [erreur, setErreur] = useState(false);
  const [filtre, setFiltre] = useState('');

  const charger = useCallback(async () => {
    setErreur(false);
    const [etu, ent, off, cand, liste] = await Promise.all([
      compter('profiles', ['role', 'etudiant']),
      compter('profiles', ['role', 'entreprise']),
      compter('offre'),
      compter('candidature'),
      supabase.from('offre').select('*, entreprise(nom)').order('cree_le', { ascending: false }),
    ]);
    if ([etu, ent, off, cand, liste].some((r) => r.error)) return setErreur(true);
    setStats({ Étudiants: etu.count, Entreprises: ent.count, Offres: off.count, Candidatures: cand.count });
    setOffres(liste.data);
    return undefined;
  }, []);

  useEffect(() => {
    charger();
  }, [charger]);

  const supprimer = async (offre) => {
    const ok = await confirmer({
      titre: 'Supprimer cette offre ?',
      texte: `L'offre « ${offre.titre} », ses candidatures et leurs CV seront supprimés définitivement.`,
      bouton: 'Supprimer',
    });
    if (!ok) return;

    // On note les CV avant la suppression : les candidatures partent avec l'offre (ON DELETE CASCADE).
    const { data: cvs } = await supabase.from('candidature').select('cv_fichier').eq('id_offre', offre.id);
    const { data, error } = await supabase.from('offre').delete().eq('id', offre.id).select('id');
    if (error || !data?.length) {
      notifier("L'offre n'a pas pu être supprimée.", 'danger');
      return;
    }
    const chemins = (cvs ?? []).map((c) => c.cv_fichier);
    if (chemins.length) {
      const { error: e2 } = await supabase.storage.from('cv').remove(chemins);
      if (e2) notifier('Offre supprimée, mais certains CV n’ont pas pu être effacés.', 'warning');
      else notifier('Offre supprimée.');
    } else {
      notifier('Offre supprimée.');
    }
    charger();
  };

  if (erreur) return <Page><ErreurBloc onRetry={charger} /></Page>;
  if (stats === null) return <Page><ChargementBloc /></Page>;

  const q = filtre.trim().toLowerCase();
  const visibles = offres.filter((o) => !q || `${o.titre} ${o.entreprise?.nom ?? ''} ${o.lieu}`.toLowerCase().includes(q));

  return (
    <Page>
      <div className="page-head">
        <div>
          <h1>Administration</h1>
          <p>Vue d'ensemble de la plateforme et modération des offres.</p>
        </div>
      </div>

      <div className="stats">
        {Object.entries(stats).map(([libelle, valeur]) => (
          <div className="stat" key={libelle}>
            <span className="stat-value"><CountUp valeur={valeur} /></span>
            <span className="stat-label">{libelle}</span>
          </div>
        ))}
      </div>

      <div className="table-card">
        <div className="table-tools">
          <h2>Toutes les offres <span className="text-muted fw-normal">({offres.length})</span></h2>
          {offres.length > 0 && (
            <div className="table-search">
              <Icon name="search" size={16} />
              <input className="form-control" type="search" placeholder="Filtrer par titre ou entreprise…" aria-label="Filtrer les offres" value={filtre} onChange={(e) => setFiltre(e.target.value)} />
            </div>
          )}
        </div>
        {offres.length === 0 ? (
          <div className="empty border-0">
            <div className="empty-icon"><Icon name="inbox" size={28} /></div>
            <h3>Aucune offre pour le moment</h3>
            <p>Les offres publiées par les entreprises apparaîtront ici.</p>
          </div>
        ) : (
          <>
            <div className="table-responsive">
              <table className="table sc-table align-middle">
                <thead><tr><th>Offre</th><th>Entreprise</th><th>Statut</th><th /></tr></thead>
                <tbody>
                  {visibles.map((o) => (
                    <tr key={o.id}>
                      <td>
                        <Link className="cell-title text-decoration-none" to={`/offre/${o.id}`}>{o.titre}</Link>
                        <div className="cell-sub">{o.lieu} · limite le {formatDate(o.date_limite)}</div>
                      </td>
                      <td>
                        <div className="d-flex align-items-center gap-2"><Avatar nom={o.entreprise?.nom} classe="avatar-sm" />{o.entreprise?.nom}</div>
                      </td>
                      <td>
                        {estOuverte(o) ? (
                          <span className="statut statut-active">Active</span>
                        ) : (
                          <span className="statut statut-cloturee">{o.statut === 'active' ? 'Expirée' : 'Clôturée'}</span>
                        )}
                      </td>
                      <td>
                        <div className="row-actions">
                          <button type="button" className="btn btn-sm btn-soft-danger btn-icon" onClick={() => supprimer(o)}>
                            <Icon name="trash" size={15} /> Supprimer
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {visibles.length === 0 && <div className="empty border-0"><p className="mb-0">Aucune offre ne correspond à ce filtre.</p></div>}
          </>
        )}
      </div>
    </Page>
  );
}
