-- BYB website: contact form table.
-- Run once in Supabase > SQL Editor.
-- Visitors can only ADD a message. Nobody can read messages through the API;
-- you read them in the Supabase dashboard (Table Editor).

create table if not exists public.contact_submissions (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  name        text not null check (char_length(name) between 2 and 100),
  phone       text not null check (char_length(phone) between 5 and 30),
  need        text check (need is null or char_length(need) <= 1000),
  language    text not null default 'ar' check (language in ('ar','en'))
);

alter table public.contact_submissions enable row level security;

-- Only inserting is allowed for website visitors
revoke all on public.contact_submissions from anon, authenticated;
grant insert (name, phone, need, language) on public.contact_submissions to anon;

drop policy if exists "website visitors can send a message" on public.contact_submissions;
create policy "website visitors can send a message"
  on public.contact_submissions
  for insert
  to anon
  with check (char_length(name) between 2 and 100 and char_length(phone) between 5 and 30);

-- No select/update/delete policies on purpose.


-- ===== CRM (added Dec 2026): run by Claude through the Supabase connection =====
-- crm_admins(email): who can open /crm. Leads = contact_submissions (+ source, status, deal_value, notes).
-- marketing_spend: money spent per platform. Only CRM admins can read or change these.
