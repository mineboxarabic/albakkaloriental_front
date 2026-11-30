# Acting as a professional customer

Admins see **Agir en tant que client** in the Pro header (also in the phone menu). Search for a company, contact or email, then open its portal. The companion Admin app has the same entry point, using its configured portal URL. When no Pro session is open yet, sign in with the admin's own credentials.

The customer banner remains visible while scrolling, with switch and return actions. The selected customer's real cart, catalogue, negotiated prices, orders and invoices are used. Password/contact changes and catalogue administration are unavailable during this mode. Orders retain the actual administrator as creator. Switching reloads the portal and refreshes other open Pro tabs to avoid stale customer context.

Only active, verified B2B accounts with a completed initial password change are listed. A customer needs a linked portal account. The backend verifies admin access and selected account availability on every request; the selector is not a client-side permission override.

## Maintenance

- Appearance: `components/pro/customer-assistance-selector.tsx`, `customer-assistance-banner.tsx`, and the links in `components/pro/site-header.tsx`.
- Session transitions: `actions/customer-assistance.ts`; cookie lifecycle: `lib/session.ts`; tab refresh: `components/pro/pro-session-guard.tsx`.
- Labels: French source strings and `lib/i18n/ar-pro.ts`. Authorization, eligibility and pricing remain in AlimExpressApp.

## Verification

Run the isolated database fixture and backend as documented in AlimExpressApp's `docs/customer-assistance.md`, then start this portal on port 4173 with the same `AUTH_SECRET` and `BACKEND_URL=http://127.0.0.1:3091`. Run `npx playwright test --config playwright.customer-assistance.config.ts`. Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` when using a system Chromium. `ASSISTANCE_PORTAL_URL` can override the local base URL. This suite is for the synthetic fixture only; never run it against live customer data.

Deploy the companion backend change first. No database migration or shared-domain cookie setup is needed.
