# Center Point — Mobile App & Admin Dashboard: Implementation Plan

**Scope:** the customer mobile app and the internal admin dashboard, built end to end. That means the screens, the backend they depend on, the data behind them, the third-party services they call, and the release path.

**Out of scope:** the marketing landing page (`app/`, `components/landing/`). It is finished and is not touched by this plan. Its copy is referenced only where it sets a product promise the app must keep (fees, review times, bank partner).

Status legend: **verified** = confirmed in the repo or by a command. **inferred** = derived from landing copy or the partial Figma read. Confirm before building.

---

## 1. Starting point

| Area | State | Evidence |
|---|---|---|
| Landing page | Done (out of scope) | `app/page.tsx`, `components/landing/*` (**verified**) |
| Stack already in repo | Next.js 16.4.2, React 19.3.1, Tailwind 4, shadcn (base-nova), lucide, next-themes | `package.json` (**verified**) |
| Typecheck / lint | Both pass | `tsc --noEmit`, `eslint .` (**verified**) |
| Mobile app | Not started | no app code in repo (**verified**) |
| Admin dashboard | Not started | no admin code in repo (**verified**) |
| Backend / DB / auth | Not started | no API routes, env files or schema (**verified**) |
| Monorepo | `pnpm-workspace.yaml` exists but lists no packages | (**verified**) |
| Tests / CI | None | (**verified**) |

**Note for Next.js work:** `AGENTS.md` in the repo says this Next.js version has breaking changes and the local docs in `node_modules/next/dist/docs/` must be read before writing code. In Next 16, `middleware.ts` is now `proxy.ts` (**verified** in the bundled docs). The admin dashboard uses this, so the plan assumes that convention.

---

## 2. Figma: what is known and what is missing

Link: `figma.com/design/QJpnAjAYin6A8rzH6zFy2P/Center-Point-—-App-UI-v1?node-id=5-599`

The canvas would not zoom out beyond a few frames in the browser pane, so the full mobile screen list is **not yet known**. Frames read so far (**partial**):

- **APP-03 · Enter amount**: recipient card (initials avatar, name, "GTBank · 0123456789", "Change"), large ₦ amount, a **"To Center Point" destination toggle** (so internal Center Point-to-Center Point transfers are a first-class flow, not an afterthought).
- **APP-04 · Confirm & PIN (sheet)**: confirmation as a bottom sheet over a dimmed screen.
- **Verification**: "Retake selfie", "Verification status", "Contact support", "Got it".
- **Help**: "Need help? Chat with our support team".
- **Bank picker**: dropdown on the bank field (partially visible).

**Needed to lock the mobile screen list:** export every frame from Figma (File → Export, PNG or PDF, one file per flow) into `docs/figma/`. Each screen then gets a route and a component name in Section 4. The admin dashboard has no Figma frames yet; its screens in Section 5 are a proposal to validate.

---

## 3. System overview

```
┌──────────────────┐      ┌────────────────────┐
│ Mobile app       │      │ Admin dashboard    │
│ Expo / RN (iOS,  │      │ Next.js 16 (private│
│ Android)         │      │ host, SSO + MFA)   │
└────────┬─────────┘      └─────────┬──────────┘
         │ /v1/app/*                 │ /v1/admin/*
         │ device-bound JWT          │ staff session (OIDC) + step-up
         ▼                           ▼
┌─────────────────────────────────────────────────┐
│ apps/api  (Fastify + TypeScript)                │
│  - customer realm   - admin realm               │
│  - webhooks realm   - public (app config only)  │
│  modules: identity · kyc · accounts · ledger ·  │
│  payments · bills · business · support ·        │
│  compliance · notifications · config · audit    │
└──────┬───────────────┬───────────────┬──────────┘
       │               │               │
  PostgreSQL        Redis / queue   Object storage (KMS)
  (ledger, app,    (locks, jobs,   (KYC docs, selfies,
   admin, audit)    retries)        statements)
       │
       ▼
Partners: banking partner (virtual accounts, NIP, name enquiry)
          KYC / liveness · VTU bills · SMS · email · push · AML screening
```

**Design rules that drive everything below**
1. **One backend, two API realms.** Customer and admin routes live in the same codebase but use different auth, different middleware, and different route prefixes. A customer token must never be accepted on an admin route. The admin realm should also sit on its own ingress or private network path.
2. **The ledger is the only thing that changes balances.** Screens, jobs and admin actions all go through ledger functions.
3. **Every money action is idempotent and auditable**, and every admin action that changes state writes to the audit log.
4. **Shared contracts.** Zod schemas and an OpenAPI document are the source of truth; the mobile and admin clients are generated from them, so API drift breaks the build, not production.

---

## 4. Mobile app (customer)

### 4.1 Stack
- **Expo SDK (latest stable) + React Native + TypeScript**, Expo Router for navigation.
- **TanStack Query** for server state; **Zustand** for small local UI state; **React Hook Form + zod** for forms.
- **Native modules:** `expo-local-authentication` (Face ID / fingerprint), `expo-secure-store` (Keychain / Keystore) for session tokens and the device key, `expo-notifications` (push), `expo-linking` (deep links), `expo-sharing` (receipts).
- **Device integrity:** Google Play Integrity API (Android) and Apple App Attest (iOS) — both first-party.
- **Build and release:** EAS Build, EAS Submit, EAS Update (JS-only fixes, within store policy).
- **Testing:** Jest + React Native Testing Library (unit/component), Maestro (E2E on real devices in CI), k6 for API load.

### 4.2 App structure (proposed)

```
apps/mobile/app/
├─ (auth)/            welcome, phone, otp, pin-setup, biometric-enable, unlock
├─ (onboarding)/      profile, bvn-or-nin, selfie, verification-status, pnd-explainer
├─ (tabs)/
│  ├─ home/           balance, account number, quick actions, recent activity
│  ├─ transactions/   list, filters, [id] detail, dispute
│  ├─ bills/          airtime, data, electricity, tv, internet, bill-result
│  └─ more/           settings and everything below
├─ send/              destination (bank | Center Point), bank-picker, recipient-confirm
│                     (name enquiry), amount, review, pin-sheet, result
├─ beneficiaries/
├─ business/          switch-account, business-onboarding (CAC, TIN, director KYC),
│                     team, approvals, bulk-upload, payment-links, statements
├─ support/           help-centre, chat, tickets, complaints, report-fraud
└─ settings/          profile, security (PIN, biometrics, devices), limits,
                       notifications, statements, legal, delete-account
```

### 4.3 Feature requirements

**A. Onboarding and identity**
1. Welcome and consent screens (privacy notice; consent recorded with version and timestamp).
2. Phone number entry → OTP (6 digits, resend timer, attempt limit) → session.
3. Profile: name, DOB, address, gender (as required by the KYC provider).
4. BVN or NIN entry (masked input; never stored in plain text on device).
5. Selfie capture via the KYC vendor's liveness flow ("Retake selfie" state).
6. "Verification status" screen: pending / approved / needs info / rejected, each with a next action and "Contact support".
7. Account state **PND** (Post-No-Debit): the app shows incoming money and the account number, disables sending, and explains when transfers unlock ("usually within 24 hours; 48 hours for businesses" — copy must match the real SLA).
8. PIN setup (custom keypad, Argon2id on server) and optional Face ID / fingerprint enrolment. Device keypair generated in secure hardware and registered with the server.

**B. Home**
- Balance (masked toggle), account number with copy action, PND or restriction banner, quick actions (Send, Airtime, Data, Bills), recent activity, pull-to-refresh with a cached last-known balance marked as stale when offline.

**C. Send money** (matches APP-03 / APP-04 in Figma)
1. Destination toggle: **To Center Point** (internal) or **To bank**.
2. Internal: pick a Center Point user by phone or account number → name confirmation → amount → review → PIN.
3. External: bank picker (from the partner's bank list, cached) → account number → **name enquiry** → shows account name for the user to confirm → amount → fee shown before confirm → review → PIN or biometric sheet (APP-04).
4. Result screen: successful / processing / failed. A timeout never shows "failed"; it shows "We're confirming your transfer" and updates by push or on refresh. Receipt is shareable.
5. Beneficiaries saved after a successful transfer, optional nickname, deletable.

**D. Transactions**
- Paginated list (cursor-based), filter by type/status/date, search by reference or counterparty, detail screen with status timeline, reference, fee, counterparty; "Report a problem" opens a dispute prefilled with the reference.

**E. Bills, airtime and data**
- Airtime (MTN, Airtel, Glo, 9mobile; any amount), data plans (daily/weekly/monthly), electricity (prepaid meter validation, token delivery on success), TV (DStv, GOtv), internet. Each uses the same review → PIN → result pattern. Receipts include the electricity token.

**F. Business mode**
- Switch between personal and business accounts (same login).
- Business onboarding: CAC document upload, TIN, director KYC (each director's BVN/NIN + selfie), status tracking.
- Team: invite members by phone, roles (Owner, Admin, Approver, Viewer), remove member.
- Approvals inbox: pending outgoing payments, bulk batches and payment-link payouts that need a checker.
- Bulk transfers: CSV upload (file picker), client-side preview, server-side row validation with per-row errors, submit, per-item status.
- Payment links: create (amount optional, expiry), share, status list.
- Statements: date range, PDF or CSV download, emailed copy.

**G. Support, complaints and safety**
- In-app chat (vendor widget or in-house thread — see Section 7), help centre articles, support tickets with attachments, complaints form (with reference number and regulatory timelines shown), report fraud (locks the account for review on request).

**H. Settings and account**
- Profile edit (name change requires KYC step-up), change phone (OTP on both numbers), PIN change, biometrics toggle, device list with revoke, "sign out all devices", limits (view tier and usage), notification preferences, statements, legal documents (Terms, Privacy, Cookie, Complaints), **delete account** (must be initiated in-app for both stores; creates a deletion request that respects record-retention obligations).

**I. Notifications**
- Push for: money in, money out, transfer result changes, bill result, KYC decision, security events (new device, PIN change, login). Payloads contain no balances or account numbers; the app fetches details after opening.

### 4.4 Mobile security baseline (OWASP MASVS L2 target)
- No sensitive data in logs, analytics, crash reports or screenshots. Sanitise Sentry breadcrumbs.
- Block screenshots and screen recording on PIN, account-number and receipt screens (`FLAG_SECURE` on Android; blur the app-switcher snapshot on iOS).
- Session tokens and device key only in secure storage; refresh tokens rotate.
- Device integrity signal sent with sensitive requests; server decides (step-up or block). Root/jailbreak detection is advisory, not the only control.
- Certificate pinning for the API is recommended; it must come with a pin-rotation plan.
- Deep links and push payloads validated; no sensitive actions via deep link without the PIN sheet.
- Custom PIN keypad with randomised digit order to reduce shoulder surfing.
- Accessibility: Dynamic Type/font scaling, VoiceOver and TalkBack labels on every money field and button.

### 4.5 Money UI states (must be implemented consistently)

| Server status | Shown to user | Rule |
|---|---|---|
| `initiated`/`pending_debit` | "Sending…" | Spinner, cancel not offered after debit |
| `processing` | "Processing — we're confirming" | Auto-refresh, push on change |
| `successful` | "Sent" + receipt | — |
| `failed` (confirmed) | "Didn't go through — you were not charged" | Only shown after the server confirms reversal |
| `reversed` | "Refunded to your account" | — |
| Timeout, unknown | "We're confirming your transfer" | Never shown as failed until requery says so |

---

## 5. Admin dashboard (internal)

### 5.1 Stack and hosting
- **Next.js 16 (App Router) + React 19 + TypeScript + Tailwind 4 + shadcn/ui** — the same stack as the repo, so the team reuses skills and tokens. Location proposed: `apps/admin`.
- Data: TanStack Query + TanStack Table (large lists) + React Hook Form + zod.
- Charts: a single lightweight charting library (e.g., Recharts) for dashboards.
- **Auth:** OIDC with the company's identity provider (Google Workspace, Okta or Microsoft Entra ID). MFA enforced at the IdP. The admin API validates the staff session on every call.
- **Step-up:** sensitive actions (approvals, reversals, exports, restriction lifts) require a fresh re-authentication (under 5 minutes) — WebAuthn or TOTP via the IdP.
- **Hosting:** private only. Either Vercel with deployment protection + SSO, or AWS behind Cloudflare Access / VPN. Not on the public internet without the SSO gate.
- Route protection with `proxy.ts` as an *optimistic* check only; real authorisation happens in the admin API.

### 5.2 Roles and permissions (proposed; confirm with compliance)

| Role | Purpose | Key permissions |
|---|---|---|
| Support Agent | Customer help | View customer 360 (masked PII), tickets, temporary 24-hour hold |
| KYC Reviewer | Onboarding decisions | Approve/reject KYC, request info, release PND (under threshold) |
| Fraud / Risk Analyst | Holds and fraud | Hold/release flagged transfers, freeze/unfreeze accounts, set limits within bands |
| Compliance Officer (MLRO) | AML/CFT | AML cases, STR records, override KYC, unmasked PII access (logged) |
| Finance Ops | Money operations | Requery, refunds, bill order ops, reversals (maker), reconciliation |
| Finance Lead | Checker for money | Approve reversals and manual journals above threshold |
| Business Ops | Business accounts | Business KYC decisions, member and batch monitoring |
| Platform Admin | Config & staff | Feature flags, fee/limit config (maker), staff management (maker/checker) |
| Auditor | Oversight | Read-only everything including audit log; no PII export |

**Maker-checker** applies to: manual journals, reversals above a threshold, restriction lifts on high-risk accounts, fee and limit changes, staff role changes, and bulk data exports. Thresholds are configuration, reviewed quarterly.

### 5.3 Modules and screens

1. **Sign-in and MFA** — SSO redirect, session timeout (idle 15 min), device/IP shown in session list.
2. **Home** — today's volumes and success rate, pending KYC count, held transfers, open tickets, reconciliation breaks, SLA breaches.
3. **Customers** — search by phone, email, account number (NUBAN), name, BVN/NIN (exact match on hashed value only). **Customer 360** tabs:
   - Overview (status, tier, PND/restriction state)
   - KYC (results, match scores, documents, history)
   - Accounts & balances (ledger-derived)
   - Transactions
   - Devices & sessions (revoke)
   - Restrictions (history + actions)
   - Support (tickets, complaints)
   - Audit (all staff actions on this customer)
4. **KYC queue** — SLA timers, list by age/risk; detail with BVN/NIN match result, selfie vs. ID photo side by side, liveness score, documents; actions approve / reject (reason code) / request info (message to customer).
5. **Restrictions** — PND release, freeze/unfreeze, temporary holds with expiry, limit overrides (with expiry). Every action has a reason code and a note; lifts above threshold go to maker-checker.
6. **Transactions** — search (reference, customer, amount, date, status); detail with the full timeline (journal entries, partner references, vendor references); **requery** a pending transfer; **retry** (idempotent); **manual reversal** (maker-checker); export (step-up + logged).
7. **Held transactions** — risk-flagged transfers and inbound credits: details, rule that fired, release or reject with note.
8. **Fraud & AML** — alert queue, case management (assign, notes, attachments, status), watchlist and sanctions hits, STR/NFIU reporting record (export in the format NFIU requires — confirm with compliance), account closure workflow.
9. **Bills & airtime orders** — pending/failed orders, vendor requery, refund, product mapping, vendor wallet balance and low-balance alert.
10. **Reconciliation** — daily runs with status; break list (ledger vs partner statement vs vendor report); break resolution with notes; re-run for a date.
11. **Business** — business KYC queue, business profile and members (read/limited write), bulk batch monitoring (per-item failures), payment-link monitoring.
12. **Support** — ticket inbox (assign, priority, SLA), chat handoff from the app, **complaints register** with regulatory response timers, fraud reports.
13. **Ledger explorer** — read-only journals and balances by ledger account; manual journal entry (maker-checker, must balance).
14. **Configuration** — fee schedules, limit tiers, feature flags, **kill switches** (transfers, bills, bulk, onboarding — each with reason and auto-expiry option), app minimum-version gate, maintenance and announcement banners.
15. **Staff & access** — create/disable staff (maker-checker), role assignment, quarterly access review export, audit log viewer (filter by actor, action, entity, time; append-only).
16. **Reports** — volumes, revenue by fee type, funnel (signup → KYC → first transfer), operational SLA reports, regulatory extracts.

### 5.4 Admin UX rules
- Every destructive or money action shows the exact effect ("Reverse ₦15,000 to customer's wallet; ledger entries: …") and requires a reason.
- Maker-checker tasks appear in an **Approvals** inbox with the requester, payload diff, and expiry.
- PII is masked by default (phone, account number, BVN/NIN); unmasking is a logged, step-up action.
- Every page that lists records has server-side pagination and filters; no client-side-only filtering on large sets.
- Empty, loading and error states are designed for every queue; SLA breach colours are consistent.

### 5.5 Admin security baseline (OWASP ASVS L2 target)
- Session cookies: `HttpOnly`, `Secure`, `SameSite=Strict`; CSRF tokens on state-changing calls.
- Strict CSP; no third-party scripts on the admin app (no analytics tags).
- Authorisation checked in the API for every endpoint (role + object scope). UI hiding is not security.
- Export and PII-unmask endpoints rate-limited and recorded in the audit log.
- IP allowlisting optional per environment; always-on for production.
- Staff offboarding: revoke IdP access → admin session revoked within minutes (session check against the IdP-linked staff record).

---

## 6. Backend that serves both apps

### 6.1 API realms

| Realm | Prefix | Auth | Used by |
|---|---|---|---|
| Customer | `/v1/app/*` | Device-bound access JWT, refresh rotation | Mobile |
| Admin | `/v1/admin/*` | Staff session from IdP, role checks, step-up for sensitive routes | Admin dashboard |
| Webhooks | `/v1/webhooks/*` | HMAC signature + source IP allowlist, no user auth | Partners |
| Public | `/v1/public/*` | None; read-only | Mobile (app config, bank list, status) |

OpenAPI document generated from zod schemas per realm; clients generated for `packages/api-client-app` and `packages/api-client-admin`.

### 6.2 Customer endpoints (`/v1/app`)
- **Auth & devices:** `POST /auth/otp/request`, `POST /auth/otp/verify`, `POST /auth/refresh`, `POST /auth/logout`, `POST /devices/register`, `GET /devices`, `DELETE /devices/:id`, `POST /auth/pin/set`, `POST /auth/pin/verify`, `POST /auth/pin/change`, `POST /auth/step-up`
- **Onboarding/KYC:** `POST /onboarding/profile`, `POST /kyc/bvn`, `POST /kyc/nin`, `POST /kyc/selfie/session` (returns vendor session), `GET /kyc/status`
- **Accounts:** `GET /accounts`, `GET /accounts/:id`, `GET /accounts/:id/statement?from&to&format`
- **Transfers:** `POST /transfers/name-enquiry`, `POST /transfers` (external), `POST /transfers/internal`, `GET /transfers/:id`, `POST /transfers/:id/requery`
- **Transactions:** `GET /transactions?cursor&filters`, `GET /transactions/:id`, `POST /transactions/:id/disputes`
- **Beneficiaries:** `GET|POST|PATCH|DELETE /beneficiaries`
- **Bills:** `GET /bills/categories`, `GET /bills/products?category`, `POST /bills/validate`, `POST /bills/orders`, `GET /bills/orders/:id`
- **Business:** `POST /businesses`, `POST /businesses/:id/kyc/*`, `GET|POST|DELETE /businesses/:id/members`, `POST /businesses/:id/bulk-batches` (multipart CSV), `GET /businesses/:id/bulk-batches/:bid`, `GET|POST /businesses/:id/approvals`, `POST /businesses/:id/approvals/:aid/decide`, `POST|GET|DELETE /businesses/:id/payment-links`
- **Support:** `POST /support/tickets`, `GET /support/tickets`, `POST /support/complaints`, `POST /support/fraud-reports`
- **Settings & notifications:** `GET|PATCH /me`, `POST /me/change-phone/*`, `GET|PATCH /me/notification-preferences`, `POST /me/delete-request`, `POST /push/tokens`
- Every money-moving `POST` requires `Idempotency-Key`. One error envelope with a stable `code` everywhere.

### 6.3 Admin endpoints (`/v1/admin`)
- **Staff:** `GET /me`, `GET|POST /staff`, `PATCH /staff/:id/roles` (maker-checker), `POST /staff/:id/disable`
- **Customers:** `GET /customers/search`, `GET /customers/:id` (masked), `GET /customers/:id/accounts`, `GET /customers/:id/devices`, `POST /customers/:id/devices/:did/revoke`, `GET /customers/:id/audit`, `POST /customers/:id/unmask` (step-up, logged)
- **KYC:** `GET /kyc/queue`, `GET /kyc/cases/:id`, `POST /kyc/cases/:id/decision`, `POST /kyc/cases/:id/request-info`
- **Restrictions:** `GET|POST /restrictions`, `POST /restrictions/:id/lift` (may create approval request)
- **Transactions:** `GET /transactions/search`, `GET /transactions/:id/timeline`, `POST /transactions/:id/requery`, `POST /transactions/:id/retry`, `POST /transactions/:id/reversal-requests`
- **Held:** `GET /holds`, `POST /holds/:id/release`, `POST /holds/:id/reject`
- **Fraud/AML:** `GET /aml/alerts`, `GET|POST /aml/cases`, `POST /aml/cases/:id/notes`, `POST /aml/cases/:id/str`, `GET /watchlist/hits`
- **Bills:** `GET /bills/orders?status`, `POST /bills/orders/:id/requery`, `POST /bills/orders/:id/refund-request`, `GET /bills/vendor-balances`
- **Reconciliation:** `GET /recon/runs`, `POST /recon/runs` (date), `GET /recon/runs/:id/breaks`, `POST /recon/breaks/:id/resolve`
- **Business:** `GET /business/kyc/queue`, `POST /business/kyc/:id/decision`, `GET /business/:id/batches`, `GET /business/:id/payment-links`
- **Support:** `GET /tickets`, `PATCH /tickets/:id`, `POST /tickets/:id/reply`, `GET /complaints`, `PATCH /complaints/:id`
- **Ledger:** `GET /ledger/accounts`, `GET /ledger/journals?filters`, `POST /ledger/manual-journals` (maker-checker)
- **Config:** `GET|PUT /config/fees`, `GET|PUT /config/limits`, `GET|PATCH /config/flags`, `POST /config/kill-switches/:name`, `GET|PUT /config/app-versions`, `GET|PUT /config/banners`
- **Approvals:** `GET /approvals`, `POST /approvals/:id/approve|reject`
- **Audit & reports:** `GET /audit-logs`, `POST /exports` (async, step-up, logged), `GET /reports/:name`

### 6.4 Money rules (applies to both apps)
- **Amounts:** integer minor units (kobo) in `BIGINT`. No floats anywhere, including the admin UI's formatting layer, which only formats.
- **Double-entry ledger:** every movement is a journal whose entries sum to zero. Balances derive from entries, cached per account and updated in the same DB transaction. Corrections are reversing journals; nothing is updated or deleted.
- **Ledger accounts:** customer wallet (per account), partner settlement/float, NIP suspense, fee revenue, VTU prefund, bills clearing, reversal/refund suspense, internal-transfer clearing (usually none, same-ledger move).
- **Transfer states:** `initiated → pending_debit → processing → successful | failed | reversed`. Debit before the partner call; reverse on confirmed failure.
- **Timeouts:** query before retry or reverse. Automatic retries only with the same idempotency key and after a status check.
- **Internal transfers** (Center Point → Center Point) are ledger-only, synchronous, and still idempotent and PIN-protected.
- **Concurrency:** lock the account row (`SELECT … FOR UPDATE`) or use a serialisable transaction for every debit.
- **Holds:** rules engine evaluates each outgoing and inbound credit (new device, large amount, new beneficiary, velocity, PND state). Held items appear in the admin Held queue.

### 6.5 Partner and background flows
- **Onboarding:** OTP → profile → BVN/NIN check → selfie liveness → customer + virtual account created at partner (async, webhook or poll) → state `pnd` until approval rules pass → `active`.
- **Outbound NIP:** name enquiry → quote fee → customer confirms with PIN → debit + suspense journal → partner call → webhook/poll → successful (move fee and settle) or failed (reverse) or timeout (requery).
- **Inbound credit:** partner webhook → signature check → dedupe on partner event ID → rule check (hold if unusual) → credit journal → push.
- **Bills:** validate customer → debit → vendor call with our request ID as vendor reference → webhook/poll → deliver token/receipt, or auto-refund on confirmed failure, or manual queue on stuck pending.
- **Bulk:** CSV parsed and validated per row → maker-checker approval → one transfer per row with its own idempotency key → batch summary.
- **Jobs (queue):** partner status polling, webhook processing, KYC callbacks, statement generation, notifications fan-out, reconciliation (daily), account-deletion processing (after retention checks), hold expiry, SLA timers.

### 6.6 Data model (additions for these two apps)

**Customer / money**
- `users` (id, phone_e164 unique, status, created_at, deleted_at)
- `devices` (id, user_id, public_key, platform, app_version, integrity_status, last_seen, revoked_at)
- `sessions` (id, user_id, device_id, refresh_token_hash, expires_at, revoked_at)
- `pins` (user_id, hash, failed_attempts, locked_until)
- `profiles` (user_id, first/last name, dob, gender, address, bvn_token, nin_token — tokenised or encrypted; never plain)
- `kyc_checks` (id, user_id, type, provider, provider_ref, status, match_scores, decision, decided_by, created_at)
- `consents` (id, user_id, type, version, granted_at, withdrawn_at)
- `accounts` (id, owner_type, owner_id, currency, status [pnd|active|restricted|frozen|closed], nuban, partner_ref, tier)
- `journals`, `ledger_entries`, `ledger_accounts` (Section 6.4)
- `transfers` (id, account_id, idempotency_key unique, kind [nip|internal], dest_bank_code, dest_account_no, dest_name_snapshot, amount_minor, fee_minor, status, partner_ref, session_id, failure_reason, created_at, updated_at)
- `beneficiaries` (id, user_id, kind, bank_code, account_no, display_name, deleted_at)
- `bill_orders` (id, account_id, category, vendor, vendor_ref, customer_ref, amount_minor, status, token, receipt_json)
- `transaction_disputes`, `support_tickets`, `complaints`, `fraud_reports`
- `notifications` (id, user_id, type, payload_ref, read_at), `push_tokens` (user_id, device_id, token, provider)
- `deletion_requests` (id, user_id, requested_at, status, hold_reason)

**Business**
- `businesses` (id, legal_name, rc_number, tin, status), `business_members` (business_id, user_id, role, invited_by), `business_kyc_checks`, `business_directors` (business_id, user_id, verification_ref)
- `bulk_batches` (id, business_id, file_ref, status, row_count), `bulk_items` (id, batch_id, row_no, payload, status, transfer_id, error_code)
- `approval_requests` (id, kind, requested_by, payload_json, status, decided_by, expires_at, reason) — shared by business approvals and admin maker-checker
- `payment_links` (id, business_id, amount_minor?, reference, status, expires_at)

**Admin / ops**
- `staff` (id, idp_subject unique, email, status, last_login_at, disabled_at)
- `roles`, `role_permissions`, `staff_roles` (staff_id, role_id, granted_by, granted_at)
- `cases` (id, type [kyc|aml|fraud|complaint|support|recon], subject_ref, status, priority, assignee_id, sla_due_at, created_at)
- `case_notes` (id, case_id, author_id, body, created_at), `case_attachments` (id, case_id, storage_ref, sha256)
- `restrictions` (id, account_id, kind [pnd|freeze|hold|limit], reason_code, note, starts_at, expires_at, created_by, lifted_by)
- `holds` (id, transfer_id or journal_id, rule_code, status, decided_by, decided_at)
- `aml_alerts`, `watchlist_hits`, `str_reports` (reference, filed_at, format, submitted_by)
- `recon_runs` (id, business_date, status), `recon_breaks` (id, run_id, source, expected_minor, actual_minor, status, resolution_note)
- `feature_flags`, `kill_switches` (name, active, reason, set_by, expires_at), `fee_rules`, `limit_profiles`, `app_versions`, `banners`
- `audit_logs` (append-only; actor_type, actor_id, action, entity_type, entity_id, before_hash, after_hash, ip, device, request_id, created_at) — replicated nightly to write-once storage
- `webhook_events` (provider, provider_event_id unique, payload_ref, status, received_at, processed_at)
- `exports` (id, requested_by, kind, params_json, status, file_ref, expires_at)

Indexes that matter: `transfers(account_id, created_at)`, `journals(idempotency_key)` unique, `webhook_events(provider, provider_event_id)` unique, `ledger_entries(ledger_account_id, journal_id)`, `cases(status, assignee_id, sla_due_at)`, `audit_logs(entity_type, entity_id, created_at)`.

---

## 7. Third-party services (scoped to these two apps)

Vendor names are candidates. Confirm coverage, sandbox access, pricing and SDK support for React Native before committing.

| # | Need | Used by | Candidates (verify) | Notes |
|---|---|---|---|---|
| 1 | Banking partner (virtual accounts, NIP, name enquiry, settlement) | Mobile (every money flow), admin (requery, recon) | **9 Payment Service Bank (9PSB)** — named in the landing footer; aggregator alternatives: Paystack, Flutterwave, Monnify, Nomba | Critical path. Needs: sandbox, webhooks, NIP fees, PND support, settlement reports. |
| 2 | KYC + liveness SDK (BVN, NIN, selfie match, CAC, TIN) | Mobile onboarding, admin KYC | Smile Identity, Dojah, Youverify, Prembly | **Check React Native SDK support** or plan a WebView flow. Some BVN/NIN routes need NIBSS-approved providers. |
| 3 | VTU / bills (airtime, data, electricity incl. IKEDC, DStv/GOtv, internet) | Mobile bills, admin bill ops | VTpass, Quickteller (Interswitch), Reloadly, Baxi | Need prefund wallet, requery API, and reconciliation reports. |
| 4 | SMS and OTP | Mobile auth, alerts | Termii, Twilio Verify | Register sender ID for Nigeria. WhatsApp OTP as optional second channel. |
| 5 | Email | Receipts, statements, security alerts | Resend, Postmark, Amazon SES | SPF, DKIM, DMARC on the sending domain. |
| 6 | Push notifications | Mobile | Expo Push (FCM + APNs), or direct FCM/APNs | Needs a Firebase project and Apple push keys. |
| 7 | In-app chat and support inbox | Mobile chat, admin support | Intercom, Crisp, Zendesk | v1: vendor chat with an agent console; ticket and complaint records stay in our DB and sync by webhook/API. Alternative: build in-house on WebSockets later. |
| 8 | Staff identity (SSO + MFA) | Admin | Google Workspace, Okta, Microsoft Entra ID | Enforce MFA at the IdP; SCIM for joiners/leavers if available. |
| 9 | AML, sanctions and PEP screening | Admin AML, onboarding | Sumsub, ComplyAdvantage, Smile AML | Screening at onboarding and on customer updates; alerts flow into admin cases. |
| 10 | Device integrity | Mobile sensitive actions | Google Play Integrity API, Apple App Attest | First-party, no per-call fee. |
| 11 | Crash and error monitoring | Mobile, admin, API | Sentry | Scrub PII and tokens before send. |
| 12 | Product analytics and feature flags | Mobile (consent-gated), admin config | PostHog (analytics + flags) | No PII in events; admin app has no analytics. |
| 13 | File storage (KYC docs, selfies, statements, exports) | API, admin | AWS S3 or Cloudflare R2 | Private buckets, SSE-KMS, signed URLs with short expiry, object-lock for audit backups. |
| 14 | Secrets and KMS | API, workers | AWS KMS + Secrets Manager, GCP KMS, Doppler, Vault | Field-level encryption keys for BVN/NIN tokens and PII. |
| 15 | API and worker hosting | API, workers | Render, Fly.io, AWS ECS/Fargate, Cloud Run | Keep admin realm on private ingress. |
| 16 | Admin hosting | Admin dashboard | Vercel with deployment protection + SSO, or AWS behind Cloudflare Access | Private hostname only. |
| 17 | Managed PostgreSQL | API | Neon, Supabase, AWS RDS | PITR backups, tested restores, encryption at rest. |
| 18 | Redis | API | Upstash, ElastiCache | Rate limits, OTP throttles, locks. |
| 19 | Job queue / workflows | API, workers | BullMQ (self-run), Inngest, Trigger.dev | Durable retries for money flows. |
| 20 | Mobile build, submit, OTA | Mobile | Expo EAS (Build, Submit, Update) | Channels: development, preview, production. |
| 21 | App store accounts | Mobile | Apple Developer Program (USD 99/yr), Google Play Console (USD 25 one-time) | Plan for financial-app review and data-safety/privacy-label forms. |
| 22 | Device testing | Mobile QA | BrowserStack App Automate or AWS Device Farm | Real-device Maestro runs (Face ID, OTP, deep links). |
| 23 | CI/CD and security scanning | Repo | GitHub Actions, gitleaks, Semgrep or CodeQL, dependency audit | Blocks merges on failing scans. |
| 24 | Public status page | Customers | Instatus or Statuspage | Shown during partner or vendor outages. |
| 25 | Statement PDF generation | API | In-house, server-side PDF library | First-party; keeps data off third-party services. |

---

## 8. Compliance and policy requirements that shape the apps

- **Consent and privacy (NDPA 2023):** consent screens with versioning; in-app privacy notice; data-subject request flow (export and deletion) reachable from Settings; DPO contact; processor agreements with every vendor above.
- **Account deletion:** initiated in-app (both stores require this), with a retention check before anonymisation. Financial records are kept for the regulator-required period, then purged.
- **Fee and limit disclosure:** the fee shown on the review screen must equal the fee charged; the landing copy's "from ₦10" must match the real schedule.
- **Complaints (CBN consumer protection):** complaint form, reference number, response timers on the admin complaints register, escalation path.
- **AML/CFT:** KYC tiers enforced in the API (not only the UI), screening at onboarding, alerts to cases, STR/NFIU reporting record. Retention ≥ the period compliance confirms.
- **BVN/NIN handling:** only approved routes; per-lookup consent recorded; masked in every UI; never logged.
- **Store policies:** financial-app declarations, data-safety/privacy labels, Face ID usage description, and clear in-app explanation of biometric use.

---

## 9. Testing and quality

**Mobile**
- Unit and component tests for money formatting, fee display, PIN keypad, state mapping (Section 4.5).
- Maestro E2E on real devices: onboarding end-to-end with sandbox KYC, send to bank with sandbox partner, internal transfer, bill purchase, business approval, account deletion.
- Accessibility checks: font scaling to largest size, VoiceOver and TalkBack on money screens.
- Beta: TestFlight and Play internal testing groups before any production submission.

**Admin**
- Unit tests for permission checks and maker-checker state machine.
- Playwright E2E: login with MFA, KYC decision, PND release with checker, reversal request → approval → execution, kill switch activation.
- Authorisation tests: every admin endpoint tested with each role (allowed and denied cases).

**API and money**
- Ledger invariant tests: every journal balances; no negative balances; reversals net to zero; idempotent replays return the same result.
- Partner sandbox contract tests; recorded webhook fixtures; duplicate and out-of-order event tests; timeout-and-requery simulation.
- Load: k6 at expected peaks (salary days, data-plan spikes); admin export endpoints under concurrent load.
- Restore drill: restore production-like backup and verify ledger reconciliation.

**Security**
- Mobile: MASVS L2 review (static analysis, dynamic test on rooted/jailbroken device, traffic inspection with pinning check).
- Admin and API: OWASP ASVS L2 review; authz tests across realms (customer token against admin routes must fail).
- External penetration test before beta and again before public launch.

**Delivery pipeline**
- CI on every PR: typecheck, lint, unit, integration (Postgres + Redis in containers), contract tests, secret scan, SAST, dependency audit, EAS preview build for mobile, preview deploy for admin.
- Staging: sandbox partners, seeded test customers, same config shape as production.
- Production: admin behind approval; mobile via store review and staged rollout (percentage release); feature flags default off for new money features.

---

## 10. Phased delivery (mobile and admin in parallel tracks)

Assumed team: 2 mobile engineers, 2 backend engineers, 1 admin/full-stack engineer, 1 QA, 1 product designer, plus compliance and legal as needed. Durations are planning estimates; the partner and KYC sandboxes are the likeliest source of slip, so they start in Phase 0.

**Phase 0 — Foundations (2 weeks)**
- Monorepo: `apps/mobile`, `apps/admin`, `apps/api`, `packages/shared`, `packages/ui-tokens`, `packages/api-client-app`, `packages/api-client-admin`. The landing page stays where it is and is not modified.
- Export all Figma frames; finish the mobile screen list and map each screen to a route.
- Design tokens from Figma into `packages/ui-tokens`; base components (buttons, inputs, sheets, PIN keypad, money display).
- OpenAPI contracts for the Phase 1 endpoints.
- Environments (dev, staging, prod), CI skeleton, Sentry, EAS project.
- Request sandboxes: banking partner, KYC/liveness vendor (check RN SDK), VTU vendor, SMS.
- Set up staff SSO application and MFA policy.

**Phase 1 — Identity and admin foundations (3–4 weeks)**
- API: OTP, sessions, device registration, PIN, step-up, customer realm guards.
- API: staff sessions, RBAC, approval-request engine, audit log writer.
- Mobile: welcome, phone, OTP, PIN setup, biometrics, unlock, secure storage.
- Admin: SSO login, MFA, shell layout, role-aware navigation, staff management, audit log viewer.

**Phase 2 — Onboarding and KYC (3 weeks)**
- API: profile, BVN/NIN, selfie session, KYC decisions, virtual account creation, PND state.
- Mobile: profile, BVN/NIN, selfie capture, verification status, PND explainer.
- Admin: KYC queue, KYC case detail, decisions with reason codes, request-info, PND release (with threshold check).

**Phase 3 — Ledger and money movement (4 weeks)**
- API: ledger module with invariant tests; internal transfers; NIP name enquiry and outbound transfers; inbound credit webhook; holds engine (basic rules); requery.
- Mobile: home, send (both destinations), APP-03/APP-04 flows, result states (Section 4.5), receipts, transactions list and detail, beneficiaries, transaction disputes.
- Admin: customer 360 (overview, accounts, transactions), transaction search and timeline, requery, retry, held queue.

**Phase 4 — Bills, airtime and data (2–3 weeks)**
- API: VTU adapter, validation, order lifecycle, auto-refund, token delivery.
- Mobile: airtime, data, electricity, TV, internet flows and receipts.
- Admin: bill order queue, requery, refund requests, vendor balance alerts.

**Phase 5 — Self-service and support (2–3 weeks)**
- API: settings, change phone, device revoke, push tokens, notification sender, statements (PDF/CSV), account-deletion request, tickets, complaints, fraud reports.
- Mobile: settings, security, devices, notifications, statements, legal pages, help centre, chat, complaints, report fraud, delete account.
- Admin: support inbox, complaints register with timers, fraud reports, customer devices and sessions.

**Phase 6 — Business accounts (4 weeks)**
- API: businesses, business KYC (CAC, TIN, directors), members and roles, approvals, bulk batches, payment links.
- Mobile: business switch, onboarding, team, approvals inbox, bulk upload, payment links, business statements.
- Admin: business KYC queue, business profile, batch monitoring, payment-link monitoring.

**Phase 7 — Compliance and operations (3–4 weeks)**
- API: AML alerts and cases, watchlist hits, STR records, reconciliation runs and breaks, manual journals (maker-checker), fee and limit config, feature flags, kill switches, app version gates, exports.
- Admin: AML cases, reconciliation console, ledger explorer, manual journal flow, configuration screens, kill-switch controls, regulatory reports.
- Mobile: app version gate and maintenance banner behaviour.

**Phase 8 — Hardening, beta and launch (3 weeks, overlaps Phases 6–7)**
- Penetration test and remediation; MASVS and ASVS reviews.
- Load test, restore drill, incident and runbook review for kill switches and reconciliation breaks.
- Closed beta (TestFlight + Play internal, then closed track) with waitlist-cohort invitations.
- Staff training on admin roles; go-live checklist; staged rollout.

**Indicative total:** roughly 6 months to a controlled public launch with this team. The critical path is the partner sandbox → live approval and the KYC SDK decision; both should be settled in Phase 0.

---

## 11. Risks

1. **Partner and licence lead time** can gate Phase 3 onward regardless of engineering speed.
2. **Ledger correctness:** a bug loses or duplicates money. Mitigate with invariants, idempotency, and daily reconciliation.
3. **Vendor reliability** (NIP timeouts, VTU delays): requery-first design, pending UX, kill switches.
4. **Account takeover and SIM swap:** device binding, step-up on sensitive actions, holds on new-device large transfers.
5. **Admin misuse by insiders:** maker-checker, PII masking, logged unmasking, access reviews, two-person rule for config changes.
6. **React Native support for the KYC SDK** may force a WebView flow, which affects Phase 2 UX and effort.
7. **Figma drift:** without the frame export, mobile screens will be built from copy and guesses.
8. **App store rejection** for financial apps (account deletion, permissions, data safety). Plan for one review cycle.

---

## 12. Open questions (answer before Phase 1 starts)

1. **Figma:** can you export the frames (or send screenshots of each frame list) so the mobile screen inventory is locked?
2. **KYC vendor and VTU vendor:** which, given the React Native SDK question and pricing?
3. **Banking model:** is 9PSB the single partner, and who holds customer funds?
4. **Admin hosting:** Vercel with SSO protection, or AWS behind Cloudflare Access / VPN?
5. **Staff identity provider:** Google Workspace, Okta, or Microsoft Entra ID?
6. **Business features at launch:** in the app at launch (plan assumes yes, Phase 6) or after personal launch?
7. **Support chat:** vendor (plan assumes Intercom/Crisp) or build in-house?
8. **Maker-checker thresholds and the role-to-person mapping** for the admin dashboard.
9. **Platforms:** iOS and Android at launch, phone only (tablet layout not in scope)?

---

## 13. Immediate next actions

1. Export the Figma frames into `docs/figma/`.
2. Decide the KYC and VTU vendors; request sandboxes from the banking partner and KYC vendor, and confirm React Native SDK support.
3. Choose the staff identity provider and create the admin SSO application.
4. Scaffold the monorepo packages listed in Phase 0 and the OpenAPI contract for Phase 1.
5. Write ADRs for: Expo + Expo Router; Next.js admin; Fastify API with two realms; the kobo/double-entry money model; the shared zod + OpenAPI contract approach.
