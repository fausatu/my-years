-- Les tables de My Years. Elles vivent pour l'instant dans la base de Mon budget,
-- qui fournit la table « acces » (la liste des comptes autorisés).
-- Pour déménager dans une base neuve, créer d'abord cette liste puis y ajouter ton compte :
--   create table public.acces (personne uuid primary key references auth.users(id) on delete cascade);
--   alter table public.acces enable row level security;
--   create policy "voir son accès" on public.acces for select to authenticated using (personne = (select auth.uid()));

create table public.myyears_goals (
  id uuid primary key default gen_random_uuid(),
  proprietaire uuid not null default auth.uid() references auth.users(id) on delete cascade,
  annee int not null check (annee between 2000 and 2200),
  titre text not null check (char_length(titre) between 1 and 200),
  rythme text not null default 'une_fois' check (rythme in ('une_fois','plusieurs_fois','regulierement')),
  discret boolean not null default false,
  source text not null default 'my_years',
  cree_le timestamptz not null default now(),
  unique (id, proprietaire)
);

create table public.myyears_moments (
  id uuid primary key default gen_random_uuid(),
  proprietaire uuid not null default auth.uid() references auth.users(id) on delete cascade,
  jour date not null,
  phrase text not null check (char_length(phrase) between 1 and 160),
  image_type text not null default 'aucune' check (image_type in ('aucune','photo','dessin','autocollant')),
  image_ref text,
  goal_id uuid,
  cree_le timestamptz not null default now(),
  foreign key (goal_id, proprietaire) references public.myyears_goals(id, proprietaire) on delete set null (goal_id)
);

create index myyears_moments_jour on public.myyears_moments (proprietaire, jour);
create index myyears_goals_annee on public.myyears_goals (proprietaire, annee);
create index myyears_moments_goal on public.myyears_moments (goal_id, proprietaire);

-- La règle importante : chacun ne voit et ne change que ses propres lignes.
alter table public.myyears_goals enable row level security;
alter table public.myyears_moments enable row level security;

create policy "ses goals" on public.myyears_goals for all to authenticated
  using (proprietaire = (select auth.uid()) and exists (select 1 from public.acces where acces.personne = (select auth.uid())))
  with check (proprietaire = (select auth.uid()) and exists (select 1 from public.acces where acces.personne = (select auth.uid())));

create policy "ses moments" on public.myyears_moments for all to authenticated
  using (proprietaire = (select auth.uid()) and exists (select 1 from public.acces where acces.personne = (select auth.uid())))
  with check (proprietaire = (select auth.uid()) and exists (select 1 from public.acces where acces.personne = (select auth.uid())));

revoke all on public.myyears_goals, public.myyears_moments from anon;

-- Les photos : un seau privé, un dossier par personne.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('my-years', 'my-years', false, 10485760, array['image/jpeg','image/png','image/webp']);

create policy "my years ses photos" on storage.objects for all to authenticated
  using (bucket_id = 'my-years' and (storage.foldername(name))[1] = (select auth.uid())::text and exists (select 1 from public.acces where acces.personne = (select auth.uid())))
  with check (bucket_id = 'my-years' and (storage.foldername(name))[1] = (select auth.uid())::text and exists (select 1 from public.acces where acces.personne = (select auth.uid())));

-- Affiches des goals, étapes (les tomes), et ce qui va avec chaque année.
alter table public.myyears_goals
  add column affiche text,
  add column etapes int check (etapes between 1 and 60),
  add column deja int not null default 0 check (deja between 0 and 60),
  add column retire_le timestamptz;

create table public.myyears_annees (
  proprietaire uuid not null default auth.uid() references auth.users(id) on delete cascade,
  annee int not null check (annee between 2000 and 2200),
  fil_rouge text check (char_length(fil_rouge) <= 80),
  enveloppe text,
  primary key (proprietaire, annee)
);
alter table public.myyears_annees enable row level security;
create policy "ses années" on public.myyears_annees for all to authenticated
  using (proprietaire = (select auth.uid()) and exists (select 1 from public.acces where acces.personne = (select auth.uid())))
  with check (proprietaire = (select auth.uid()) and exists (select 1 from public.acces where acces.personne = (select auth.uid())));
revoke all on public.myyears_annees from anon;

-- Le rappel doux de la semaine. La fonction d'envoi est dans base/fonctions/rappel (à déployer sous le nom
-- « myyears-rappel », sans vérification JWT : elle vérifie elle-même qui appelle). Extensions pg_cron et pg_net.
create table public.myyears_rappels (
  personne uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  actif boolean not null default true,
  jour int not null default 0 check (jour between 0 and 6),
  heure int not null default 19 check (heure between 0 and 21),
  dernier date
);
create table public.myyears_abonnements (
  endpoint text primary key check (endpoint like 'https://%' and length(endpoint) < 2000),
  personne uuid not null default auth.uid() references auth.users(id) on delete cascade,
  p256dh text not null,
  auth text not null,
  cree_le timestamptz not null default now()
);
create index on public.myyears_abonnements (personne);
create table public.myyears_cles (
  id int primary key default 1 check (id = 1),
  publique text,
  privee text,
  minuteur text not null default encode(extensions.gen_random_bytes(32), 'hex')
);
insert into public.myyears_cles default values;

alter table public.myyears_rappels enable row level security;
alter table public.myyears_abonnements enable row level security;
alter table public.myyears_cles enable row level security;
revoke all on public.myyears_rappels, public.myyears_abonnements, public.myyears_cles from anon, authenticated;
grant select, insert, update, delete on public.myyears_rappels, public.myyears_abonnements to authenticated;
grant select, insert, update, delete on public.myyears_rappels, public.myyears_abonnements, public.myyears_cles to service_role;
grant select on public.myyears_moments, public.acces to service_role;
create policy "son rappel" on public.myyears_rappels for all to authenticated
  using (personne = (select auth.uid()) and exists (select 1 from public.acces where acces.personne = (select auth.uid())))
  with check (personne = (select auth.uid()) and exists (select 1 from public.acces where acces.personne = (select auth.uid())));
create policy "ses appareils" on public.myyears_abonnements for all to authenticated
  using (personne = (select auth.uid()) and exists (select 1 from public.acces where acces.personne = (select auth.uid())))
  with check (personne = (select auth.uid()) and exists (select 1 from public.acces where acces.personne = (select auth.uid())));

create function public.myyears_rappels_dus(p_maintenant timestamp default now() at time zone 'Europe/Paris') returns setof uuid
language sql stable set search_path = '' as $$
  select r.personne from public.myyears_rappels r
  where r.actif
    and extract(dow from p_maintenant) = r.jour
    and extract(hour from p_maintenant) between r.heure and r.heure + 2
    and (r.dernier is null or r.dernier < p_maintenant::date)
    and exists (select 1 from public.myyears_abonnements a where a.personne = r.personne)
    and not exists (select 1 from public.myyears_moments m where m.proprietaire = r.personne
                    and m.cree_le > (p_maintenant at time zone 'Europe/Paris') - interval '6 days')
$$;
revoke execute on function public.myyears_rappels_dus(timestamp) from public, anon, authenticated;
grant execute on function public.myyears_rappels_dus(timestamp) to service_role;

create schema if not exists prive;
revoke all on schema prive from public;
create function prive.myyears_lance_rappel(p_url text) returns void language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from public.myyears_rappels_dus()) then
    perform net.http_post(url := p_url, body := '{}'::jsonb, timeout_milliseconds := 20000,
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-minuteur', (select minuteur from public.myyears_cles)));
  end if;
end $$;
revoke execute on function prive.myyears_lance_rappel(text) from public;
select cron.schedule('myyears-rappel', '5 * * * *', $$select prive.myyears_lance_rappel('https://<projet>.supabase.co/functions/v1/myyears-rappel')$$);

-- Forme et couleur du texte d'une case, vides pour « Surprise ».
alter table public.myyears_moments
  add column forme text check (forme in ('bulle','eclat','bandeau')),
  add column couleur text check (couleur in ('blanc','jaune','rose','bleu','violet'));

-- Autocollants collés sur la photo d'un moment.
alter table public.myyears_moments add column colles jsonb;

-- Autocollants personnels : privés, lisibles seulement par leur propriétaire.
create table public.myyears_autocollants (
  proprietaire uuid not null default auth.uid() references auth.users(id) on delete cascade,
  cle text not null check (cle like 'moi/%'),
  nom text not null,
  art text not null,
  ordre int not null default 0,
  primary key (proprietaire, cle)
);
alter table public.myyears_autocollants enable row level security;
create policy "ses autocollants" on public.myyears_autocollants for all to authenticated
  using (proprietaire = (select auth.uid()) and exists (select 1 from public.acces where acces.personne = (select auth.uid())))
  with check (proprietaire = (select auth.uid()) and exists (select 1 from public.acces where acces.personne = (select auth.uid())));
revoke all on public.myyears_autocollants from anon;
