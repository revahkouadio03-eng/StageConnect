-- Vérifications à lancer dans Supabase > SQL Editor après 001_schema.sql

-- 1. La RLS doit être activée (rowsecurity = true) sur les 5 tables
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;

-- 2. Liste des politiques (qui a le droit de faire quoi)
select tablename, policyname, cmd, roles
from pg_policies
where schemaname in ('public', 'storage')
order by schemaname, tablename, cmd, policyname;

-- 3. Le bucket des CV doit être privé (public = false), PDF, 2 097 152 octets
select id, public, file_size_limit, allowed_mime_types
from storage.buckets
where id = 'cv';

-- 4. Compte administrateur : doit afficher role = admin
select email, role from public.profiles where role = 'admin';
