# Supabase setup for OmniHub

This repository now includes a starter database schema at `supabase/schema.sql`.

## What this setup provides
- Supabase Auth user records and a profile row created automatically on sign-up
- Role field for member, business, student and teacher profiles
- Conversation membership and private-message tables with row-level security
- Public active product listings with seller-only management
- Published courses, lessons and student enrollment tables with row-level security

## Setup required from the project owner
1. Create a Supabase project at https://supabase.com/dashboard.
2. In the project, open **SQL Editor**, create a query, paste all of `supabase/schema.sql`, and run it.
3. Open **Project Settings → API** and copy the **Project URL** and **anon/public key** only.
4. Share the Project URL and anon/public key here if you want the frontend wired to this project. These are public client configuration values, but never share the `service_role` key, database password, or personal login password.
5. In **Authentication → URL Configuration**, add the GitHub Pages site URL to the allowed redirect URLs.
6. Enable email confirmation and configure an SMTP provider before inviting real users.

## What is not live yet
The SQL creates a secure starting data model, but it does not itself create a finished application interface. OmniHub's current frontend is not yet connected to Supabase. Real-time chat UI, image/file uploads, payment checkout, WebRTC calls, moderation and admin operations still need implementation and testing. Payments must be handled by a payment provider's server-side integration; secret keys must never be placed in this static site.

## Security notes
- Conversation membership checks use restricted security-definer helper functions to avoid recursive row-level-security policies.
- Profile users can update only their display name and avatar URL; the role column is not client-editable, so a user cannot promote their own account to admin.
- The schema is a starter for a new project. Review and test every policy with separate member, business, teacher and student accounts before real user data is stored.
- Do not disable Row Level Security.
- Do not put the service_role key or database password in browser JavaScript.
- The initial schema is a foundation, not a completed production security audit.
- Test policies using separate test accounts before making the site public.
