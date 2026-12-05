-- Per-reader choices for what reaches the lock screen. The inbox still keeps every receipt.
begin;

create table if not exists public.notification_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  likes boolean not null default true,
  comments boolean not null default true,
  mentions boolean not null default true,
  follows boolean not null default true,
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.notification_settings enable row level security;
revoke all on table public.notification_settings from public, anon, authenticated;
grant select, insert, update on table public.notification_settings to authenticated;

drop policy if exists "Readers read their notification settings" on public.notification_settings;
create policy "Readers read their notification settings"
  on public.notification_settings for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists "Readers create their notification settings" on public.notification_settings;
create policy "Readers create their notification settings"
  on public.notification_settings for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists "Readers change their notification settings" on public.notification_settings;
create policy "Readers change their notification settings"
  on public.notification_settings for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- The sender counts unread receipts of one kind on one item to write "Sara and 3 others".
create index if not exists notifications_user_unread_event_idx
  on public.notifications (user_id, (data->>'event'), created_at desc)
  where read_at is null;

commit;
