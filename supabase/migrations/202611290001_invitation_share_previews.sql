create table if not exists public.invitation_share_previews (
  token uuid primary key,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  draft_id uuid not null unique references public.invitation_drafts(id) on delete cascade,
  content jsonb not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.invitation_share_previews enable row level security;
revoke all on public.invitation_share_previews from anon, authenticated;

create or replace function public.create_invitation_share_preview(p_draft_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  selected_draft public.invitation_drafts%rowtype;
  preview_expiry timestamptz := timezone('utc', now()) + interval '7 days';
  preview_content jsonb;
  share_token uuid;
begin
  if auth.uid() is null then
    raise exception 'Sesi login diperlukan untuk membuat tautan pratinjau';
  end if;

  select *
    into selected_draft
    from public.invitation_drafts
   where id = p_draft_id
     and owner_id = auth.uid();

  if selected_draft.id is null then
    raise exception 'Rancangan tidak ditemukan atau bukan milik akun ini';
  end if;

  preview_content :=
    (coalesce(selected_draft.content, '{}'::jsonb) - 'photoUrl' - 'musicUrl')
    || jsonb_build_object(
      'id', selected_draft.id,
      'groom', coalesce(selected_draft.groom_name, ''),
      'bride', coalesce(selected_draft.bride_name, ''),
      'eventDate', selected_draft.event_date,
      'venue', coalesce(selected_draft.venue, ''),
      'city', coalesce(selected_draft.city, ''),
      'photo', selected_draft.content -> 'photoUrl',
      'musicData', selected_draft.content -> 'musicUrl'
    );

  insert into public.invitation_share_previews (token, owner_id, draft_id, content, expires_at)
  values (gen_random_uuid(), selected_draft.owner_id, selected_draft.id, preview_content, preview_expiry)
  on conflict (draft_id) do update
    set token = case
          when public.invitation_share_previews.expires_at <= timezone('utc', now()) then excluded.token
          else public.invitation_share_previews.token
        end,
        owner_id = excluded.owner_id,
        content = excluded.content,
        expires_at = excluded.expires_at,
        created_at = timezone('utc', now())
  returning token into share_token;

  return jsonb_build_object('token', share_token, 'expiresAt', preview_expiry);
end;
$$;

create or replace function public.get_invitation_share_preview(p_token uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object('content', content, 'expiresAt', expires_at)
    from public.invitation_share_previews
   where token = p_token
     and expires_at > timezone('utc', now());
$$;

revoke all on function public.create_invitation_share_preview(uuid) from public, anon, authenticated;
revoke all on function public.get_invitation_share_preview(uuid) from public, anon, authenticated;
grant execute on function public.create_invitation_share_preview(uuid) to authenticated;
grant execute on function public.get_invitation_share_preview(uuid) to anon, authenticated;
