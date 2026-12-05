-- =============================================================================
-- StageConnect : schéma Supabase (Postgres) avec Row Level Security
-- À exécuter une seule fois : Supabase > SQL Editor > New query > coller > Run.
-- Le script peut être relancé : il supprime et recrée les objets de l'application.
-- =============================================================================

-- ---------- Nettoyage (relançable) ------------------------------------------
drop trigger if exists on_auth_user_created on auth.users;
drop table if exists public.candidature cascade;
drop table if exists public.offre cascade;
drop table if exists public.entreprise cascade;
drop table if exists public.profil_etudiant cascade;
drop table if exists public.profiles cascade;
drop function if exists public.handle_new_user() cascade;
drop function if exists public.app_role() cascade;
drop function if exists public.est_proprietaire_offre(bigint) cascade;
drop function if exists public.offre_ouverte(bigint) cascade;
drop function if exists public.entreprise_voit_etudiant(uuid) cascade;
drop function if exists public.cv_accessible_entreprise(text) cascade;
drop function if exists public.cv_orphelin(text) cascade;

-- ---------- Tables -----------------------------------------------------------
-- Les mots de passe sont gérés par Supabase Auth (auth.users). Cette table porte
-- le profil applicatif : nom, rôle, e-mail d'affichage.
create table public.profiles (
  id        uuid primary key references auth.users (id) on delete cascade,
  nom       text not null check (char_length(nom) between 1 and 100),
  email     text not null check (char_length(email) <= 150),
  role      text not null check (role in ('etudiant', 'entreprise', 'admin')),
  cree_le   timestamptz not null default now()
);

create table public.profil_etudiant (
  id_utilisateur uuid primary key references public.profiles (id) on delete cascade,
  filiere text check (char_length(filiere) <= 100),
  niveau  text check (char_length(niveau) <= 50),
  ville   text check (char_length(ville) <= 100)
);

create table public.entreprise (
  id_utilisateur uuid primary key references public.profiles (id) on delete cascade,
  nom         text not null,
  secteur     text check (char_length(secteur) <= 100),
  ville       text check (char_length(ville) <= 100),
  description text check (char_length(description) <= 1000)
);

create table public.offre (
  id            bigint generated always as identity primary key,
  id_entreprise uuid not null references public.entreprise (id_utilisateur) on delete cascade,
  titre         text not null check (char_length(titre) between 1 and 150),
  description   text not null check (char_length(description) between 1 and 3000),
  lieu          text not null check (char_length(lieu) between 1 and 100),
  mode          text not null default 'sur_site' check (mode in ('sur_site', 'hybride', 'distance')),
  duree_mois    smallint not null check (duree_mois between 1 and 12),
  competences   text not null default '' check (char_length(competences) <= 255),
  date_limite   date not null,
  statut        text not null default 'active' check (statut in ('active', 'cloturee')),
  cree_le       timestamptz not null default now()
);
create index offre_entreprise_idx on public.offre (id_entreprise);
create index offre_cree_le_idx on public.offre (cree_le desc);

create table public.candidature (
  id          bigint generated always as identity primary key,
  id_offre    bigint not null references public.offre (id) on delete cascade,
  id_etudiant uuid not null references public.profil_etudiant (id_utilisateur) on delete cascade,
  cv_fichier  text not null,            -- chemin dans le bucket « cv » : <id étudiant>/<fichier>.pdf
  message     text check (char_length(message) <= 1000),
  statut      text not null default 'envoyee' check (statut in ('envoyee', 'en_cours', 'acceptee', 'refusee')),
  cree_le     timestamptz not null default now(),
  unique (id_offre, id_etudiant)        -- une seule candidature par offre et par étudiant
);
create index candidature_etudiant_idx on public.candidature (id_etudiant);

-- ---------- Fonctions utilitaires (SECURITY DEFINER : évitent les boucles de RLS) ----------
create function public.app_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

create function public.est_proprietaire_offre(p_offre bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.offre where id = p_offre and id_entreprise = auth.uid())
$$;

create function public.offre_ouverte(p_offre bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.offre
    where id = p_offre and statut = 'active' and date_limite >= current_date
  )
$$;

-- Une entreprise voit le profil d'un étudiant seulement s'il a postulé à l'une de ses offres.
create function public.entreprise_voit_etudiant(p_etudiant uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.candidature c
    join public.offre o on o.id = c.id_offre
    where c.id_etudiant = p_etudiant and o.id_entreprise = auth.uid()
  )
$$;

-- Une entreprise lit un CV seulement s'il est joint à une candidature de l'une de ses offres.
create function public.cv_accessible_entreprise(p_chemin text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.candidature c
    join public.offre o on o.id = c.id_offre
    where c.cv_fichier = p_chemin and o.id_entreprise = auth.uid()
  )
$$;

-- Un fichier téléversé mais rattaché à aucune candidature (envoi raté, double clic).
create function public.cv_orphelin(p_chemin text) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.candidature where cv_fichier = p_chemin)
$$;

revoke all on function public.app_role(), public.est_proprietaire_offre(bigint), public.offre_ouverte(bigint),
  public.entreprise_voit_etudiant(uuid), public.cv_accessible_entreprise(text), public.cv_orphelin(text) from public;
grant execute on function public.app_role(), public.est_proprietaire_offre(bigint), public.offre_ouverte(bigint),
  public.entreprise_voit_etudiant(uuid), public.cv_accessible_entreprise(text), public.cv_orphelin(text)
  to authenticated;

-- ---------- Création automatique du profil à l'inscription ----------------------
-- Le rôle « admin » ne peut PAS être demandé à l'inscription : seules les
-- app_metadata (modifiables uniquement avec la clé service_role) peuvent le donner.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_role text := coalesce(v_meta ->> 'role', 'etudiant');
  v_nom  text := left(trim(coalesce(v_meta ->> 'nom', '')), 100);
begin
  if coalesce(new.raw_app_meta_data ->> 'role', '') = 'admin' then
    v_role := 'admin';
  elsif v_role not in ('etudiant', 'entreprise') then
    v_role := 'etudiant';
  end if;
  if v_nom = '' then
    v_nom := left(split_part(new.email, '@', 1), 100);
  end if;

  insert into public.profiles (id, nom, email, role)
  values (new.id, v_nom, left(new.email, 150), v_role);

  if v_role = 'etudiant' then
    insert into public.profil_etudiant (id_utilisateur, filiere, niveau, ville)
    values (
      new.id,
      left(trim(coalesce(v_meta ->> 'filiere', '')), 100),
      left(trim(coalesce(v_meta ->> 'niveau', '')), 50),
      left(trim(coalesce(v_meta ->> 'ville', '')), 100)
    );
  elsif v_role = 'entreprise' then
    insert into public.entreprise (id_utilisateur, nom, secteur, ville, description)
    values (
      new.id,
      v_nom,
      left(trim(coalesce(v_meta ->> 'secteur', '')), 100),
      left(trim(coalesce(v_meta ->> 'ville', '')), 100),
      left(trim(coalesce(v_meta ->> 'description', '')), 1000)
    );
  end if;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------- Droits de base (principe du moindre privilège) -------------------------
revoke all on all tables in schema public from anon, authenticated;

grant select on public.entreprise, public.offre to anon, authenticated;
grant select on public.profiles, public.profil_etudiant to authenticated;
grant insert, update, delete on public.offre to authenticated;
grant select, insert on public.candidature to authenticated;
-- Une entreprise ne peut modifier QUE le statut d'une candidature (jamais le CV ni le message).
grant update (statut) on public.candidature to authenticated;

-- ---------- Row Level Security : activée sur TOUTES les tables ---------------------
alter table public.profiles        enable row level security;
alter table public.profil_etudiant enable row level security;
alter table public.entreprise      enable row level security;
alter table public.offre           enable row level security;
alter table public.candidature     enable row level security;

-- profiles : aucun INSERT/UPDATE/DELETE côté client (le rôle ne peut donc pas être modifié).
create policy profiles_select_own on public.profiles
  for select to authenticated using (id = auth.uid());
create policy profiles_select_admin on public.profiles
  for select to authenticated using (public.app_role() = 'admin');
create policy profiles_select_candidats on public.profiles
  for select to authenticated
  using (public.app_role() = 'entreprise' and public.entreprise_voit_etudiant(id));

create policy etudiant_select_own on public.profil_etudiant
  for select to authenticated using (id_utilisateur = auth.uid());
create policy etudiant_select_admin on public.profil_etudiant
  for select to authenticated using (public.app_role() = 'admin');
create policy etudiant_select_candidats on public.profil_etudiant
  for select to authenticated
  using (public.app_role() = 'entreprise' and public.entreprise_voit_etudiant(id_utilisateur));

-- entreprise : fiche publique (nom, secteur, ville) affichée avec les offres.
create policy entreprise_select_public on public.entreprise
  for select to anon, authenticated using (true);

-- offre : lisible par tous (comme avant : une offre clôturée reste visible par son lien).
create policy offre_select_public on public.offre
  for select to anon, authenticated using (true);
create policy offre_insert_entreprise on public.offre
  for insert to authenticated
  with check (id_entreprise = auth.uid() and public.app_role() = 'entreprise');
create policy offre_update_proprietaire on public.offre
  for update to authenticated
  using (id_entreprise = auth.uid())
  with check (id_entreprise = auth.uid());
create policy offre_delete_admin on public.offre
  for delete to authenticated using (public.app_role() = 'admin');

-- candidature
create policy candidature_select on public.candidature
  for select to authenticated
  using (
    id_etudiant = auth.uid()
    or public.est_proprietaire_offre(id_offre)
    or public.app_role() = 'admin'
  );
create policy candidature_insert_etudiant on public.candidature
  for insert to authenticated
  with check (
    id_etudiant = auth.uid()
    and public.app_role() = 'etudiant'
    and statut = 'envoyee'
    and public.offre_ouverte(id_offre)
    and cv_fichier like (auth.uid()::text || '/%')
  );
create policy candidature_update_entreprise on public.candidature
  for update to authenticated
  using (public.est_proprietaire_offre(id_offre))
  with check (public.est_proprietaire_offre(id_offre));

-- ---------- Stockage des CV : bucket PRIVÉ, PDF, 2 Mo maximum -----------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cv', 'cv', false, 2097152, array['application/pdf'])
on conflict (id) do update
  set public = false, file_size_limit = 2097152, allowed_mime_types = array['application/pdf'];

drop policy if exists cv_insert_etudiant on storage.objects;
drop policy if exists cv_select on storage.objects;
drop policy if exists cv_delete on storage.objects;

-- Un étudiant dépose uniquement dans son propre dossier : <son id>/<fichier>.pdf
create policy cv_insert_etudiant on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'cv'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.app_role() = 'etudiant'
  );

-- Lecture : l'étudiant propriétaire, l'entreprise destinataire, l'admin.
create policy cv_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'cv'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.app_role() = 'admin'
      or public.cv_accessible_entreprise(name)
    )
  );

-- Suppression : l'admin (modération), ou l'étudiant pour un fichier resté sans candidature.
create policy cv_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'cv'
    and (
      public.app_role() = 'admin'
      or ((storage.foldername(name))[1] = auth.uid()::text and public.cv_orphelin(name))
    )
  );
