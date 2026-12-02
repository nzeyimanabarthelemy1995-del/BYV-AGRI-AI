# BYV AGRI AI — PROJECT STATUS

**Last updated:** 2026-10-02 (Phase 3.4 — Commerce & Entitlement Engine + Phase 4.0 INCREMENT A)

## Current Phase

**PHASE 3.4 — COMMERCE & ENTITLEMENT ENGINE** ✅ Complete

### Objective
Turn published books (and future products) into a real commerce surface:
product catalog, checkout, orders, payment intents, verified transactions,
entitlements, and a subscription/purchase access model — reusing the existing
subscription system and keeping an honest payment-provider boundary. No
fabricated payments, transaction IDs, receipts, revenue or entitlements.

### Entities (Phase 3.3 foundation already created these)
- `CommerceProduct` — product_type (book/course/subscription/future),
  reference_id, name, price, currency, status (draft/active/inactive).
- `Order` — user_id, status (pending/paid/failed/cancelled/refunded), subtotal,
  total, currency, payment_transaction_id, paid_at.
- `OrderItem` — order_id, user_id, product_id, reference_type, reference_id,
  quantity, unit_price, currency.
- `PaymentIntent` — user_id, order_id, amount, currency, provider,
  provider_reference, status (created/pending/succeeded/failed/cancelled).
- `PaymentTransaction` — user_id, order_id, payment_intent_id, provider,
  provider_transaction_id, amount, currency, status, verified_at.
- `Entitlement` — user_id, product_id, source (purchase/subscription/admin_grant),
  status, starts_at, expires_at, source_reference.

### RLS
- CommerceProduct: read open; create/update/delete admin-only.
- Order: read owner-or-admin; create owner; update/delete admin-only.
- OrderItem: read owner-or-admin; create owner; update/delete admin-only.
- PaymentIntent: read owner-or-admin; create owner; update/delete admin-only.
- PaymentTransaction: read owner-or-admin; **create/update/delete admin-only**
  (a client can never fabricate a succeeded transaction).
- Entitlement: read owner-or-admin; **create/update/delete admin-only** (a client
  can never grant itself access).
- BookAccess: create/update/delete admin-only (unchanged from Phase 3.3).
No RLS weakened. OrgGuard not required (commerce is user-scoped). The commerce
admin console gates on platform admin (UX); RLS is the authoritative control.

### Services
- `src/lib/commerceService.js` — products, orders, `beginCheckout` (the ONLY
  client money-creating step — creates a pending Order + OrderItem + PaymentIntent,
  never marks paid), `cancelOrder`, `fulfillOrder` (backend-only — records the
  succeeded transaction, marks order paid, creates Entitlement + BookAccess).
- `src/lib/paymentService.js` — provider-NEUTRAL adapter. `createPaymentIntent`,
  `verifyPayment`, `getPaymentStatus`, `refundPayment`. Without a provider every
  intent returns `PAYMENT_PROVIDER_NOT_CONFIGURED`. No provider secrets in the
  frontend. `resolveProvider()` returns null until a real adapter is registered.
- `src/lib/transactionService.js` — read helpers + `recordSuccessfulTransaction`
  (server-side authoritative boundary — intended for the provider webhook under
  `asServiceRole`; a normal client call is rejected by RLS).
- `src/lib/entitlementService.js` — read helpers, `adminGrantEntitlement`,
  `revokeEntitlement`, `evaluateEntitlement`.
- `src/lib/accessService.js` — single authoritative `canAccessContent`:
  free → owner → subscription scope → purchased entitlement → admin grant →
  expired → revoked. Reuses BookAccess + the existing Subscription system.
- `src/lib/commerceAdminService.js` — admin read helpers (all orders / intents /
  transactions / entitlements / products) + product create/update + server-side
  `revenueTotals` (aggregate on succeeded transactions) + `orderCountByStatus`.

### Pages — user-facing (Phase 3.3 foundation)
- `/checkout/:productId` — checkout summary, place order (pending), honest
  provider-not-configured state. Never claims success.
- `/orders`, `/orders/:id` — the user's own order history + detail + cancel.
- `/my-purchases` — purchased books, entitlements, order history, payment status.

### Pages — commerce admin console (Phase 4.0 INCREMENT A)
- `/commerce` — Commerce Dashboard: product/order/transaction counts + revenue by
  currency (server aggregate, succeeded only) + provider-not-configured banner.
- `/commerce/products` — product administration (create, activate/deactivate).
- `/commerce/orders`, `/commerce/orders/:id` — all-platform order list + detail.
- `/commerce/payments` — payment intent ledger with status filter.
- `/commerce/entitlements` — grant/revoke entitlements (admin).
- `/commerce/transactions` — verified transaction ledger.
- `/commerce/invoices` — invoices derived from PAID orders only (no pending).
- `/commerce/revenue` — revenue by currency (succeeded transactions, no conversion).

### Components
- `src/components/commerce/CommerceAdminLayout.jsx` — shared admin shell with
  tabbed sub-nav + platform-admin gate (UX only — RLS is authoritative).
- Existing components reused: `CheckoutSummary`, `OrderSummary`, `PaymentStatus`,
  `OrderStatusBadge`, `EntitlementStatusBadge`, `PurchaseButton`, `AccessStatus`.

### Routes (new this increment)
`/commerce`, `/commerce/products`, `/commerce/orders`, `/commerce/orders/:id`,
`/commerce/payments`, `/commerce/entitlements`, `/commerce/transactions`,
`/commerce/invoices`, `/commerce/revenue` (account-level, under AppLayout,
outside OnboardingGuard/OrgGuard — admin-gated by the layout). No duplicate
routes; the user-facing `/orders/:id` and admin `/commerce/orders/:id` are
distinct paths.

### Navigation
New top-level "Commerce" group (admin-only) with 8 children added to
`src/lib/navigation.js`. Nav keys (`nav.commerce*`, `nav.orders`,
`nav.my_purchases`) added to all four dictionaries (en/fr/sw/rn).

### Audit events (existing `logAudit`)
`commerce.product.create`, `commerce.product.update`, `order.create`,
`order.cancel`, `payment.intent.create`, `payment.success`, `entitlement.create`,
`entitlement.revoke`, `book.purchase`. Never logs secrets or provider references.

### Payment integration status
**EXTERNAL INTEGRATION REQUIRED.** No payment provider is connected. Every
payment intent is created with an empty `provider_reference` and `status:
"pending"`; `beginCheckout` returns `PAYMENT_PROVIDER_NOT_CONFIGURED` and the
order stays "pending". No transaction, entitlement or BookAccess grant is ever
created by the client. The `fulfillOrder` path is exported for a Builder+
backend provider-callback function (the only code allowed to write a succeeded
PaymentTransaction / Entitlement / BookAccess grant). UI shows honest pending
states and a clear "payment provider not connected" banner on the dashboard.

### Security
- Client cannot mark a payment successful (PaymentTransaction create is
  admin-only by RLS).
- Client cannot self-grant an entitlement (Entitlement create is admin-only).
- Client cannot self-issue a BookAccess grant (admin-only).
- Owner-only Order/Intent reads; admin reads all (RLS-enforced).
- No client-side authorization is relied upon for isolation — the admin console
  is a UX guard; a non-admin simply sees no rows.

### Build result
`npm run build` → **passes** (exit 0).

### Known limitations
- No payment provider connected (honest pending states; no fabricated success).
- `fulfillOrder` is client-callable but RLS blocks a normal user — a Builder+
  backend function is the recommended trusted callback host.
- Invoice PDF/CSV export is not implemented (live ledger view only).
- Page bodies remain English (nav keys localized; full body localization is a
  documented follow-up).

---

## PHASE 3.3 — KNOWLEDGE, BOOKS & DIGITAL CONTENT ENGINE ✅ Complete (prior)

### Objective
Transform agriculture knowledge and books into a real content platform:
discover, read, author, review, publish, track reading, bookmark, search and
subscription-gate content — reusing existing auth, OrgGuard, RLS, subscription
system, audit logging and the AI Farmer. No fabricated agricultural facts,
prices, certificates, purchases, ISBNs or AI answers.

### Entities created
- `Book` — title, cover, category, language, author, status
  (draft/review/approved/published/archived), visibility (free/subscription/
  purchase), price, currency, isbn_or_identifier, featured, published_at,
  total_chapters, estimated_reading_time.
- `BookChapter` — book_id, chapter_number, title, content (Markdown), summary,
  estimated_reading_time, status (draft/published/archived).
- `BookAuthor` — book_id, user_id, author_role (author/co_author/editor/
  contributor).
- `BookAccess` — user_id, book_id, access_type (free/subscription/purchased/
  granted), status, granted_at, expires_at.
- `ReadingProgress` — user_id, book_id, chapter_id, progress_percent,
  last_position, completed, last_read_at.
- `Bookmark` — user_id, book_id, chapter_id, note.

### Entities extended
- `AgricultureKnowledge` — added slug, summary, content, subcategory, livestock,
  tags[], source_url, author_id, organization_id, status (draft/review/
  published/archived), visibility (public/subscriber/private), featured,
  published_at, reviewed_by, reviewed_at, updated_by. Existing fields and
  `review_status` preserved for back-compat. `category` made a free string so the
  taxonomy stays extensible. Read RLS tightened: published records open to all,
  drafts restricted to author + admin.

### RLS
- AgricultureKnowledge: read published open, drafts author/admin; write
  author/admin. Publishing source enforcement in the service layer.
- Book: read published open, drafts author/admin; write author/admin.
- BookChapter: read published open, drafts author/admin; write author/admin.
- BookAuthor: read open; write self or admin.
- BookAccess: read owner/admin; **create/update/delete admin only** (never
  writable by arbitrary users).
- ReadingProgress / Bookmark: read/create/update/delete owner or admin only
  (`data.user_id == user.id`). Users can only modify their own.
No RLS weakened. OrgGuard gates all new routes (consistent with existing
agriculture routes). No frontend-only authorization for content mutation
beyond the documented Builder+ server-side hardening follow-up.

### Services
- `src/lib/knowledgeService.js` — list/get, create, update, submitForReview,
  reviewKnowledge, publishKnowledge (source-required), archiveKnowledge,
  searchKnowledge ($regex), slugify. All mutations audited.
- `src/lib/bookService.js` — library lists, create/update, workflow
  (submit/approve/publish/archive), chapters (create/update/delete +
  denormalized total_chapters refresh), authors, searchBooks, searchChapters.
- `src/lib/readingService.js` — resolveAccess (free/subscription/purchase,
  reuses existing subscription system; purchase never confirmed without a real
  provider), getProgress, upsertProgress, bookmarks.
- `src/lib/agricultureAI.js` extended — `getKnowledgeContext`,
  `getBookChapterContext`, `buildKnowledgePrompt`, `requestAgricultureGuidanceWithKnowledge`:
  augments the AI prompt with PUBLISHED KNOWLEDGE SOURCES, requires the model to
  cite them as SOURCE/VERIFIED KNOWLEDGE, and keeps the existing KNOWN /
  UNCERTAINTY / MISSING / NEXT ACTION structure and safety rules.

### Components
- Knowledge: `KnowledgeEditor`, `KnowledgePreview`, `KnowledgeStatusBadge`,
  `KnowledgeSourcePanel`, `KnowledgeReviewPanel`, `KnowledgeCategorySelector`,
  `KnowledgeTagSelector`.
- Books: `BookCard`, `BookFilters`, `BookAccessBadge`, `BookTableOfContents`,
  `BookForm`, `ChapterForm`.

### Pages
- `src/pages/knowledge/KnowledgeCreate.jsx` (`/agriculture/knowledge/create`),
  `KnowledgeEdit.jsx` (`/agriculture/knowledge/:id/edit`) — authoring + workflow.
- `src/pages/books/BooksLibrary.jsx` (`/agriculture/books`),
  `BookDetail.jsx` (`/agriculture/books/:id`),
  `BookReader.jsx` (`/agriculture/books/:id/read`),
  `ChapterReader.jsx` (`/agriculture/books/:id/chapter/:chapterId`),
  `MyLibrary.jsx` (`/agriculture/books/my-library`),
  `AgricultureSearch.jsx` (`/agriculture/books/search`).

### Routes created
`/agriculture/knowledge/create`, `/agriculture/knowledge/:id/edit`,
`/agriculture/books`, `/agriculture/books/my-library`,
`/agriculture/books/search`, `/agriculture/books/:id`,
`/agriculture/books/:id/read`, `/agriculture/books/:id/chapter/:chapterId`
(all under OrgGuard). Static routes (create, my-library, search) registered
before dynamic id routes.

### Audit events (existing `logAudit`)
knowledge.create, knowledge.update, knowledge.submit_review, knowledge.review,
knowledge.publish, knowledge.archive; book.create, book.update, book.submit_review,
book.approve, book.publish, book.archive; chapter.create, chapter.update,
chapter.delete; book.author.add.

### Subscription integration
Reuses the existing Subscription + SubscriptionPlan entities (no second system).
- FREE → immediately readable.
- SUBSCRIPTION → readable only when `hasActiveSubscription` is true.
- PURCHASE → entitlement architecture prepared (BookAccess) but NOT simulated;
  no payment provider connected, so the reader shows "Purchase unavailable —
  payment integration pending" and never marks a purchase successful.

### AI integration
AI Farmer can ground answers in published AgricultureKnowledge and published
Book chapters. The augmented prompt adds a PUBLISHED KNOWLEDGE SOURCES block and
requires SOURCE/VERIFIED KNOWLEDGE, UNCERTAINTY, MISSING INFORMATION and NEXT
ACTION. No fabricated sources, doses, diagnoses or prices. Animal-health
safety boundary preserved.

### Agriculture dashboard
Upgraded `src/pages/Agriculture.jsx` to show real DB counts only: published
knowledge, published books, my books, active subscription status, featured
knowledge, total records. Missing data shows "—" / empty states — no fabricated
numbers.

### Search
`/agriculture/books/search` searches real records across knowledge, books,
chapters, crops and livestock (server-side `$regex`). Loading, empty and error
states included.

### i18n
New nav keys (nav.books, nav.my_library, nav.agri_search) added to all four
dictionaries (en, fr, sw, rn). Existing keys untouched. Page bodies remain
English with the existing fallback strategy.

### Empty / loading / error states
Every new page has: loading spinner, professional empty state ("No published
books yet", "Your library is empty", "No results"), and error messaging. No
fictional books or knowledge are generated automatically.

### Build result
`npm run build` → **passes** (exit 0).

### Known limitations
- No payment provider connected (purchase shows pending, never confirmed).
- Server-side subscription/purchase enforcement (beyond RLS) awaits Builder+
  backend functions; access is resolved client-side via readingService today.
- Page body strings are English (nav keys localized; full body localization is
  a follow-up).
- `searchKnowledge`/`searchBooks` use `$regex` (server scan) — kept behind a
  search term and limited to published records.

### Next recommended increment
- Wire a real payment provider behind BookAccess purchase.
- Backend functions to enforce publish approval + subscription/purchase access
  server-side.
- Full content localization (knowledge/book bodies in fr/sw/rn).

---

## PHASE 3.2 — SUBSCRIPTION + AGRICULTURE CORE ✅ Complete (prior)

## Phase 3.2 — Subscription + Agriculture Core ✅

### Objective
Deliver the subscription service layer (plan management, subscribe / upgrade /
downgrade / cancel / reactivate / history) and the Agriculture operating core
(seasons → crop cycles → activities → harvest → finance → planning → AI farmer),
reusing the existing Farm/Field entities, organization-scoped RLS, RBAC, audit
logging and i18n. No fabricated data; missing integrations are honestly marked.

### Entities created (Agriculture Core)
- `FarmSeason` — org/farm scoped; status planned/active/completed/cancelled.
- `CropCycle` — links farm → field → season → crop; full status lifecycle.
- `FarmActivity` — activity types (land prep, planting, irrigation, fertilization,
  weeding, spraying, pruning, scouting, harvesting, storage, transport, other).
- `HarvestRecord` — quantity, unit, quality grade, storage, estimated value.
- `FarmExpense` — category, amount, currency, date, supplier.
- `FarmIncome` — category, amount, currency, date, buyer.

### Entities extended (Subscription)
- `SubscriptionPlan` — tiers, billing intervals, features, limits, trial_days.
- `Subscription` — status, payment_status, provider, billing_period, dates,
  auto_renew, cancellation, features_snapshot.

All new operational entities carry **organization-scoped RLS**
(`data.organization_id == user.data.organization_id` or platform admin) —
identical to the existing Farm/Crop/Livestock pattern. Subscription is
**user-scoped** (`subscriber_id == user.id` or admin). No RLS weakened.

### Services
- `src/lib/subscription.js` — `getSubscription`, `getSubscriptionPlans`,
  `getSubscriptionHistory`, `requestSubscription`/`subscribeToPlan`,
  `changePlan`/`upgradeSubscription`/`downgradeSubscription`, `cancelSubscription`,
  `reactivateSubscription`, feature gating (`hasFeature`), date math, labels.
- `src/lib/agriculture.js` — enum option lists + scoped CRUD helpers for seasons,
  crop cycles, activities, harvest, expenses, income; server-side
  `financeTotals` (aggregate sums — never computed in JS).
- `src/lib/agricultureAI.js` — real-record context builder + structured LLM
  prompt (KNOWN DATA / RECOMMENDATION / UNCERTAINTY / MISSING INFORMATION);
  refuses unsafe chemical/diagnostic instructions; `useAgricultureAI` hook.

### Pages created
- Subscription: `src/pages/subscription/Plans.jsx`, `History.jsx`,
  `src/components/subscription/CancelSubscriptionDialog.jsx`.
- Agriculture: `src/pages/farm/Seasons.jsx`, `CropCycles.jsx`, `Activities.jsx`,
  `Harvest.jsx`, `Finance.jsx`, `Planning.jsx`, `AIFarmer.jsx`.
- `src/pages/AgricultureKnowledgeDetail.jsx` (knowledge record detail).

### Routes created
- `/subscription/plans`, `/subscription/history` (account-scoped, always reachable).
- `/agriculture/knowledge/:id`, `/agriculture/seasons`, `/agriculture/cycles`,
  `/agriculture/activities`, `/agriculture/harvest`, `/agriculture/finance`,
  `/agriculture/planning`, `/agriculture/ai` (all under OrgGuard — org-scoped).

### Subscription capabilities
1. View available plans ✅  2. View current subscription ✅
3. Subscribe ✅  4. Upgrade ✅  5. Downgrade ✅  6. Cancel ✅
7. Reactivate ✅  8. View history ✅
9. Status handling (trial/active/past_due/cancelled/expired/suspended/pending) ✅
10. Start/end/renewal dates ✅
11. Billing interval (weekly/monthly/yearly) ✅

### Agriculture capabilities (flow)
Farm → Field → Season → Crop Cycle → Farm Activities → Harvest → Farm Finance →
Planning (connects season, fields, crops, cycles, activities, tasks, expected
harvest). Each module: farm picker, create/delete, status, empty states, audit.
Finance shows Revenue / Expenses / Net from server-side aggregates only.

### Audit events (existing `logAudit`)
`subscription.create`, `subscription.cancel`, `subscription.reactivate`,
`season.create/update/delete`, `crop_cycle.create/delete`, `activity.create/update/delete`,
`harvest.create/delete`, `farm_expense.create`, `farm_income.create`,
`ai.guidance.request`. (Agriculture AI uses `InvokeLLM` — no fabricated data.)

### i18n
New navigation keys for all agriculture + subscription modules added to all four
dictionaries (en, fr, sw, rn). Page bodies remain English with the existing
fallback strategy (full content localization is a documented follow-up).

### Security / RLS status
- Agriculture operational records: org-scoped RLS (unchanged pattern). OrgGuard
  gates all agriculture routes. No frontend-only authorization.
- Subscription: user-scoped (owner or admin). Account routes reachable during
  onboarding; operational routes behind OnboardingGuard + OrgGuard.
- AgricultureKnowledge: read open; write admin-only (unchanged).

### Payment integration status
**Integration pending.** No payment provider is connected. Free plans activate
immediately; paid plans start a trial with `payment_status: "pending"`. The
service exposes an abstract request/cancel/reactivate surface so a provider can
be plugged in later without UI changes. No successful payments are simulated.

### AI integration status
AI Farmer uses the platform `InvokeLLM` with a structured, real-record context
prompt. It clearly separates KNOWN DATA / RECOMMENDATION / UNCERTAINTY / MISSING
INFORMATION and refuses unsafe diagnoses/chemical rates. It is advisory only.
No fake weather, market prices, crop yields or disease predictions.

### Build result
`npm run build` → **passes** (exit 0, no errors).

### Known limitations
- Payment provider not connected (honest "pending" states).
- Agriculture page content strings are English (nav keys localized; full body
  localization is a follow-up).
- Certificate eligibility + subscription mutations are enforced client-side
  before RLS-permitted writes; a Builder+ backend function is the recommended
  hardening for data-layer enforcement.

### Next recommended increment
- Wire a real payment provider (Stripe) behind the existing subscription surface.
- Dashboard personalization (role-aware Home variants).
- Backend functions for subscription + agriculture server-side validation.

---

## PHASE 3.1 — NAVIGATION FOUNDATION ✅ Complete (prior)

## Navigation Foundation ✅

### Objective
Centralize, role/permission/organization-aware navigation so every authenticated
user can move from the main navigation into every REAL module. Navigation
visibility is NOT a security boundary — ProtectedRoute, OrgGuard and RLS remain
the authoritative controls.

### Files created
- `src/components/shared/NavBreadcrumbs.jsx` — auto breadcrumb trail from central labels.

### Files modified
- `src/lib/navigation.js` — rewritten as the centralized config (groups with
  `children`, `access` model, `status`, plus helpers).
- `src/components/AppLayout.jsx` — collapsible role-aware sidebar, placeholder
  badges, active parent/child highlighting, profile + logout, auto breadcrumb in
  top bar; mobile drawer + mobile bottom bar preserved.
- `src/pages/ModulePlaceholder.jsx` — "Coming Soon" status, module name, nav path,
  central breadcrumb; no fake data.
- `src/PROJECT_STATUS.md`.
- `src/App.jsx` — no change (all real routes already registered in Increments A/B;
  static livestock category routes rank before `/livestock/:id`).

### Routes connected (all real modules)
Dashboard `/`, Executive `/executive`, Organizations `/organization`, My Farm `/farm`,
Fields `/fields`, Crops `/crops` (+`/:id`), Livestock `/livestock` (+`/:id`), the 8
livestock category routes `/livestock/{cattle,goats,sheep,pigs,poultry,rabbits,fish,bees}`,
Animal Health `/health`, Feed `/feed`, Inventory `/inventory`, Tasks `/tasks`,
Weather `/weather`, Agriculture `/agriculture`, Crop Knowledge `/agriculture/knowledge`,
Academy `/academy`, `/academy/courses`(+`/:courseId`), `/academy/lessons/:lessonId`,
`/academy/my-learning`, `/academy/assessments/:assessmentId`, `/academy/certificates`,
`/certificates/:verificationId`.

### Navigation sections (12 groups)
Dashboard (leaf), Executive, Farm Operations, Agriculture, Livestock, Academy, AI,
Marketplace, Processing, Finance, Community, Administration.

### Role-based visibility (access model)
- `authenticated: true` → any logged-in user (Dashboard, Farm Operations, Agriculture,
  Livestock, Academy, AI, Marketplace, Processing, Community).
- `roles: ["executive","admin"]` → Executive group.
- `roles: ["admin"]` → Administration group.
- `roles: ["executive","admin","finance"]` → Finance group.
- `hasRole("admin")` = Base44 platform admin (`user.role === "admin"`); other role
  tokens match resolved persona / `org_role` / `user_type`. Reuses existing
  `isPlatformAdmin`, `resolvePersona`, `can()` — no parallel RBAC.
- `filterNavigationForUser(navigation, user, organization, permissions)` is the
  public filter; `getNavForUser(user)` wraps it for the sidebar.

### Security
- Navigation visibility never authorizes access. RLS, OrgGuard, ProtectedRoute,
  RBAC (`can()`), audit logging all unchanged.
- Org-scoped operational modules remain under `OrgGuard`; Academy (user-scoped)
  remains outside `OrgGuard`. No RLS weakened.
- Unauthenticated users see no app navigation (redirected to login).

### Placeholder handling
AI, Marketplace, Processing, Finance, Community, Administration sub-pages remain
`status: "placeholder"` and route to `/m/:key` (or `/assistant`, `/settings`) →
`ModulePlaceholder`, which shows "Coming Soon" + module name + status + nav path.
No future module deleted; no fake data/CRUD.

### Active route logic
`isPathActive(path, current)` (exact for `/`, prefix otherwise) + longest-prefix
child match via `bestChildForPath` / `findNavItemByPath`. E.g. `/livestock/cattle`
→ Livestock group active, Cattle child active; `/academy/courses/123` → Academy
group active, Courses child active; `/agriculture/knowledge` → Agriculture group,
Crop Knowledge active.

### Breadcrumbs
`getBreadcrumbsForPath(path)` derives `Dashboard → [Group] → Item` from central
labels; `NavBreadcrumbs` component wraps it (used in top bar + ModulePlaceholder).
Existing per-page breadcrumbs remain consistent with central labels.

### Testing notes
- Unauthenticated → redirected to login (no nav).
- Farmer / farm manager / academy learner → see authenticated groups; admin-only
  groups hidden (RLS still enforces data isolation).
- Executive → sees Executive + Finance groups.
- Admin → sees all groups.
- `/livestock/:id` no longer captures `/livestock/cattle` (static routes rank first
  in React Router v6).
- Placeholders render "Coming Soon"; mobile drawer + bottom bar + active states work.

### Build
`npx vite build` → **passes, exit 0, no errors.**

### Known limitations
- Navigation visibility is UX only; a user who knows a URL can still reach a
  route (ProtectedRoute/OrgGuard/RLS gate the actual access).
- "finance" role token has no matching platform role yet; Finance nav currently
  surfaces only for admin/executive.

## Phase 3.1 — Increment B: Livestock Extensions + Academy Foundation ✅ (prior)

## Phase 3.1 — Increment B: Livestock Extensions + BYV Global Cadet Academy ✅

### PART 1 — LIVESTOCK EXTENSIONS
**Architecture:** Reuses the existing `Livestock` entity — no new livestock entities.
Category pages are **filter contexts** over the existing data (server-side `species` filter,
RLS still enforces organization isolation on top).

- New reusable component `src/components/livestock/LivestockCategory.jsx` (receives `species`).
- 8 category routes (static paths ranked above `/livestock/:id` by React Router v6):
  `/livestock/cattle`, `/goats`, `/sheep`, `/pigs`, `/poultry`, `/rabbits`, `/fish`, `/bees`.
- Each page: header + description + Add, summary cards (Total Animals / Active / Healthy /
  Under Treatment — computed from real `count` sums, no fabricated numbers), filters
  (Search, Status, Gender, Health — only fields the Livestock schema supports), responsive
  table (desktop) + card list (mobile), click-through to existing `/livestock/:id` detail,
  category-aware empty state ("No cattle found…").
- `bees` added to `SPECIES_OPTIONS` (needed to record bee colonies via the existing form).
- Livestock category metadata centralized in `src/lib/livestockCategories.js`.
- Read-only category browsing → no new audit events (per instruction).

### PART 2 — BYV GLOBAL CADET ACADEMY
**Flow:** Browse → Course → Enroll → Lesson → Progress → Assessment → Completion → Certificate.

- 8 routes: `/academy`, `/academy/courses`, `/academy/courses/:courseId`,
  `/academy/lessons/:lessonId`, `/academy/my-learning`, `/academy/assessments/:assessmentId`,
  `/academy/certificates`, `/certificates/:verificationId` (verification).
- Academy Dashboard (real data: my courses, in-progress, completed, upcoming assessments,
  certificates; empty states everywhere).
- Course browse + enroll; Course detail (lessons ordered, assessments, progress, certificate
  eligibility). Admin: create/edit courses, lessons, assessments.
- Lesson view: Markdown content rendered with `react-markdown`, Complete / Previous / Next,
  progress recomputed from completed lessons (no arbitrary %).
- Assessment: real questions, server-truthful grading (`submitAssessment` compares answers
  to stored `correct_index`, computes score, persists `AssessmentAttempt` with pass/fail).
- **Certificate rule (enforced):** issued ONLY when all published lessons completed AND
  (no assessment OR a passing attempt exists). `issueCertificate` verifies eligibility before
  creating; duplicate-issue prevention; unique `verification_id` generated. No certificate
  is created for merely viewing/clicking complete. Verification page shows only real data.

### Navigation
- Livestock category: Dashboard + 8 species (real) + Animal Health (real); remaining
  (Diseases, Prevention, Treatment, Breeding, etc.) stay `/m/*` placeholders (future).
- Education: Academy Dashboard, Courses, My Learning, Certificates (real) + Experts
  (placeholder). Dead academy sub-links superseded by the real flow were removed.

### Files created (Increment B)
- Entities: `Course`, `Lesson`, `Enrollment`, `Assessment`, `AssessmentAttempt`, `Certificate`.
- Lib: `src/lib/academy.js`, `src/lib/livestockCategories.js`.
- Components: `src/components/livestock/LivestockCategory.jsx`,
  `src/components/academy/CourseCard.jsx`, `CourseForm.jsx`, `LessonForm.jsx`, `AssessmentForm.jsx`.
- Pages: `src/pages/academy/` → `AcademyDashboard`, `Courses`, `CourseDetail`, `LessonView`,
  `MyLearning`, `AssessmentTake`, `Certificates`, `CertificateVerify`.

### Files modified (Increment B)
- `src/App.jsx` (9 new routes + imports; removed stale duplicate `/weather` placeholder).
- `src/lib/navigation.js` (livestock + education categories).
- `src/lib/constants.js` (added `bees` to SPECIES_OPTIONS).
- `src/PROJECT_STATUS.md`.

### Entities created
Course, Lesson, Enrollment, Assessment, AssessmentAttempt, Certificate (6 genuinely new).

### Entities reused
Livestock (category views), AuditLog (academy events), all existing operational entities.

### Routes created (new)
Livestock: 8. Academy: 8. Total: 16 new routes.

### Security — Authentication / RBAC / RLS / Org isolation
- All new routes under `ProtectedRoute` (authenticated). Academy routes are **user-scoped**
  (not org-scoped) — learning is personal and cross-org by design; placed outside `OrgGuard`.
- Livestock category routes under `OrgGuard` (org-scoped operational data; existing Livestock
  RLS unchanged — `data.organization_id` match or admin).
- Academy RLS (per entity):
  - Course/Lesson/Assessment: read = published-or-author-or-admin; write = admin only.
  - Enrollment/AssessmentAttempt: read = own user or admin; create = own user;
    update = own user or admin (attempts: admin only); delete = admin.
  - Certificate: read open (all authenticated — enables verification); create = own user;
    update/delete = admin.
- RBAC: academy content management gated to platform admin (RLS + UI). No parallel role
  system — reuses existing `isPlatformAdmin`.
- Organization isolation: preserved on all existing org-scoped entities (unchanged).
  Academy data is user-isolated, not org-isolated (intentional).

### Audit — new events
`course.create`, `course.update`, `lesson.create`, `assessment.create`,
`assessment.submit`, `certificate.issue`. Reuses existing `logAudit` mechanism.

### Data integrity
- Duplicate enrollment prevented (checked before create).
- Duplicate certificate prevented (checked before create).
- Lesson order enforced (sorted by `order`).
- Assessment validation (≥1 question, ≥2 options each).
- Certificate eligibility verified before issuance; evidence snapshot stored
  (completed_lessons_count, course_lessons_count, assessment_score, attempt_id).
- Safe deletes: enrollment delete = admin only; certificate delete = admin only.
- Loading / empty / error states on every flow.

### Build result
`npx vite build` — **passes** (exit 0, no errors).

### Known limitation (honest)
Certificate issuance eligibility is verified client-side in `issueCertificate` before the
RLS-permitted create. A server-side issuance function (Builder+ backend function) is the
recommended hardening so eligibility is enforced at the data layer, not just the client.
Self-issue is scoped to the user's own certificate (`data.user_id = {{user.id}}`) and stores
completion evidence for verification.

### Remaining placeholders (future increments — intentionally left)
AI workspace, Marketplace, Processing, Finance, Community, Advanced Education, Advanced
Livestock Health, Global Analytics, Executive AI, Livestock Diseases/Prevention/Treatment/
Breeding/Reproduction/Nutrition/Feed Formulation/Housing/Production, Administration sub-pages,
Experts — all still route to `/m/:key` → `ModulePlaceholder`.

## Phase 3.1 — Increment A: Farm Workspace + Agriculture ✅ (prior)

> Phase 3.0 (Global Foundation) and Phase 2 (Operational Agriculture) remain complete and untouched.

## Phase 3.1 — Increment A (this release): Real routing + Farm Workspace + Agriculture

### Navigation audit
Full audit of all 11 nav categories performed. ~60 nav items; before this increment
only ~10 routed to real pages, the rest opened `ModulePlaceholder`. See chat report.

### Real routes created (replacing placeholders)
- `/fields` → **Fields** page (real Field CRUD, org-scoped, under OrgGuard).
- `/weather` → **Weather** page (real shell — no fake data; clear "service pending"
  state until a weather provider is connected; lists farm locations awaiting data).
- `/agriculture` → **Agriculture** hub (workspace dashboard; 1 live section + 9
  clearly-labelled planned sections; live knowledge-record count from DB).
- `/agriculture/knowledge` → **Crop Knowledge** (real AgricultureKnowledge CRUD,
  admin-authored, review-status + source labelling, no fabricated claims).

### Farm Workspace (Step 4) — verified + extended
- My Farm, Crops (+detail), Livestock (+detail), Health, Feed, Inventory, Tasks,
  Organization, Executive, Dashboard — **preserved unchanged** (CRUD, RLS, RBAC,
  forms, filters, search, loading/empty/error states intact).
- **Fields** (new): card grid, farm filter, search, create/edit/delete,
  irrigation-status + disease-risk badges, audit-logged.
- **Weather** (new): pending-state shell, farm-location list.
- Internal navigation: Farm → Field → Crop → Crop detail already wired
  (CropForm selects farm → field); Fields page links via breadcrumb to Farm Operations.

### Agriculture module (Step 5) — built
- New `AgricultureKnowledge` entity: title, category, crop, country, language,
  description, steps[], requirements[], risks[], season, soil, water, fertilizer,
  pests, diseases, prevention, harvest, post_harvest, source, review_status,
  last_reviewed. RLS: read = all authenticated; create/update/delete = admin only.
- Knowledge page enforces: reviewed/published records **must cite a source**
  (blocks save otherwise). No fabricated scientific content; clear empty state.
- Agriculture hub shows live vs planned sections (no fake module pages).

### Breadcrumbs (Step 16)
- New reusable `src/components/shared/Breadcrumbs.jsx` used on Fields, Weather,
  Agriculture hub, Crop Knowledge.

### Audit logging (Step 18)
- New audit events: `field.create/update/delete`, `knowledge.create/update/delete`.

### Files created
- `base44/entities/AgricultureKnowledge.jsonc`
- `src/components/shared/Breadcrumbs.jsx`
- `src/components/fields/FieldForm.jsx`
- `src/components/agriculture/KnowledgeForm.jsx`
- `src/pages/Fields.jsx`, `src/pages/Weather.jsx`
- `src/pages/Agriculture.jsx`, `src/pages/AgricultureKnowledge.jsx`

### Files modified
- `src/App.jsx` (new routes + imports)
- `src/lib/navigation.js` (Fields → `/fields`; Agriculture Hub + Crop Knowledge real routes)
- `src/PROJECT_STATUS.md`

### Database entities
- New: `AgricultureKnowledge` (read all / write admin).
- Existing Field entity reused (no schema change).

### Permissions / RLS verification
- Fields page sits under OrgGuard; Field entity keeps org-scoped RLS (unchanged).
- AgricultureKnowledge: read open to all authenticated users; writes admin-only
  (RLS enforces; UI additionally hides create/edit/delete for non-admins).
- No RLS weakened; RBAC matrix untouched.

### Build result
`npx vite build` — **passes** (exit 0, no errors).

### Remaining placeholders (intentionally future-phase)
Livestock sub-categories, Education/Academy, AI workspace, Marketplace, Processing,
Finance, Community, Administration sub-pages — all still route to `/m/:key` →
`ModulePlaceholder`. These are scheduled for Increments B–E.

## Phase 3.0 — Global User, Geography, Localization, Subscription & Navigation Foundation ✅ (prior)

> Phase 2 (Operational Agriculture Foundation) remains complete and untouched.
> Phase 3.0 is delivered incrementally; this is the first increment.

## Phase 3.0 — Increment 1 (this release)

### 3A — Global Navigation Architecture ✅
- Replaced the flat 20-item nav with a **categorized, role-aware** architecture
  (`src/lib/navigation.js`): 11 categories (Executive, Farm Operations, Agriculture,
  Livestock, Education/Academy, AI, Marketplace, Processing, Finance, Community,
  Administration) with per-category persona audiences.
- Persona resolver (`src/lib/persona.js`) maps `user.role` / `user.data.user_type` /
  `user.data.org_role` → a single persona used for nav + dashboard gating.
- `AppLayout` now renders grouped nav sections (desktop rail + mobile sheet);
  mobile bottom bar is persona-aware (executives get Executive Center elevated).
- Not-yet-built modules route to `/m/:key` → `ModulePlaceholder` (resolves its label
  from the nav config). All existing operational routes and the Executive Center
  are preserved.

### 3B — User Profile entity ✅
- New `UserProfile` entity (extends the built-in User, does NOT duplicate auth):
  user_type, professional_role, experience_level, country/currency/timezone,
  preferred_language, onboarding_status/step, location fields, interests/goals,
  farm/subscription linkage. Owner-or-admin RLS.

### 3E — Language / i18n foundation ✅
- `I18nProvider` (`src/i18n/index.jsx`) + 4 dictionaries (en, fr, sw, rn) wired into
  `App.jsx` (inside `AuthProvider`). Language resolves from user profile →
  localStorage → `en`; changes persist via `base44.auth.updateMe`.
- `LanguageSwitcher` in the top bar. Core-shell strings are key-backed; full
  per-item nav localization is a documented follow-up (needs native-speaker review
  for Kiswahili/Kirundi — see notes in `src/i18n/sw.js`, `rn.js`).

### 3G — Subscription architecture ✅
- `SubscriptionPlan` + `Subscription` entities (org-aware RLS) +
  `src/lib/subscription.js` (plan listing, feature gating via features_snapshot,
  `subscribeToPlan` — free → active, paid → trial; **no fake payments**).

### 3C — Country / geography foundation ✅
- `Country`, `AdministrativeUnit` entities (configurable per-country admin
  hierarchies — no hard-coded "Province/District" terminology).
- `src/lib/countries.js` = single source of truth (6 launch countries,
  currencies, level-1 unit seeds). Seeded: **6 countries, 6 plans, 76 admin units**.
- `Farm` extended additively with `country_code` + 5 admin-level fields + locality
  (safe migration — existing records preserved).

## Build / verification
- `npx vite build` — **passes** (no errors) after fixes (i18n provider moved to
  `.jsx` per JSX-in-`.js` restriction; NavItem JSX brace fix).

## Phase 2 — Operational Agriculture Foundation ✅ Complete

## Completed in Phase 2

### Security foundation (critical fix)
- **Organization-aware tenant isolation** replaces owner-only RLS. Every operational record now carries `organization_id`; RLS enforces `data.organization_id == user.data.organization_id` (platform admins bypass) on read/create/update/delete for **all** operational entities.
- **Organization + membership model:** `Organization` (tenant root) + `OrganizationMember` (roster). Creating an org makes the creator its `org_admin` and stores the active org on the user (`data.organization_id`, `data.organization_name`, `data.org_role`).
- **RBAC architecture:** 13 roles × ~30 permissions matrix (`src/lib/permissions.js`) with a `can(user, perm)` helper for least-privilege UI gating. Platform RLS remains the authoritative isolation control; per-permission backend enforcement is the prepared ABAC foundation.
- **OrgGate / OrgGuard** route guard: operational modules show a setup prompt until the user has an active org, so no operational record is ever created without an org scope.

### Operational CRUD modules (real, not placeholder)
| Module | Entity | CRUD | Search/Filter | Detail | Relationships |
|---|---|---|---|---|---|
| Crops | `Crop` (+`Field`) | ✅ create/read/update/delete | name search, stage, status | Crop detail page | farm → field → crop → tasks |
| Livestock | `Livestock` | ✅ create/read/update/delete | name search, species, health | Livestock detail page | farm → animal/group → health, feed, tasks |
| Health | `HealthRecord` | ✅ create/read/delete | search, status | (list) | livestock, animal group, farm |
| Feed | `FeedType`, `FeedRecord` | ✅ create/read/delete (both) | — (tabs) | — | feed type → feeding record → animal/group |
| Inventory | `InventoryItem`, `InventoryTransaction` | ✅ create/read/update/delete | search, category | item → movement history | movements trace stock_in/out/adjustment/transfer |
| Tasks | `Task` | ✅ create/read/update/delete | status, module | — | links to crop/livestock/health/inventory |

### Dashboard (real data)
Live stat grid: Total crops, Active fields, Livestock, Health alerts, Low feed, Low inventory, Open tasks — all from the database with empty states. Existing bento (crop monitoring, livestock summary, finance, task queue) preserved and driven by real data.

## Preserved from Phase 1
Auth, navigation shell, command-center design system, My Farm (now org-scoped), documentation.

## Database Entities

**Existing (modified for org scope + new fields):** Organization, Farm, Field, Crop, Livestock, Task.
**New:** OrganizationMember, HealthRecord, FeedType, FeedRecord, InventoryItem, InventoryTransaction.

## RLS Changes
All operational entities moved from owner-based to org-scoped:
`{ read/create/update/delete: data.organization_id == user.data.organization_id OR platform admin }`.
OrganizationMember management restricted to `org_admin`/platform admin within their own org.

## RBAC Roles
platform_admin, org_admin, farm_manager, farmer, livestock_keeper, agronomist, veterinarian, worker, trainer, student, buyer, seller, supplier.

## Known Limitations
- **Single active org per user.** A user holds one `data.organization_id`; multi-org membership is a future enhancement.
- **Invited members** are recorded with status `invited`; linking an invited email to a real registered user account is manual (user registers, admin confirms membership).
- **Per-permission enforcement** is at the UI layer (`can()`); the data layer enforces org isolation + platform admin. Full per-permission ABAC backend is a future phase.
- **Pre-Phase-2 records** created without `organization_id` are invisible under the new org-scoped RLS (correct security behavior). Recreate them within an org.
- Health module is **observation-only** — no AI diagnosis, no prescriptions (per the No Fake AI rule).
- No file uploads yet (health attachments field exists on schema but no upload UI).

## Known Limitations (Phase 3.0 increment 1)
- **Nav labels are English** in the nav config; only core-shell strings are i18n-keyed
  so far. Full per-item localization (Kiswahili/Kirundi) is a follow-up requiring
  native-speaker review.
- **Onboarding flow not built yet** — persona/user_type is read from profile/org_role;
  the guided multi-step onboarding (3H) and a Profile/Settings page are next.
- **No payment processing** — subscriptions record state only (free → active, paid →
  trial); payment-provider integration is a future phase.
- **UserProfile entity exists but no UI** writes to it yet (onboarding will populate it).

## Next increment (Phase 3.0 continued)
- Onboarding flow (3H) — resumable multi-step, populates `UserProfile`.
- Profile + Settings pages (language, country, currency, location).
- LocationPicker component (3D) — manual hierarchy selection + optional GPS.
- Subscription selection page (3G UI).
- Role-aware dashboard variants (3M).
- Country/location selector wired into Create Organization (3L) and Farm forms.