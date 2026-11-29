create table if not exists public.music_library (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  source_draft_id uuid not null references public.invitation_drafts(id) on delete cascade,
  title text not null check (length(btrim(title)) between 1 and 120),
  artist text,
  audio_url text not null,
  rights_confirmed_at timestamptz not null,
  created_at timestamptz not null default timezone('utc', now()),
  unique (owner_id, source_draft_id)
);

create index if not exists music_library_title_idx
  on public.music_library (lower(title));

alter table public.music_library enable row level security;

grant select on public.music_library to anon, authenticated;
grant insert, update, delete on public.music_library to authenticated;

drop policy if exists "music library: public read" on public.music_library;
create policy "music library: public read"
  on public.music_library for select to anon, authenticated
  using (true);

drop policy if exists "music library: owner insert" on public.music_library;
create policy "music library: owner insert"
  on public.music_library for insert to authenticated
  with check (
    owner_id = auth.uid()
    and exists (
      select 1
        from public.invitation_drafts draft
       where draft.id = source_draft_id
         and draft.owner_id = auth.uid()
    )
  );

drop policy if exists "music library: owner update" on public.music_library;
create policy "music library: owner update"
  on public.music_library for update to authenticated
  using (owner_id = auth.uid())
  with check (
    owner_id = auth.uid()
    and exists (
      select 1
        from public.invitation_drafts draft
       where draft.id = source_draft_id
         and draft.owner_id = auth.uid()
    )
  );

drop policy if exists "music library: owner delete" on public.music_library;
create policy "music library: owner delete"
  on public.music_library for delete to authenticated
  using (owner_id = auth.uid());

drop policy if exists "invitation media: owner delete" on storage.objects;
create policy "invitation media: owner delete"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'invitation-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
