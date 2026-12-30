-- OmniHub Learning Library: own searchable catalogue for books and exam papers.
-- Run this file in Supabase SQL Editor. Public visitors can read only published records.
create table if not exists public.learning_books (
  id uuid primary key default gen_random_uuid(),
  country text not null default 'Bangladesh',
  education_level text not null,
  subject text not null,
  book_title text not null,
  description text not null default '',
  language text not null default 'Bangla',
  publisher text not null default '',
  edition_year integer,
  source_url text not null,
  viewer_url text,
  storage_path text,
  license_name text not null default '',
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  unique(source_url)
);
alter table public.learning_books add column if not exists viewer_url text;
alter table public.learning_books add column if not exists storage_path text;
alter table public.learning_books add column if not exists license_name text not null default '';
create index if not exists learning_books_filter_idx on public.learning_books(country,education_level,subject,edition_year);
alter table public.learning_books enable row level security;
drop policy if exists "Anyone reads published learning books" on public.learning_books;
create policy "Anyone reads published learning books" on public.learning_books for select using (is_published=true);

create table if not exists public.learning_exam_papers (
  id uuid primary key default gen_random_uuid(),
  country text not null default 'Bangladesh',
  education_level text not null,
  exam_name text not null,
  board text not null default '',
  subject text not null,
  exam_year integer not null check(exam_year between 1900 and 2100),
  paper_code text not null default '',
  title text not null,
  description text not null default '',
  source_url text not null,
  viewer_url text,
  storage_path text,
  answer_url text,
  license_name text not null default '',
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  unique(country,exam_name,board,subject,exam_year,paper_code)
);
create index if not exists learning_exam_papers_filter_idx on public.learning_exam_papers(country,education_level,exam_name,board,subject,exam_year desc);
alter table public.learning_exam_papers enable row level security;
drop policy if exists "Anyone reads published exam papers" on public.learning_exam_papers;
create policy "Anyone reads published exam papers" on public.learning_exam_papers for select using (is_published=true);

-- Keep public writes disabled. Curators/admins add and verify records through trusted tooling.
revoke insert,update,delete on public.learning_books from anon,authenticated;
revoke insert,update,delete on public.learning_exam_papers from anon,authenticated;
grant select on public.learning_books,public.learning_exam_papers to anon,authenticated;


-- Private-owner upload workflow for licensed/public-domain book files.
-- Public read is intentional so students can open published book files in OmniHub.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values (
  'learning-books',
  'learning-books',
  true,
  52428800,
  array['application/pdf','text/plain','text/html','application/epub+zip']
)
on conflict (id) do update
set public=true,
    file_size_limit=52428800,
    allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "Public reads learning book files" on storage.objects;
create policy "Public reads learning book files"
on storage.objects for select
to anon, authenticated
using (bucket_id='learning-books');

-- Uploads are not open to ordinary users. The project owner/admin uploads
-- only files they own or are licensed to distribute through the Supabase dashboard.
