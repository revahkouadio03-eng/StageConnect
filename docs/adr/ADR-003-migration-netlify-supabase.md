# ADR-003 : Version Netlify (React + Vite + Supabase)

**Statut :** Accepté (branche `version-netlify`, la branche `main` reste la version PHP)

## Contexte
La version PHP/MySQL ne peut pas être hébergée sur Netlify (hébergeur de sites statiques et de fonctions).
Il faut conserver les mêmes écrans, les mêmes rôles et les mêmes fonctionnalités.

## Décision
| Avant (PHP) | Maintenant |
|---|---|
| Pages PHP rendues par le serveur | React 18 + React Router, compilé par Vite, hébergé sur Netlify |
| MySQL + PDO | Postgres (Supabase) interrogé avec `supabase-js` |
| `password_hash` + sessions PHP | Supabase Auth (e-mail + mot de passe, jeton JWT) |
| Contrôles de rôle dans chaque page | **Row Level Security** sur toutes les tables + droits de colonnes |
| Fichiers dans `uploads/cv`, servis par `cv.php` | Bucket Storage **privé** `cv` + URL signées de 2 minutes |
| Jeton CSRF | Inutile : pas de cookie de session envoyé automatiquement, les requêtes portent un jeton |

## Sécurité
- Le front-end ne contient que l'URL du projet et la clé **anon** (publique par conception).
- La clé **service_role** n'est utilisée que par `npm run seed` sur l'ordinateur du développeur.
- Le rôle `admin` ne peut pas être demandé à l'inscription : il vient des `app_metadata`, modifiables seulement côté serveur.
- Une entreprise ne peut modifier que le **statut** d'une candidature (droit `UPDATE` limité à cette colonne).

## Conséquences
- Plus de serveur à maintenir ; la base, l'authentification et le stockage sont gérés par Supabase.
- Les statistiques de l'administrateur sont calculées avec des comptages autorisés par la RLS.
- La recherche en direct interroge directement la base depuis le navigateur.
