# OmniHub

OmniHub is an all-in-one web platform MVP combining social connection, travel discovery, creator tools, shopping, learning and drawing.

## Live website

- GitHub Pages: https://soikotislammd648-droid.github.io/OmniHub/
- Source repository: https://github.com/soikotislammd648-droid/OmniHub

## What currently works in the static MVP

- Responsive landing page and section navigation
- Local demo profile saved in the current browser only
- Supabase-backed direct messaging interface (requires the live schema and authenticated accounts); audio/video calls remain informational placeholders
- Local demo shopping cart and category filters
- Three built-in starter courses (Mathematics, Programming and English) with short lessons, answer checks and device-local progress
- Touch/mouse drawing canvas with PNG export
- Travel inspiration cards with map links
- Local photo selection and preview
- Installable PWA shell and service worker

## Important limitations

The current public site is a **static frontend MVP**, not a finished production platform.

- Sign-in is a local browser demo, not a secure online account.
- Direct messaging code is present, but it only works after the owner deploys the Supabase schema and tests it with separate accounts. It has not been verified against a live database.
- Audio/video calls are not connected.
- Product cards and cart are demonstrations; checkout, orders, refunds and delivery are not active.
- Photo selection is local only; uploads, licensing, sales and payouts are not active.
- Task cards are examples; no paid task provider or guaranteed earnings is connected.
- Travel ratings are illustrative placeholders, not verified community reviews.
- The Android workflow builds a debug APK wrapper that opens the website; it is not a Play Store release.

Do not enter sensitive personal, payment or account information into the demo.

## Backend foundation

A starter Supabase schema and setup guide are included:
- [Supabase schema](supabase/schema.sql)
- [Supabase setup](SUPABASE_SETUP.md)

The schema has not been confirmed as deployed to an owner's Supabase project, and the frontend is not connected to a live backend. Production use requires creating and configuring the backend, reviewing security policies, enabling email authentication, configuring storage and testing with separate accounts.

Never commit passwords, database credentials, payment secrets, Supabase service-role keys or private API tokens to this repository. Only public client configuration may be placed in browser code after the backend is secured.

## Recommended production order

1. Establish a custom domain and verified owner-controlled Google Search Console property.
2. Configure Supabase Auth, database, row-level security, storage and backups.
3. Connect real profiles and account recovery.
4. Implement messaging, blocking, reporting and moderation.
5. Add seller listings and safe image upload.
6. Add payment provider integration through server-side functions, then orders/refunds.
7. Add courses and student progress.
8. Add WebRTC calling with signaling and abuse controls.
9. Add real travel reviews with moderation and source attribution.
10. Build, sign and test Android release artifacts; complete Google Play policy and store-listing requirements.

See [PRODUCTION_ROADMAP.md](PRODUCTION_ROADMAP.md) for dependencies and release gates.

## Publishing and checks

GitHub Pages serves the static site from the repository's configured publishing source. Changes merged to main may become public after the Pages deployment completes.

GitHub Actions validates JavaScript syntax and required frontend files. A successful syntax check does not prove that external services, payments, accounts or calls work.

The Android Actions workflow creates a **debug APK artifact** for testing only. A signed release build, privacy policy, data-safety declarations, store assets, developer account setup and Google Play review are still required before Play Store publication.
