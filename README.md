# StageConnect : version Netlify

Plateforme de recherche et de suivi de stages. Même fonctionnalités, mêmes rôles et mêmes écrans
que la version PHP, réécrits avec **React (Vite)** et **Supabase** (base de données, authentification, stockage des CV).
Hébergement : **Netlify**.

> Cette version vit sur la branche `version-netlify`. La branche `main` (PHP) n'est pas modifiée.

## Ce que fait l'application

- **Étudiant** : cherche des offres (recherche en direct, filtres), postule avec un CV en PDF, suit chaque candidature.
- **Entreprise** : publie, modifie et clôture ses offres, consulte les candidatures et les CV, change les statuts.
- **Admin** : voit les statistiques et supprime les offres inadaptées (avec leurs CV).
- Mode sombre, animations, accessibilité (clavier, `prefers-reduced-motion`).

## Sécurité en bref

- **RLS activée sur les 5 tables** (`profiles`, `profil_etudiant`, `entreprise`, `offre`, `candidature`) et sur le stockage.
- Le front-end n'a que l'URL Supabase et la clé **anon** (publique par conception : c'est la RLS qui protège les données).
- La clé **service_role** n'est **jamais** dans le code, dans Netlify ni dans GitHub : elle sert seulement à `npm run seed`, sur ton ordinateur, via un fichier `.env.seed` ignoré par git.
- Le rôle `admin` ne peut pas être choisi à l'inscription.
- Les CV sont dans un bucket **privé** ; ils s'ouvrent avec une URL signée valable 2 minutes, uniquement pour l'étudiant concerné, l'entreprise destinataire et l'admin.

## Installation, étape par étape

### 1. Créer le projet Supabase (gratuit)

1. Va sur https://supabase.com, crée un compte puis **New project** (choisis un mot de passe de base de données et garde-le).
2. Attends 1 à 2 minutes que le projet soit prêt.

### 2. Créer les tables, la sécurité et le stockage

1. Dans Supabase, menu **SQL Editor** > **New query**.
2. Ouvre le fichier `supabase/migrations/001_schema.sql`, copie tout son contenu, colle-le, clique **Run**.
   Message attendu : « Success. No rows returned ».
3. (Conseillé) Colle ensuite `supabase/verifications.sql` et lance-le : les 5 tables doivent afficher `rowsecurity = true`
   et le bucket `cv` doit être `public = false`.

### 3. Régler l'authentification

Menu **Authentication** :
- **Providers > Email** : pour une démo, désactive **Confirm email** (sinon chaque nouveau compte doit cliquer un lien reçu par message ; l'application gère les deux cas).
- **Providers > Email > Minimum password length** : mets 8 (l'application exige déjà 8 caractères).
- **URL Configuration** : une fois le site en ligne, mets l'adresse Netlify (`https://ton-site.netlify.app`) dans **Site URL** et dans **Redirect URLs**.

### 4. Récupérer les clés

Menu **Project Settings > API** :
- **Project URL** (`https://xxxx.supabase.co`) et clé **anon public** : pour le front-end.
- Clé **service_role** : pour le script de démo uniquement. **Ne la copie nulle part d'autre.**

### 5. Lancer l'application chez toi

Prérequis : Node.js 20 ou plus (https://nodejs.org). Dans un terminal, dans le dossier du projet :

```bash
npm install
cp .env.example .env        # sous Windows : copy .env.example .env
```

Ouvre `.env` et remplis :

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=la clé anon public
```

### 6. Charger les données de démonstration (facultatif)

```bash
cp .env.seed.example .env.seed     # sous Windows : copy .env.seed.example .env.seed
```

Ouvre `.env.seed`, colle l'URL et la clé **service_role**, puis :

```bash
npm run seed
```

Comptes créés :

| Rôle | Email | Mot de passe |
|---|---|---|
| Admin | admin@stageconnect.ci | MotDePasse123 |
| Entreprises | ivoire.digital@demo.ci, agriplus@demo.ci, finansud@demo.ci | Demo1234 |
| Étudiants | aya.kouassi@demo.ci, moussa.traore@demo.ci, fatou.kone@demo.ci, serge.yao@demo.ci, awa.bamba@demo.ci | Demo1234 |

Le script peut être relancé sans créer de doublons. Change le mot de passe admin (variable `ADMIN_PASSWORD` dans `.env.seed`) avant une vraie mise en ligne.

Sans données de démo : inscris-toi depuis le site. Pour créer un admin à la main, relance `npm run seed` avec ton propre `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

### 7. Démarrer

```bash
npm run dev
```

Ouvre http://localhost:5173

## Mettre le projet sur la branche `version-netlify`

La branche `main` (version PHP) ne doit pas être touchée.

```bash
git checkout main
git pull
git checkout -b version-netlify
```

Supprime les anciens fichiers du projet (sauf le dossier caché `.git`), copie à la place le contenu de ce dossier, puis :

```bash
git add -A
git status          # vérifie qu'aucun fichier .env ni .env.seed n'apparaît
git commit -m "Version Netlify : React, Vite, Supabase"
git push -u origin version-netlify
```

Les fichiers `.env` et `.env.seed` sont déjà dans `.gitignore` : ils ne partent pas sur GitHub.

## Déployer sur Netlify

1. https://app.netlify.com > **Add new site** > **Import an existing project** > GitHub > ton dépôt.
2. **Branch to deploy** : `version-netlify`.
3. Build command : `npm run build`, Publish directory : `dist` (déjà dans `netlify.toml`).
4. **Site configuration > Environment variables** : ajoute `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY`. **N'ajoute pas la clé service_role.**
5. **Deploy**. Puis reporte l'adresse du site dans Supabase (étape 3, *URL Configuration*).

Les adresses comme `/company` ou `/offre/3` fonctionnent grâce à la règle de redirection de `netlify.toml`.

## Contrôle rapide après déploiement

1. Visiteur : l'accueil affiche les offres, la recherche réagit pendant la frappe.
2. Étudiant : postuler à une offre avec un PDF, puis voir la candidature dans « Mes candidatures » et ouvrir son CV.
3. Entreprise : changer un statut, voir le statut changer côté étudiant.
4. Admin : supprimer une offre et vérifier que ses candidatures disparaissent.
5. Sécurité : connecté en étudiant, ouvrir `/admin` doit afficher « Accès refusé ».

## Structure

```
src/
  lib/          supabase.js (client), format.js (dates, libellés), cv.js (URL signées, contrôle des PDF)
  context/      AuthContext (session et rôle), ToastContext (notifications), ConfirmContext (confirmation)
  components/   Navbar, Layout, RequireRole (protection par rôle), Dropzone, PasswordField...
  pages/        Home, OffreDetail, Login, Register, StudentCandidatures,
                CompanyDashboard, OffreForm, CompanyCandidatures, AdminDashboard
  styles/       style.css (charte forêt / soleil, mode sombre)
supabase/       001_schema.sql (tables, RLS, stockage), verifications.sql
scripts/        seed-demo.mjs et CV de démonstration
docs/           cadrage, kick-off, onboarding, ADR (dont ADR-003 : cette migration)
```

## Correspondance avec la version PHP

| Écran PHP | Route React |
|---|---|
| `/index.php` | `/` |
| `/offre.php?id=3` | `/offre/3` |
| `/login.php`, `/register.php` | `/login`, `/register` |
| `/student/candidatures.php` | `/student/candidatures` |
| `/company/dashboard.php` | `/company` |
| `/company/offre_form.php` | `/company/offre/nouvelle` et `/company/offre/3/modifier` |
| `/company/candidatures.php?offre=3` | `/company/offre/3/candidatures` |
| `/admin/dashboard.php` | `/admin` |
| `/cv.php?id=…` | URL signée Supabase Storage |

## Limites connues

- Le type du CV est vérifié dans le navigateur (extension, taille, début du fichier `%PDF-`) et par le bucket (type MIME déclaré, 2 Mo). Supabase ne contrôle pas le contenu réel du fichier côté serveur.
- Les e-mails de confirmation de compte, s'ils sont activés, sont soumis aux limites d'envoi du plan gratuit de Supabase.
- Ce code a été écrit sans pouvoir lancer `npm install` ni compiler dans l'environnement de rédaction : lance `npm run build` chez toi pour vérifier avant de déployer.
