export const MODES = {
  sur_site: 'Sur site',
  hybride: 'Hybride',
  distance: 'À distance',
};

export const STATUTS = {
  envoyee: 'Envoyée',
  en_cours: "En cours d'examen",
  acceptee: 'Acceptée',
  refusee: 'Refusée',
};

/** Date du jour au format AAAA-MM-JJ (fuseau de l'utilisateur). */
export function aujourdhui() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function dateLocale(iso) {
  const [a, m, j] = String(iso).slice(0, 10).split('-').map(Number);
  return new Date(a, m - 1, j);
}

/** 2026-12-31 -> 31/12/2026 (sans décalage de fuseau) */
export function formatDate(iso) {
  const [a, m, j] = String(iso).slice(0, 10).split('-');
  return `${j}/${m}/${a}`;
}

/** Une offre accepte des candidatures si elle est active et que sa date limite n'est pas passée. */
export function estOuverte(offre) {
  return offre.statut === 'active' && String(offre.date_limite).slice(0, 10) >= aujourdhui();
}

/** Délai avant la date limite : { jours, texte, urgent } */
export function delai(dateLimite) {
  const debut = new Date();
  debut.setHours(0, 0, 0, 0);
  const jours = Math.round((dateLocale(dateLimite) - debut) / 86400000);
  if (jours < 0) return { jours, texte: 'Terminée', urgent: false };
  if (jours === 0) return { jours, texte: 'Dernier jour', urgent: true };
  if (jours === 1) return { jours, texte: 'Demain', urgent: true };
  return { jours, texte: `Encore ${jours} jours`, urgent: jours <= 7 };
}

/** Position dans le suivi : 1 = envoyée, 2 = en cours, 3 = décision. */
export function etapeCandidature(statut) {
  if (statut === 'en_cours') return 2;
  if (statut === 'acceptee' || statut === 'refusee') return 3;
  return 1;
}

export function listeCompetences(texte, max = 50) {
  return String(texte || '')
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean)
    .slice(0, max);
}

export function tronquer(texte, max) {
  const t = String(texte || '');
  return t.length > max ? t.slice(0, max).trimEnd() + '…' : t;
}

export function initiales(nom) {
  const mots = String(nom || '').trim().split(/\s+/).filter(Boolean).slice(0, 2);
  return mots.map((m) => m.charAt(0).toUpperCase()).join('') || '?';
}

/** Teinte stable (0-359) calculée à partir du nom. */
export function teinte(nom) {
  let h = 0;
  const s = String(nom || '');
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h % 360;
}

export function estRecente(dateIso, jours = 7) {
  return dateIso && Date.now() - new Date(dateIso).getTime() < jours * 86400000;
}

export function accueilPour(role) {
  if (role === 'entreprise') return '/company';
  if (role === 'admin') return '/admin';
  return '/';
}

/** Retire les caractères qui ont un sens dans un filtre PostgREST. */
export function nettoyerRecherche(texte) {
  return String(texte || '').replace(/[,()*%\\"]/g, ' ').trim();
}
