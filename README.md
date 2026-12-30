# OmniHub

OmniHub is an all-in-one web platform MVP combining social, business, shopping, learning and creative tools.

## Current working scope

- Responsive, mobile-friendly landing page and navigation
- Local demo profile creation for member, business and student roles
- Demo messaging and call information screens (not live communication)
- Demo shopping cart (no orders or payments)
- Course preview screens (no course database or progress tracking)
- Drawing canvas with touch/stylus support and PNG export
- Featured world-travel destination cards with map links (illustrative ratings, not verified reviews)
- Small online-task discovery categories with clear non-guaranteed earnings notices
- Local photo selection/preview for a future creator marketplace (not uploaded or sold yet)
- Marketplace category filters and sample product cards (no checkout or payments)

## Important security and product status

This repository currently contains a **static frontend MVP**. The local demo profile is stored in the browser and is not authentication. It must not be used for real accounts or sensitive information.

The following production features are **not implemented**:
- Secure registration, login, password reset and account verification
- User profiles, friend relationships, moderation and reporting
- Private real-time messaging, media upload and notifications
- Audio/video calls and call signaling
- Business listings, inventory, orders, refunds and payments
- Course authoring, enrollment, lesson storage and progress
- Admin dashboard, audit logs, backups and abuse prevention

GitHub Pages can host static files only. Production functionality requires a backend, database, storage, identity provider, and (for payments/calls) appropriately configured third-party services. No credentials or service configuration have been supplied, so these features cannot safely be activated from this repository alone.

**Never commit passwords, private API keys, payment secrets, or service-account credentials to this repository.**

## Supabase backend foundation

A starter schema with row-level security and project setup instructions are available in [`supabase/schema.sql`](supabase/schema.sql) and [`SUPABASE_SETUP.md`](SUPABASE_SETUP.md). The schema is not active until the owner creates a Supabase project and runs it in the SQL Editor. The frontend is not yet connected to a live project.

## Local checks

The repository includes a GitHub Actions workflow that checks JavaScript syntax on pull requests and pushes. It does not prove that external services or production features work.

## GitHub Pages publishing

To publish this static MVP:
1. Open the repository **Settings → Pages**.
2. Select **Deploy from a branch**.
3. Select **main** and **/(root)**, then save.
4. Wait for GitHub Pages to finish publishing and verify the public URL.

The current fixes are being prepared on the `omnihub-stability-fixes` branch in a pull request. They are not live until that pull request is merged and Pages publishes the updated main branch.
