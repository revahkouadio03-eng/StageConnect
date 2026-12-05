// Données de démonstration pour StageConnect.
//
// Ce script s'exécute UNIQUEMENT sur ton ordinateur. Il utilise la clé « service_role »
// (qui contourne la RLS) : elle ne doit jamais être mise dans le front-end, dans Netlify
// ni dans GitHub. Elle se lit dans le fichier .env.seed (ignoré par git).
//
// Usage :  npm run seed
// Le script peut être relancé : il ne crée pas de doublons.

import { createClient } from '@supabase/supabase-js';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ici = dirname(fileURLToPath(import.meta.url));
const url = process.env.SUPABASE_URL;
const cle = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !cle) {
  console.error('SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont obligatoires (fichier .env.seed).');
  process.exit(1);
}

const admin = createClient(url, cle, { auth: { autoRefreshToken: false, persistSession: false } });

const MOT_DE_PASSE_DEMO = 'Demo1234';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@stageconnect.ci';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'MotDePasse123';

const COMPTES = [
  { cle: 'admin', nom: 'Administrateur', email: ADMIN_EMAIL, password: ADMIN_PASSWORD, role: 'admin' },
  { cle: 'ivoire', nom: 'Ivoire Digital', email: 'ivoire.digital@demo.ci', role: 'entreprise', secteur: 'Numérique', ville: 'Abidjan', description: 'Studio de développement web et mobile qui accompagne les PME ivoiriennes.' },
  { cle: 'agriplus', nom: 'AgriPlus CI', email: 'agriplus@demo.ci', role: 'entreprise', secteur: 'Agro-industrie', ville: 'Bouaké', description: 'Coopérative agro-industrielle en pleine modernisation de ses outils de gestion.' },
  { cle: 'finansud', nom: 'FinanSud', email: 'finansud@demo.ci', role: 'entreprise', secteur: 'Finance', ville: 'Abidjan', description: 'Société de microfinance présente dans plusieurs régions du pays.' },
  { cle: 'aya', nom: 'Aya Kouassi', email: 'aya.kouassi@demo.ci', role: 'etudiant', filiere: 'MIAGE', niveau: 'Licence 2', ville: 'Abidjan' },
  { cle: 'moussa', nom: 'Moussa Traoré', email: 'moussa.traore@demo.ci', role: 'etudiant', filiere: 'Informatique', niveau: 'Licence 3', ville: 'Abidjan' },
  { cle: 'fatou', nom: 'Fatou Koné', email: 'fatou.kone@demo.ci', role: 'etudiant', filiere: 'Gestion', niveau: 'Master 1', ville: 'Yamoussoukro' },
  { cle: 'serge', nom: 'Serge Yao', email: 'serge.yao@demo.ci', role: 'etudiant', filiere: 'MIAGE', niveau: 'Licence 2', ville: 'Bouaké' },
  { cle: 'awa', nom: 'Awa Bamba', email: 'awa.bamba@demo.ci', role: 'etudiant', filiere: 'Réseaux et télécoms', niveau: 'Licence 3', ville: 'Abidjan' },
];

const jour = (decalage) => {
  const d = new Date();
  d.setDate(d.getDate() + decalage);
  return d.toISOString().slice(0, 10);
};
const il_y_a = (jours, heures = 0) => new Date(Date.now() - (jours * 24 + heures) * 3600 * 1000).toISOString();

const OFFRES = [
  { cle: 1, ent: 'ivoire', titre: 'Stagiaire développeur web PHP', description: "Participation au développement d'une application de gestion en PHP et MySQL, sous la supervision d'un développeur senior. Corrections de bugs, nouvelles fonctionnalités et tests.", lieu: 'Abidjan', mode: 'hybride', duree_mois: 3, competences: 'PHP, MySQL, Bootstrap', date_limite: jour(30), statut: 'active', cree_le: il_y_a(5) },
  { cle: 2, ent: 'ivoire', titre: 'Stage UX/UI design mobile', description: "Conception de maquettes pour une application mobile de paiement : wireframes, prototypes Figma et tests utilisateurs.", lieu: 'Abidjan', mode: 'sur_site', duree_mois: 4, competences: 'Figma, UX, Prototypage', date_limite: jour(20), statut: 'active', cree_le: il_y_a(4) },
  { cle: 3, ent: 'ivoire', titre: 'Stage développeur JavaScript', description: "Développement d'interfaces dynamiques et d'appels API pour un tableau de bord client.", lieu: 'Abidjan', mode: 'distance', duree_mois: 6, competences: 'JavaScript, HTML, CSS, API', date_limite: jour(45), statut: 'active', cree_le: il_y_a(3) },
  { cle: 4, ent: 'agriplus', titre: 'Assistant en gestion des stocks', description: "Mise en place d'un suivi informatisé des stocks de l'entrepôt : saisie, tableaux Excel, rapports hebdomadaires.", lieu: 'Bouaké', mode: 'sur_site', duree_mois: 2, competences: 'Excel, Gestion de stock, Rigueur', date_limite: jour(15), statut: 'active', cree_le: il_y_a(2) },
  { cle: 5, ent: 'agriplus', titre: 'Stage administrateur réseau', description: "Maintenance du réseau local, installation de postes et sécurisation du Wi-Fi des bureaux.", lieu: 'Bouaké', mode: 'sur_site', duree_mois: 3, competences: 'Réseau, Windows Server, Cisco', date_limite: jour(25), statut: 'active', cree_le: il_y_a(2) },
  { cle: 6, ent: 'finansud', titre: 'Stage analyste de données', description: "Nettoyage de données clients et production d'indicateurs de suivi pour la direction.", lieu: 'Abidjan', mode: 'hybride', duree_mois: 5, competences: 'SQL, Excel, Power BI', date_limite: jour(40), statut: 'active', cree_le: il_y_a(1) },
  { cle: 7, ent: 'finansud', titre: 'Stage comptabilité (offre clôturée)', description: "Aide à la saisie comptable et au rapprochement bancaire. Le poste est pourvu.", lieu: 'Abidjan', mode: 'sur_site', duree_mois: 3, competences: 'Comptabilité, Excel', date_limite: jour(10), statut: 'cloturee', cree_le: il_y_a(10) },
  { cle: 8, ent: 'ivoire', titre: 'Stage testeur logiciel (date dépassée)', description: "Rédaction de scénarios de test et recette fonctionnelle. La date limite est passée : l'offre n'apparaît plus dans la liste publique.", lieu: 'Abidjan', mode: 'sur_site', duree_mois: 2, competences: 'Tests, Rigueur', date_limite: jour(-3), statut: 'active', cree_le: il_y_a(20) },
];

const CANDIDATURES = [
  { offre: 1, etu: 'aya', cv: 'demo_cv_aya.pdf', message: "Bonjour, je suis motivée par ce stage et j'ai déjà réalisé un projet PHP en cours.", statut: 'en_cours', cree_le: il_y_a(4) },
  { offre: 1, etu: 'moussa', cv: 'demo_cv_moussa.pdf', message: 'Passionné de développement web, disponible dès le mois prochain.', statut: 'acceptee', cree_le: il_y_a(4) },
  { offre: 1, etu: 'serge', cv: 'demo_cv_serge.pdf', message: 'Je souhaite approfondir PHP et MySQL en entreprise.', statut: 'envoyee', cree_le: il_y_a(2) },
  { offre: 2, etu: 'aya', cv: 'demo_cv_aya.pdf', message: "Intéressée par le design d'interfaces.", statut: 'refusee', cree_le: il_y_a(3) },
  { offre: 3, etu: 'moussa', cv: 'demo_cv_moussa.pdf', message: 'Je maîtrise JavaScript et peux travailler à distance.', statut: 'envoyee', cree_le: il_y_a(1) },
  { offre: 4, etu: 'fatou', cv: 'demo_cv_fatou.pdf', message: "Étudiante en gestion, à l'aise avec Excel.", statut: 'en_cours', cree_le: il_y_a(1) },
  { offre: 5, etu: 'awa', cv: 'demo_cv_awa.pdf', message: 'Formation en réseaux et télécoms, je cherche un stage pratique.', statut: 'envoyee', cree_le: il_y_a(1) },
  { offre: 6, etu: 'fatou', cv: 'demo_cv_fatou.pdf', message: 'Je souhaite me spécialiser en analyse de données.', statut: 'envoyee', cree_le: il_y_a(0, 12) },
];

async function trouverUtilisateur(email) {
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 100 });
    if (error) throw error;
    const trouve = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (trouve) return trouve;
    if (data.users.length < 100) break;
  }
  return null;
}

async function creerCompte(c) {
  const existant = await trouverUtilisateur(c.email);
  if (existant) return existant.id;
  const { data, error } = await admin.auth.admin.createUser({
    email: c.email,
    password: c.password || MOT_DE_PASSE_DEMO,
    email_confirm: true,
    user_metadata: { nom: c.nom, role: c.role === 'admin' ? 'etudiant' : c.role, filiere: c.filiere, niveau: c.niveau, ville: c.ville, secteur: c.secteur, description: c.description },
    // app_metadata : seul le serveur (clé service_role) peut la modifier. C'est elle qui donne le rôle admin.
    app_metadata: c.role === 'admin' ? { role: 'admin' } : {},
  });
  if (error) throw new Error(`${c.email} : ${error.message}`);
  return data.user.id;
}

const ids = {};
console.log('Comptes…');
for (const c of COMPTES) {
  ids[c.cle] = await creerCompte(c);
  console.log(`  ${c.role.padEnd(10)} ${c.email}`);
}

console.log('Offres…');
const idOffre = {};
for (const o of OFFRES) {
  const { cle, ent, ...champs } = o;
  const ligne = { ...champs, id_entreprise: ids[ent] };
  const { data: existante, error: e1 } = await admin.from('offre').select('id').eq('id_entreprise', ids[ent]).eq('titre', o.titre).maybeSingle();
  if (e1) throw e1;
  if (existante) { idOffre[cle] = existante.id; continue; }
  const { data, error } = await admin.from('offre').insert(ligne).select('id').single();
  if (error) throw error;
  idOffre[cle] = data.id;
}

console.log('CV et candidatures…');
for (const c of CANDIDATURES) {
  const fichier = join(ici, 'demo-cv', c.cv);
  if (!existsSync(fichier)) { console.warn(`  CV manquant : ${c.cv}`); continue; }
  const chemin = `${ids[c.etu]}/${c.cv}`;
  const { error: eUp } = await admin.storage.from('cv').upload(chemin, readFileSync(fichier), { contentType: 'application/pdf', upsert: true });
  if (eUp) throw eUp;
  const { error } = await admin.from('candidature').upsert(
    { id_offre: idOffre[c.offre], id_etudiant: ids[c.etu], cv_fichier: chemin, message: c.message, statut: c.statut, cree_le: c.cree_le },
    { onConflict: 'id_offre,id_etudiant', ignoreDuplicates: true },
  );
  if (error) throw error;
}

console.log('\nTerminé.');
console.log(`Admin : ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
console.log(`Autres comptes : mot de passe ${MOT_DE_PASSE_DEMO}`);
console.log('Pense à changer le mot de passe admin avant une vraie mise en ligne.');
