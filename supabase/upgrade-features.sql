-- OmniHub feature upgrade. Run after supabase/schema.sql in the Supabase SQL Editor.
create table if not exists public.learning_progress (
 user_id uuid not null references auth.users(id) on delete cascade,
 course_slug text not null check (course_slug in ('Mathematics','Programming','Languages')),
 completed_lessons integer not null default 0 check (completed_lessons between 0 and 3),
 updated_at timestamptz not null default now(),
 primary key(user_id,course_slug)
);
alter table public.learning_progress enable row level security;
drop policy if exists "Users read own learning progress" on public.learning_progress;
create policy "Users read own learning progress" on public.learning_progress for select to authenticated using(user_id=(select auth.uid()));
drop policy if exists "Users create own learning progress" on public.learning_progress;
create policy "Users create own learning progress" on public.learning_progress for insert to authenticated with check(user_id=(select auth.uid()));
drop policy if exists "Users update own learning progress" on public.learning_progress;
create policy "Users update own learning progress" on public.learning_progress for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));

-- Order requests do not charge money; payment is deliberately not implemented here.
create table if not exists public.order_requests (
 id uuid primary key default gen_random_uuid(),
 buyer_id uuid not null references auth.users(id) on delete cascade,
 items jsonb not null check(jsonb_typeof(items)='array' and jsonb_array_length(items) between 1 and 50),
 total numeric(12,2) not null check(total>0),
 currency text not null check(currency ~ '^[A-Z]{3}$'),
 status text not null default 'pending' check(status in ('pending','accepted','rejected','cancelled')),
 created_at timestamptz not null default now()
);
create index if not exists order_requests_buyer_created_idx on public.order_requests(buyer_id,created_at desc);
alter table public.order_requests enable row level security;
drop policy if exists "Buyers read own order requests" on public.order_requests;
create policy "Buyers read own order requests" on public.order_requests for select to authenticated using(buyer_id=(select auth.uid()));
drop policy if exists "Buyers create own order requests" on public.order_requests;
create policy "Buyers create own order requests" on public.order_requests for insert to authenticated with check(buyer_id=(select auth.uid()));

create table if not exists public.travel_reviews (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 destination_slug text not null check(char_length(destination_slug) between 2 and 80),
 rating integer not null check(rating between 1 and 5),
 review text not null check(char_length(review) between 5 and 1500),
 created_at timestamptz not null default now(),
 unique(user_id,destination_slug)
);
create index if not exists travel_reviews_destination_idx on public.travel_reviews(destination_slug,created_at desc);
alter table public.travel_reviews enable row level security;
drop policy if exists "Anyone reads travel reviews" on public.travel_reviews;
create policy "Anyone reads travel reviews" on public.travel_reviews for select using(true);
drop policy if exists "Users create own travel reviews" on public.travel_reviews;
create policy "Users create own travel reviews" on public.travel_reviews for insert to authenticated with check(user_id=(select auth.uid()));
drop policy if exists "Users update own travel reviews" on public.travel_reviews;
create policy "Users update own travel reviews" on public.travel_reviews for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
drop policy if exists "Users delete own travel reviews" on public.travel_reviews;
create policy "Users delete own travel reviews" on public.travel_reviews for delete to authenticated using(user_id=(select auth.uid()));

create table if not exists public.task_submissions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 task_category text not null check(task_category in ('Writing and translation','Research and feedback','Image tagging')),
 submission text not null check(char_length(submission) between 20 and 5000),
 status text not null default 'submitted' check(status in ('submitted','reviewed','needs_changes')),
 created_at timestamptz not null default now()
);
create index if not exists task_submissions_user_created_idx on public.task_submissions(user_id,created_at desc);
alter table public.task_submissions enable row level security;
drop policy if exists "Users read own task submissions" on public.task_submissions;
create policy "Users read own task submissions" on public.task_submissions for select to authenticated using(user_id=(select auth.uid()));
drop policy if exists "Users create own task submissions" on public.task_submissions;
create policy "Users create own task submissions" on public.task_submissions for insert to authenticated with check(user_id=(select auth.uid()));

-- Private seller-owned photo originals. Public read is limited to approved listings.
create table if not exists public.photo_listings (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 title text not null check(char_length(title) between 2 and 120),
 description text not null default '' check(char_length(description)<=1500),
 image_path text not null,
 price numeric(12,2) not null check(price>0),
 currency text not null check(currency ~ '^[A-Z]{3}$'),
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 created_at timestamptz not null default now()
);
create index if not exists photo_listings_user_created_idx on public.photo_listings(user_id,created_at desc);
alter table public.photo_listings enable row level security;
drop policy if exists "Anyone reads approved photo listings" on public.photo_listings;
create policy "Anyone reads approved photo listings" on public.photo_listings for select using(status='approved' or user_id=(select auth.uid()));
drop policy if exists "Users create own photo listings" on public.photo_listings;
create policy "Users create own photo listings" on public.photo_listings for insert to authenticated with check(user_id=(select auth.uid()) and status='pending');
drop policy if exists "Users delete own pending photo listings" on public.photo_listings;
create policy "Users delete own pending photo listings" on public.photo_listings for delete to authenticated using(user_id=(select auth.uid()) and status='pending');

-- Keep original uploads private. Signed URLs are issued only when Storage RLS permits access.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('omnihub-photos','omnihub-photos',false,10485760,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=false,file_size_limit=10485760,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
drop policy if exists "Users upload own OmniHub photos" on storage.objects;
create policy "Users upload own OmniHub photos" on storage.objects for insert to authenticated
with check(bucket_id='omnihub-photos' and (storage.foldername(name))[1]=(select auth.uid())::text);
drop policy if exists "Public reads OmniHub photo objects" on storage.objects;
drop policy if exists "Users read own or approved OmniHub photos" on storage.objects;
create policy "Users read own or approved OmniHub photos" on storage.objects for select to anon, authenticated
using(bucket_id='omnihub-photos' and exists (
  select 1 from public.photo_listings listing
  where listing.image_path=name
    and (listing.status='approved' or listing.user_id=(select auth.uid()))
));
drop policy if exists "Users delete own OmniHub photos" on storage.objects;
create policy "Users delete own OmniHub photos" on storage.objects for delete to authenticated
using(bucket_id='omnihub-photos' and (storage.foldername(name))[1]=(select auth.uid())::text);

-- Add chat messages to Supabase Realtime when the publication is available.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
     ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end;
$$;
