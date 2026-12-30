# Supabase setup for OmniHub

OmniHub now contains a browser-side email/password sign-up and sign-in interface. Real accounts become available only after the owner connects a Supabase project and applies the database schema.

## Required owner setup (one time)
1. Create a project at https://supabase.com/dashboard.
2. Open **SQL Editor**, paste the complete contents of `supabase/schema.sql`, and run it.
3. Open **Project Settings → API** and copy the **Project URL** and **anon/public key**.
4. Edit `supabase-config.js` in this GitHub repository. Replace `YOUR_SUPABASE_PROJECT_URL` and `YOUR_SUPABASE_ANON_PUBLIC_KEY` with those two public values, then commit the file.
5. In **Authentication → URL Configuration**, set the Site URL to `https://soikotislammd648-droid.github.io/OmniHub/` and add that same URL to the allowed redirect URLs.
6. Keep email confirmation enabled. Configure a production SMTP provider before opening registration to the public; Supabase's default email service has restrictive sending limits.
7. Test sign-up, verification, sign-in, session persistence and sign-out with a separate test email before announcing account availability.

## Security
- The anon/public key is intended for browser use when Row Level Security is correctly configured.
- Never place a `service_role` key, database password, SMTP password or personal account password in this repository or browser code.
- Keep Row Level Security enabled. Review and test policies before storing real user data.
- Configure CAPTCHA/rate limits and production email delivery before public launch.
- Email/password registration is for users who meet the minimum age and applicable local requirements.

## Current scope
The account interface supports member, business and student sign-up roles, email/password sign-in, email verification messaging, persistent Supabase sessions and sign-out. The profile row is created by the database trigger in `supabase/schema.sql`.

The repository now includes a basic authenticated direct-message interface backed by the conversations, conversation_members and messages tables. After applying the schema, test member search, conversation creation, message sending and privacy rules with two separate accounts. This initial messaging interface does not yet include realtime delivery, blocking, reporting or moderation. Photo storage, marketplace payments, task payouts, video/audio calling and admin operations are separate features and are not made live by enabling authentication alone. Payment provider secret keys must remain server-side.
