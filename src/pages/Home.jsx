import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { MODES, aujourdhui, delai, estRecente, formatDate, listeCompetences, nettoyerRecherche, tronquer } from '../lib/format.js';
import Icon from '../components/Icon.jsx';
import Avatar from '../components/Avatar.jsx';
import useTitre from '../components/useTitre.js';
import { useToast } from '../context/ToastContext.jsx';

function CarteOffre({ offre, index }) {
  const d = delai(offre.date_limite);
  return (
    <article className="offre-card" style={{ '--i': index }}>
      {estRecente(offre.cree_le) && <span className="badge-new">Nouveau</span>}
      <div className="offre-card-head">
        <Avatar nom={offre.entreprise?.nom} />
        <div>
          <h3><Link to={`/offre/${offre.id}`}>{offre.titre}</Link></h3>
          <div className="offre-sub">
            <span>{offre.entreprise?.nom}</span>
            <span><Icon name="pin" size={14} />{offre.lieu}</span>
          </div>
        </div>
      </div>
      <p className="offre-desc">{tronquer(offre.description, 115)}</p>
      <div className="tags">
        <span className="tag tag-mode">{MODES[offre.mode]}</span>
        <span className="tag">{offre.duree_mois} mois</span>
        {listeCompetences(offre.competences, 3).map((c) => <span className="tag" key={c}>{c}</span>)}
      </div>
      <div className="offre-foot">
        <span className={`delai${d.urgent ? ' is-urgent' : ''}`} title={`Date limite : ${formatDate(offre.date_limite)}`}>
          <Icon name="clock" size={15} />{d.texte}
        </span>
        <span className="voir">Voir l'offre <Icon name="arrow" size={15} /></span>
      </div>
    </article>
  );
}

export default function Home() {
  useTitre('Offres de stage');
  const notifier = useToast();
  const [params, setParams] = useSearchParams();
  const majUrl = useRef(setParams);
  majUrl.current = setParams;

  // Valeurs des champs (la recherche part 250 ms après la dernière frappe)
  const [q, setQ] = useState(params.get('q') ?? '');
  const [lieu, setLieu] = useState(params.get('lieu') ?? '');
  const [mode, setMode] = useState(MODES[params.get('mode')] ? params.get('mode') : '');
  const [duree, setDuree] = useState(params.get('duree') ?? '');

  const [offres, setOffres] = useState(null);
  const [enCours, setEnCours] = useState(true);
  const requete = useRef(0);

  const charger = useCallback(
    async (filtres) => {
      const id = ++requete.current;
      setEnCours(true);
      let req = supabase
        .from('offre')
        .select('*, entreprise(nom)')
        .eq('statut', 'active')
        .gte('date_limite', aujourdhui())
        .order('cree_le', { ascending: false });

      const mot = nettoyerRecherche(filtres.q);
      if (mot) req = req.or(`titre.ilike.%${mot}%,description.ilike.%${mot}%,competences.ilike.%${mot}%`);
      const ville = nettoyerRecherche(filtres.lieu);
      if (ville) req = req.ilike('lieu', `%${ville}%`);
      if (MODES[filtres.mode]) req = req.eq('mode', filtres.mode);
      if (Number(filtres.duree) > 0) req = req.lte('duree_mois', Number(filtres.duree));

      const { data, error } = await req;
      if (id !== requete.current) return; // une recherche plus récente est partie entre-temps
      if (error) {
        notifier('Impossible de charger les offres. Vérifie ta connexion.', 'danger');
      } else {
        setOffres(data);
      }
      setEnCours(false);
    },
    [notifier],
  );

  // Recherche en direct + adresse mise à jour (liens partageables)
  useEffect(() => {
    const minuteur = setTimeout(() => {
      const p = {};
      if (q.trim()) p.q = q.trim();
      if (lieu.trim()) p.lieu = lieu.trim();
      if (mode) p.mode = mode;
      if (duree) p.duree = duree;
      majUrl.current(p, { replace: true });
      charger({ q, lieu, mode, duree });
    }, 250);
    return () => clearTimeout(minuteur);
  }, [q, lieu, mode, duree, charger]);

  const reinitialiser = (e) => {
    e.preventDefault();
    setQ('');
    setLieu('');
    setMode('');
    setDuree('');
  };

  const nb = offres?.length ?? 0;
  const libelle = offres === null ? '' : nb === 0 ? 'Aucune offre' : `${nb} offre${nb > 1 ? 's' : ''}`;

  return (
    <>
      <section className="hero" aria-labelledby="titre-accueil">
        <div className="container">
          <h1 id="titre-accueil">Trouve ton stage, suis chaque étape.</h1>
          <p className="hero-lead">Cherche une offre, postule avec ton CV et vois où en est ta candidature, au même endroit.</p>

          <form role="search" onSubmit={(e) => e.preventDefault()}>
            <div className="search-bar">
              <Icon name="search" size={22} />
              <input
                type="text"
                name="q"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Poste ou compétence…"
                autoComplete="off"
                aria-label="Mot-clé ou compétence"
              />
              <button className="btn btn-accent btn-icon" type="submit">
                <span className="btn-label">Rechercher</span><Icon name="arrow" size={18} />
              </button>
            </div>
            <div className="filter-row">
              <div className="chips" role="radiogroup" aria-label="Mode de stage">
                {[['', 'Tous'], ...Object.entries(MODES)].map(([cle, texte]) => (
                  <Fragment key={cle || 'tous'}>
                    <input
                      className="chip-input"
                      type="radio"
                      name="mode"
                      id={`mode-${cle || 'tous'}`}
                      value={cle}
                      checked={mode === cle}
                      onChange={() => setMode(cle)}
                    />
                    <label className="chip" htmlFor={`mode-${cle || 'tous'}`}>{texte}</label>
                  </Fragment>
                ))}
              </div>
              <label className="field-inline"><Icon name="pin" size={16} />
                <input type="text" name="lieu" value={lieu} onChange={(e) => setLieu(e.target.value)} placeholder="Ville" autoComplete="off" aria-label="Ville" />
              </label>
              <label className="field-inline">Durée
                <select name="duree" value={duree} onChange={(e) => setDuree(e.target.value)} aria-label="Durée maximale en mois">
                  <option value="">Toutes</option>
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((d) => (
                    <option key={d} value={d}>Jusqu'à {d} mois</option>
                  ))}
                </select>
              </label>
            </div>
          </form>
        </div>
      </section>

      <div className="container pb-5">
        <div className="results-head">
          <h2>Offres de stage</h2>
          <span className="count" aria-live="polite">{libelle}</span>
        </div>
        <div id="resultats" className={enCours ? 'is-loading' : ''} aria-busy={enCours}>
          {offres !== null && nb === 0 && (
            <div className="empty">
              <div className="empty-icon"><Icon name="search" size={28} /></div>
              <h3>Aucune offre ne correspond</h3>
              <p>Essaie un autre mot-clé, une autre ville, ou retire un filtre.</p>
              <a className="btn btn-primary" href="/" onClick={reinitialiser}>Voir toutes les offres</a>
            </div>
          )}
          {nb > 0 && (
            <div className="offres-grid">
              {offres.map((o, i) => <CarteOffre key={o.id} offre={o} index={i} />)}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
