# Supabase setup for OmniHub

The OmniHub frontend already contains a Supabase project URL and browser publishable key in `supabase-config.js`, and the sign-up/sign-in interface is integrated. The latest account-form code has passed the repository's automated JavaScript validation and has been deployed to GitHub Pages.

**This does not prove that the remote database is ready or that real registration works.** The SQL schema must be applied to the existing Supabase project and tested.

## Required owner setup

1. Sign in to the Supabase Dashboard and open the existing OmniHub project.
2. Open **SQL Editor**.
3. Open [supabase/schema.sql](supabase/schema.sql) in this repository, copy the complete file, paste it into SQL Editor and run it.
4. Confirm the SQL finishes successfully and that the tables `profiles`, `conversations`, `conversation_members`, `messages`, `products`, `courses`, `lessons` and `enrollments` exist.
5. Open **Authentication → URL Configuration**. Set the Site URL to `https://soikotislammd648-droid.github.io/OmniHub/` and add that exact URL to the allowed redirect URLs.
6. Check **Authentication → Providers → Email**. Keep email confirmation enabled and configure a production SMTP provider before opening registration publicly. Supabase's default email service has restrictive sending limits.
7. Configure CAPTCHA/rate limits, review Row Level Security policies and configure backups before production use.
8. Open [supabase/upgrade-features.sql](supabase/upgrade-features.sql), copy the complete file into SQL Editor and run it after the base schema. This enables cloud learning progress, order requests, community travel reviews, task sample submissions and the photo portfolio storage bucket.
9. Test with two separate email addresses: sign up, receive and open the verification email, sign in, refresh to confirm the session persists, sign out, then test messaging and confirm one user cannot read another user's private conversations.
10. If any test fails, record the exact on-screen error and fix the underlying setting or policy before launch.

## Security

- The publishable/anon key in `supabase-config.js` is intended for browser use only when Row Level Security is correctly configured.
- Never place a `service_role` key, database password, SMTP password or personal account password in this repository or browser code.
- Do not share secret keys or passwords in chat or screenshots.
- Profile roles and access policies must be checked; do not trust a client-side role selector as an authorization boundary.

## Current scope and remaining integrations

The account interface supports member, business and student sign-up roles, email/password sign-in, email verification messaging, persistent Supabase sessions and sign-out. The profile row is created by the database trigger in `supabase/schema.sql`.

The repository contains a direct-message interface backed by the conversations, conversation_members and messages tables. It is not production-verified until the schema is applied and two-account privacy tests pass.

Audio/video call signaling and WebRTC code are now included. Run the feature upgrade SQL to create the private call_signals table and enable Realtime, then test with two signed-in accounts on separate devices. The current client uses STUN only; configure an authorized TURN provider for reliable calls across mobile/carrier/firewall networks. Payment checkout, seller payouts, paid task sourcing, photo sales/payouts and admin moderation still require additional backend services and security work. Photo portfolio uploads and community travel reviews have frontend/database code, but remain unavailable until the feature upgrade SQL is applied and tested. These features must not be advertised as production-ready until implemented and tested.
