# OmniHub

OmniHub is an all-in-one web platform MVP combining social connection, travel discovery, creator tools, shopping, learning and drawing.

## Live website

- GitHub Pages: https://soikotislammd648-droid.github.io/OmniHub/
- Source repository: https://github.com/soikotislammd648-droid/OmniHub

## Current implementation

- Responsive landing page and section navigation
- Supabase email/password sign-up and sign-in interface, with email verification messaging and session handling
- Supabase-backed direct messaging code (requires the live schema and successful tests with separate accounts)
- Seller product listings, local cart, and authenticated order-request records (no payment processing)
- Three built-in starter courses (Mathematics, Programming and English) with short lessons, answer checks and local progress; account sync requires the feature upgrade SQL
- Touch/mouse drawing canvas with PNG export
- Travel inspiration cards with map links and community reviews (requires the feature upgrade SQL; sample ratings remain illustrative)
- Authenticated photo portfolio uploads with pending review; no buyer checkout or creator payouts
- Authenticated task-sample submissions; these are not paid tasks
- Installable PWA shell and service worker

## Production status — important

The latest frontend code is published from the `main` branch through GitHub Pages. Check the [GitHub Actions history](https://github.com/soikotislammd648-droid/OmniHub/actions) for the current validation and deployment status. Automated checks do not verify live Supabase account creation, database migrations, payment processing or real-user workflows.

**Real account creation has not yet been verified end-to-end.** The repository contains a Supabase project URL and browser publishable key, but the owner-controlled Supabase database schema, authentication redirect settings, email delivery and real-user tests have not been confirmed. Apply [supabase/schema.sql](supabase/schema.sql) and then [supabase/upgrade-features.sql](supabase/upgrade-features.sql) using the Supabase SQL Editor, then follow [SUPABASE_SETUP.md](SUPABASE_SETUP.md).

Until that verification is complete, do not treat OmniHub registration or messaging as production-ready and do not enter sensitive information.

Other features that are not production services yet:
- Audio/video call UI now uses WebRTC peer connections and Supabase Realtime signaling after the call-signaling SQL migration is applied. It currently uses STUN only; a managed TURN service and two-account real-network testing are required before reliable production launch.
- Order requests are recorded but do not charge money; seller acceptance, payment, refunds and delivery are not active.
- Photo uploads can be submitted to Supabase Storage for pending review after the feature upgrade SQL is applied; public sale, licensing workflow, checkout and creator payouts are not active.
- Task sample submissions are stored for the user's portfolio; no paid task provider or guaranteed earnings is connected.
- The Android workflow builds a debug APK wrapper that opens the website; it is not a Play Store release.

## Security

Never commit passwords, database credentials, payment secrets, Supabase service-role keys or private API tokens. The browser publishable key is not a secret, but it is safe to expose only when Row Level Security and policies are correctly configured and tested. Do not enter sensitive personal or payment information until production checks are complete.

## Recommended production order

1. Verify Supabase schema, auth settings, email verification and account lifecycle with separate test accounts.
2. Review Row Level Security, add account recovery, rate limits, CAPTCHA, storage policies and backups.
3. Add blocking, reporting and moderation before opening messaging publicly.
4. Complete seller listings, verify photo upload/storage policies and add moderation before public exposure.
5. Add payment provider integration through server-side functions, then orders/refunds.
6. Add WebRTC calling with signaling and abuse controls.
7. Replace illustrative travel ratings with real, moderated and attributed reviews.
8. Build, sign and test Android release artifacts; complete Google Play policy and store-listing requirements.
9. Verify Google Search Console ownership and monitor indexing; a verification file alone does not prove indexing.

## Publishing and checks

GitHub Pages serves the static site from the repository's configured publishing source. GitHub Actions validates JavaScript syntax and required frontend files. A successful syntax check does not prove that external services, accounts, payments or calls work.

The Android Actions workflow creates a **debug APK artifact** for testing only. A signed release build, privacy policy, data-safety declarations, store assets, developer account setup and Google Play review are still required before Play Store publication.


## Google Search setup

See [GOOGLE_SEARCH_CONSOLE.md](GOOGLE_SEARCH_CONSOLE.md) for the owner steps to verify the site and submit the sitemap. The repository includes a Google HTML verification file, but Search Console ownership must still be confirmed in the owner's Google account. Sitemap submission is not a guarantee of indexing.
