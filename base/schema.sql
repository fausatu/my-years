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
