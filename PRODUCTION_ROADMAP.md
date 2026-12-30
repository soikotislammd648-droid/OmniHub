# OmniHub production readiness roadmap

This document separates features that can be built in the repository from services that require owner-controlled third-party accounts.

## 1. Current verified baseline

- Public static website hosted on GitHub Pages.
- Frontend MVP with Home, Social, Shop, Travel, Earn, Learn and Draw sections.
- Supabase email/password authentication UI and session handling are integrated; real registration, email delivery, database migrations and two-account tests are not yet verified.
- Marketplace sample cart and server-side order-request code are present; no payment collection, refunds or payouts are active.
- Photo-library browsing and a private Supabase photo-upload workflow are present; live storage setup and upload tests are not verified, and no photo sales or payouts are active.
- Supabase SQL schema and feature migrations exist, but applying them to the live project has not been verified.
- PWA manifest and service worker exist.
- Android workflow creates a debug wrapper APK; it is not a production Android app or Play Store publication.
- Search metadata, robots.txt, sitemap.xml and a Google verification HTML file exist. Google ownership verification and indexing status must be checked inside the owner's Google account.

## 2. Work that can be completed in GitHub

- Improve accessibility, responsive layout, navigation and error handling.
- Add automated HTML/JavaScript checks and dependency/security scanning.
- Keep documentation accurate about demo versus production features.
- Add privacy, terms, community rules, safety and support pages (owner must review and publish truthful contact/legal details).
- Prepare a release build workflow and store listing assets.
- Improve metadata, sitemap and structured data without promising search ranking.

## 3. External owner setup required

### Supabase

Owner creates the project, runs supabase/schema.sql, configures allowed redirect URLs, email/SMTP, storage policies, backups and obtains the project URL plus public anon key. Never share the service-role key or database password. Test RLS with separate user roles before real users.

### Google Search Console

Owner signs into Google and verifies the exact site property. Then submit the sitemap and monitor indexing. A verification file in GitHub alone does not prove that Google has accepted verification or indexed the site.

### Payments

Choose a supported payment provider based on the business's registered country, currency and compliance requirements. Use server-side checkout/webhooks, test mode first, refund/dispute handling and seller verification. Never put secret keys in browser JavaScript. Do not launch paid task claims until real providers, rates, eligibility and withdrawal rules are verified.

### Calls

Select a WebRTC/signaling and TURN provider, implement consent and call controls, rate limits, abuse reporting and privacy safeguards. A UI button alone is not a calling service.

### Google Play

Create and verify the developer account, prepare a signed Android App Bundle, privacy policy, Data safety answers, content rating, screenshots, app icon and store description. Test the release and comply with current Play policies before submission. The existing debug APK is not suitable for public release.

## 4. Release gates

Do not label a feature live until:
- It has been implemented against a real service.
- Authentication and authorization are tested.
- Failure and abuse cases are handled.
- Privacy and security implications are reviewed.
- It has passed automated and manual tests.
- Public documentation accurately describes its behavior.

## 5. Suggested staged launch

1. **Public MVP:** stable website, accessible navigation, accurate pages, PWA install, SEO basics and clear demo labels.
2. **Accounts and community:** Supabase Auth, profiles, messaging, block/report/moderation and admin audit trail.
3. **Creator and marketplace:** protected uploads, seller verification, listings, payment provider, orders and refunds.
4. **Learning and calls:** course publishing/progress, WebRTC calls and safety controls.
5. **Mobile release:** signed Android App Bundle, device testing, privacy/data-safety review and Play Store submission.

A global platform should launch in stages. It is safer to release a smaller set of genuinely working features than to advertise payments, earnings, private messaging or calls before they function.
