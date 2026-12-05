import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { MODES, delai, estOuverte, formatDate } from '../lib/format.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useConfirm } from '../context/ConfirmContext.jsx';
import { Page } from '../components/Layout.jsx';
import Icon from '../components/Icon.jsx';
import CountUp from '../components/CountUp.jsx';
import { ChargementBloc, ErreurBloc, Vide } from '../components/Etats.jsx';
import useTitre from '../components/useTitre.js';

export default function CompanyDashboard() {
  useTitre('Mes offres');
  const { utilisateur } = useAuth();
  const notifier = useToast();
  const confirmer = useConfirm();
  const [offres, setOffres] = useState(null);
  const [erreur, setErreur] = useState(false);

  const charger = useCallback(async () => {
    setErreur(false);
    const { data, error } = await supabase
      .from('offre')
      .select('*, candidature(count)')
      .eq('id_entreprise', utilisateur.id)
      .order('cree_le', { ascending: false });
    if (error) setErreur(true);
    else setOffres(data);
  }, [utilisateur.id]);

  useEffect(() => {
    charger();
  }, [charger]);

  const cloturer = async (offre) => {
    const ok = await confirmer({
      titre: 'Clôturer cette offre ?',
      texte: 'Les étudiants ne pourront plus postuler. Les candidatures déjà reçues restent consultables.',
      bouton: 'Clôturer',
    });
    if (!ok) return;
    const { data, error } = await supabase
      .from('offre')
      .update({ statut: 'cloturee' })
      .eq('id', offre.id)
      .select('id');
    if (error || !data?.length) {
      notifier("L'offre n'a pas pu être clôturée.", 'danger');
      return;
    }
    notifier('Offre clôturée.');
    charger();
  };

  if (erreur) return <Page><ErreurBloc onRetry={charger} /></Page>;
  if (offres === null) return <Page><ChargementBloc /></Page>;

  const nbCandidatures = (o) => o.candidature?.[0]?.count ?? 0;
  const actives = offres.filter(estOuverte).length;
  const total = offres.reduce((s, o) => s + nbCandidatures(o), 0);

  return (
    <Page>
      <div className="page-head">
        <div>
          <h1>Mes offres</h1>
          <p>Publie, modifie et suis les candidatures reçues.</p>
        </div>
        <Link className="btn btn-accent btn-icon" to="/company/offre/nouvelle"><Icon name="plus" size={16} /> Publier une offre</Link>
      </div>

      {offres.length === 0 ? (
        <Vide
          icone="briefcase"
          titre="Publie ta première offre"
          texte="Décris le stage en quelques lignes : les étudiants pourront postuler dès aujourd'hui."
          lien="/company/offre/nouvelle"
          libelleLien="Publier une offre"
        />
      ) : (
        <>
          <div className="stats">
            <div className="stat"><span className="stat-value"><CountUp valeur={actives} /></span><span className="stat-label">Offres actives</span></div>
            <div className="stat"><span className="stat-value"><CountUp valeur={total} /></span><span className="stat-label">Candidatures reçues</span></div>
            <div className="stat"><span className="stat-value"><CountUp valeur={offres.length - actives} /></span><span className="stat-label">Clôturées ou expirées</span></div>
          </div>

          <div className="table-card">
            <div className="table-responsive">
              <table className="table sc-table align-middle">
                <thead>
                  <tr><th>Offre</th><th>Date limite</th><th>Statut</th><th className="text-center">Candidatures</th><th /></tr>
                </thead>
                <tbody>
                  {offres.map((o) => {
                    const ouverte = estOuverte(o);
                    const d = delai(o.date_limite);
                    return (
                      <tr key={o.id}>
                        <td>
                          <div className="cell-title">{o.titre}</div>
                          <div className="cell-sub">{o.lieu} · {MODES[o.mode]} · {o.duree_mois} mois</div>
                        </td>
                        <td>
                          {formatDate(o.date_limite)}
                          {ouverte && <div className={`cell-sub${d.urgent ? ' text-warning-emphasis fw-semibold' : ''}`}>{d.texte}</div>}
                        </td>
                        <td>
                          {ouverte ? (
                            <span className="statut statut-active">Active</span>
                          ) : (
                            <span className="statut statut-cloturee">{o.statut === 'active' ? 'Expirée' : 'Clôturée'}</span>
                          )}
                        </td>
                        <td className="text-center fw-bold">{nbCandidatures(o)}</td>
                        <td>
                          <div className="row-actions">
                            <Link className="btn btn-sm btn-primary btn-icon" to={`/company/offre/${o.id}/candidatures`}><Icon name="users" size={15} /> Candidatures</Link>
                            <Link className="btn btn-sm btn-outline-ink btn-icon" to={`/company/offre/${o.id}/modifier`}><Icon name="edit" size={15} /> Modifier</Link>
                            {ouverte && (
                              <button type="button" className="btn btn-sm btn-outline-ink" onClick={() => cloturer(o)}>Clôturer</button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </Page>
  );
}
