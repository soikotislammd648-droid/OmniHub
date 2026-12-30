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
