-- OmniHub starter schema for Supabase.
-- Run in Supabase SQL Editor after creating a project.
-- This schema enables RLS; it does not implement payments or call signaling.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80),
  role text not null default 'member' check (role in ('member','business','student','teacher','admin')),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, role)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), 'New member'),
    case
      when new.raw_user_meta_data ->> 'role' in ('member','business','student','teacher')
      then new.raw_user_meta_data ->> 'role'
      else 'member'
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 5000),
  created_at timestamptz not null default now()
);

create index if not exists messages_conversation_created_idx
  on public.messages (conversation_id, created_at);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '',
  price numeric(12,2) not null check (price >= 0),
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  description text not null default '',
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  content text not null default '',
  position integer not null default 0
);

create table if not exists public.enrollments (
  course_id uuid not null references public.courses(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  enrolled_at timestamptz not null default now(),
  primary key (course_id, student_id)
);

alter table public.profiles enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.products enable row level security;
alter table public.courses enable row level security;
alter table public.lessons enable row level security;
alter table public.enrollments enable row level security;

-- Profile roles are assigned by trusted signup flow/admin tooling only.
-- Users may edit display_name and avatar_url, but cannot promote themselves to admin.
drop policy if exists "Profiles are readable by signed-in users" on public.profiles;
create policy "Profiles are readable by signed-in users"
on public.profiles for select to authenticated using (true);
drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile"
on public.profiles for update to authenticated
using (auth.uid() = id) with check (auth.uid() = id);
revoke update on public.profiles from authenticated;
grant update (display_name, avatar_url) on public.profiles to authenticated;

-- SECURITY DEFINER helpers avoid recursive RLS evaluation on conversation_members.
create or replace function public.is_conversation_member(p_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.conversation_members cm
    where cm.conversation_id = p_conversation_id
      and cm.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_conversation_creator(p_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.conversations c
    where c.id = p_conversation_id
      and c.created_by = (select auth.uid())
  );
$$;

revoke all on function public.is_conversation_member(uuid) from public, anon;
revoke all on function public.is_conversation_creator(uuid) from public, anon;
grant execute on function public.is_conversation_member(uuid) to authenticated;
grant execute on function public.is_conversation_creator(uuid) to authenticated;

-- Conversations and members are visible only to members.
drop policy if exists "Members read conversations" on public.conversations;
create policy "Members read conversations"
on public.conversations for select to authenticated
using (public.is_conversation_member(id));
drop policy if exists "Signed-in users create conversations" on public.conversations;
create policy "Signed-in users create conversations"
on public.conversations for insert to authenticated
with check (created_by = auth.uid());

drop policy if exists "Members read membership" on public.conversation_members;
create policy "Members read membership"
on public.conversation_members for select to authenticated
using (public.is_conversation_member(conversation_id));
drop policy if exists "Creator adds conversation members" on public.conversation_members;
create policy "Creator adds conversation members"
on public.conversation_members for insert to authenticated
with check (public.is_conversation_creator(conversation_id));

drop policy if exists "Members read messages" on public.messages;
create policy "Members read messages"
on public.messages for select to authenticated
using (public.is_conversation_member(conversation_id));
drop policy if exists "Members send own messages" on public.messages;
create policy "Members send own messages"
on public.messages for insert to authenticated
with check (sender_id = auth.uid() and public.is_conversation_member(conversation_id));

-- Public storefront reads active listings; only the seller can manage their own.
drop policy if exists "Anyone reads active products" on public.products;
create policy "Anyone reads active products"
on public.products for select using (is_active = true or seller_id = auth.uid());
drop policy if exists "Sellers create own products" on public.products;
create policy "Sellers create own products"
on public.products for insert to authenticated with check (seller_id = auth.uid());
drop policy if exists "Sellers update own products" on public.products;
create policy "Sellers update own products"
on public.products for update to authenticated using (seller_id = auth.uid()) with check (seller_id = auth.uid());
drop policy if exists "Sellers delete own products" on public.products;
create policy "Sellers delete own products"
on public.products for delete to authenticated using (seller_id = auth.uid());

-- Published courses and their lessons are public; teachers manage their own courses.
drop policy if exists "Published courses are readable" on public.courses;
create policy "Published courses are readable"
on public.courses for select using (is_published = true or teacher_id = auth.uid());
drop policy if exists "Teachers create courses" on public.courses;
create policy "Teachers create courses"
on public.courses for insert to authenticated with check (teacher_id = auth.uid());
drop policy if exists "Teachers update courses" on public.courses;
create policy "Teachers update courses"
on public.courses for update to authenticated using (teacher_id = auth.uid()) with check (teacher_id = auth.uid());
drop policy if exists "Published lessons are readable" on public.lessons;
create policy "Published lessons are readable"
on public.lessons for select using (exists (
  select 1 from public.courses c where c.id = course_id and (c.is_published = true or c.teacher_id = auth.uid())
));
drop policy if exists "Course teachers manage lessons" on public.lessons;
create policy "Course teachers manage lessons"
on public.lessons for all to authenticated
using (exists (select 1 from public.courses c where c.id = course_id and c.teacher_id = auth.uid()))
with check (exists (select 1 from public.courses c where c.id = course_id and c.teacher_id = auth.uid()));

-- Students can see their own enrollments and enroll in published courses.
drop policy if exists "Students read own enrollments" on public.enrollments;
create policy "Students read own enrollments"
on public.enrollments for select to authenticated using (student_id = auth.uid());
drop policy if exists "Students enroll in published courses" on public.enrollments;
create policy "Students enroll in published courses"
on public.enrollments for insert to authenticated
with check (student_id = auth.uid() and exists (
  select 1 from public.courses c where c.id = course_id and c.is_published = true
));

-- Enable Realtime for chat messages in Supabase Dashboard if desired.
-- Before production, add rate limits, reporting/moderation, storage policies,
-- email verification, backups and security review. Never expose service_role keys.


-- Automatically add the creator as the first conversation member.
-- Without this, a newly created conversation would be invisible under member-only RLS.
create or replace function public.add_conversation_creator_as_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.conversation_members (conversation_id, user_id)
  values (new.id, new.created_by)
  on conflict (conversation_id, user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists add_conversation_creator_member on public.conversations;
create trigger add_conversation_creator_member
after insert on public.conversations
for each row execute procedure public.add_conversation_creator_as_member();
