-- OmniHub Learning Library schema
-- Run this script in Supabase SQL Editor. It creates metadata and enrollment tables;
-- it does NOT copy copyrighted textbook files or invent catalogue records.

create extension if not exists pgcrypto;

create table if not exists public.learning_books (
  id uuid primary key default gen_random_uuid(),
  country text not null,
  education_level text not null,
  subject text not null,
  book_title text not null,
  description text,
  language text,
  publisher text,
  source_url text,
  access_type text not null default 'official_link'
    check (access_type in ('official_link','open_license','permission_granted')),
  chapter_count integer check (chapter_count is null or chapter_count >= 0),
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.learning_enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  book_id uuid not null references public.learning_books(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(user_id, book_id)
);

create index if not exists learning_books_catalog_idx
  on public.learning_books(country, education_level, subject) where is_published = true;
create index if not exists learning_enrollments_book_idx
  on public.learning_enrollments(book_id);

alter table public.learning_books enable row level security;
alter table public.learning_enrollments enable row level security;

drop policy if exists "Anyone can read published learning books" on public.learning_books;
create policy "Anyone can read published learning books"
  on public.learning_books for select using (is_published = true);

drop policy if exists "Learners can read their own enrollments" on public.learning_enrollments;
create policy "Learners can read their own enrollments"
  on public.learning_enrollments for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Learners can add their own enrollments" on public.learning_enrollments;
create policy "Learners can add their own enrollments"
  on public.learning_enrollments for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Learners can remove their own enrollments" on public.learning_enrollments;
create policy "Learners can remove their own enrollments"
  on public.learning_enrollments for delete to authenticated using (auth.uid() = user_id);

create or replace function public.learning_library_stats()
returns table(book_count bigint, country_count bigint, student_count bigint, subject_count bigint)
language sql
stable
security definer
set search_path = public
as $$
  select
    (select count(*) from public.learning_books where is_published = true),
    (select count(distinct country) from public.learning_books where is_published = true),
    (select count(distinct user_id) from public.learning_enrollments),
    (select count(distinct subject) from public.learning_books where is_published = true);
$$;

revoke all on function public.learning_library_stats() from public;
grant execute on function public.learning_library_stats() to anon, authenticated;
grant select on public.learning_books to anon, authenticated;
grant select, insert, delete on public.learning_enrollments to authenticated;
