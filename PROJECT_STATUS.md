# GoCabxi — Project Status Report

> Audit date: 2026-12-25 (full audit) · Feature status updated: 2027-01-02 · Branch: `fix/login-redirect`
> This is a point-in-time snapshot. Companion files: [PROJECT_ARCHITECTURE.md](PROJECT_ARCHITECTURE.md), [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md), [KNOWN_ISSUES.md](KNOWN_ISSUES.md).

Status labels: **COMPLETED · IN PROGRESS · PENDING · BLOCKED · NEEDS FIXING · NEEDS VERIFICATION**

---

## 1. Project overview
GoCabxi is a **cab-booking web application** for intercity and local rides in India (rupee fares, IST times). It is the **web front end only**: all business data comes from an external backend, the **GoCabxi API** (`https://api.gocabxi.com`, Swagger at `/api/docs`). There is no database and no server business logic in this repository, and no native mobile app.

The app serves five audiences from one Next.js codebase:
- **Marketing / public site** — home, routes, blog, legal pages, contact.
- **Customer app** — OTP login, search → select car → book → pay → track → account/trips/invoices.
- **Admin panel** (`/admin`) — bookings, dispatch, trips, payments, pricing, cities, vehicles, roles, settings, health.
- **Vendor portal** (`/vendor`) — details, vehicles, drivers, booking offers, earnings and settlements.
- **Driver web portal** (`/driver`) — mobile-style sign-in, profile, trips and trip actions.

## 2. Technology stack
| Layer | Choice |
|---|---|
| Framework | **Next.js 16** (App Router, Partial Prerendering, middleware named `proxy.ts`) |
| UI runtime | **React 19.3** |
| Language | **TypeScript 5** (strict; `@/*` → `src/*`) |
| Styling | **Tailwind CSS 4** + `tw-animate-css`, shadcn primitives, `@base-ui/react` |
| Data/state | **TanStack Query 5** (server state), **Zustand 5** (local UI state), React Context (`TripProvider`) |
| Forms | **react-hook-form 7** + **Zod 4** (`@hookform/resolvers`) |
| HTTP | Native `fetch` wrapped by `shared/api/*` (no axios) |
| Icons | `lucide-react` via a wrapper `components/icons/Icon` |
| Payments | **Razorpay** (public key id in browser; order created by the API) |
| Misc | `swiper` (carousels) |

No test framework, no map/geolocation library, no email provider are installed.

## 3. Architecture summary
Strict one-directional flow (see [PROJECT_ARCHITECTURE.md](PROJECT_ARCHITECTURE.md)):

```
Component (UI) → feature hook (useQuery/useMutation) → api/<x>.queries.ts
  → api/<x>.service.ts → shared/api/gocabxi-client.ts → https://api.gocabxi.com/api/v1/...
```

- Code is organised by **feature** under `src/features/<x>/` (api · hooks · components · utils · schemas · types).
- The project is **mid-migration** from its own Next.js `/api/*` routes to **direct browser → GoCabxi API** calls. Auth, service-types, bookings, payments, **admin** and **contact** are migrated; **cities** and **quotes** are not.
- Auth tokens live in `localStorage` (`gocabxi:tokens`), separate pairs for customer (also used by the vendor portal), admin and driver; `proxy.ts` gates private routes with a non-secret "signed-in" cookie marker, and `/driver` checks the saved login in the browser (the API token is the real guard).

## 4. Health check results (audit of 2026-12-25)
> Since then only `tsc` (passes, 2026-12-31) and ESLint on changed files have been run. The build and full lint have not been re-run.
| Check | Result |
|---|---|
| `npx tsc --noEmit` | ✅ **PASS** (0 errors) |
| `npx next build` | ✅ **PASS** (all routes compiled) |
| `npx eslint` | ❌ **FAIL** — 2 errors, 2 warnings (see KNOWN_ISSUES.md) |
| Dependencies installed | ✅ `node_modules` present |
| Automated tests | ⚠️ **None exist** |
| Live API / browser smoke test | **NEEDS VERIFICATION** (not run in this audit — requires a live API + credentials) |

## 5. Feature status

### COMPLETED (code present, type-checks, builds)
- **Auth** — customer OTP (request/verify), `me`, logout, token refresh; admin password login with real admin-rights check (`GET /admin/settings`). *(Live round-trip = NEEDS VERIFICATION.)*
- **Public / marketing** — home, about, routes list + city-to-city route pages, blog (+categories), legal pages (privacy, terms, cancellation), sitemap.
- **Search → Book → Pay flow** — service-type tabs, `/search` car selection (sort + category filter), `/book` checkout with mobile OTP, Razorpay payment panel.
- **Customer account** — live-trips list + detail, trip detail, invoice, profile, support.
- **Admin (API-connected)** — bookings list (date-range + status + reference/mobile filters) , payments, pricing rules (+ filters, fare preview), cities, vehicle categories, roles/permissions view, settings, system health.
- **Tracking** — `/track-ride` with status timeline + driver card (no live map). A signed-in customer's trip page has live tracking (LT1, below).
- **Vendor portal V1–V7** — OTP sign-in (V1–V2), details and submit for approval, vehicles (V3a), drivers (V3b), offers inbox (V4), assign / reassign / release (V5), dashboard (V6), earnings and settlements (V7). Committed. **NEEDS VERIFICATION** with a real vendor account.
- **Driver portal D1** — OTP sign-in limited to accounts the API accepts on `/driver/profile`; home and profile in a mobile app layout. Committed.
- **Driver portal D2** — read-only trips list and trip details. Committed. Response field names are NOT CONFIRMED.
- **Driver portal D3** — accept, on the way, arrived, start (customer code and odometer), complete and report a problem; the phone's Back button returns to the list. Committed. Statuses and answers are NOT CONFIRMED; tested with mocked data only.
- **Driver trip details, customer start code and driver card (D3b)** — driver: pickup, drop, passengers, customer (tap to call), vehicle and special notes come from the trips list (the status and the next step still come from the details), and "Trip history" replaces the raw events. Customer trip page: "Start code" card while the API sends `trip.startOtp`, "Your driver" card, a refresh every 45 seconds while the booking is paid and waiting for a driver, or a driver is assigned and the trip is not over, and no "Includes 0 km." Committed. Tested with mocked data only, at 390, 820 and 1280 px. Confirmed from the backend source (the live server may differ): the trips list's `reference`, `status` (booking status), `serviceType`, `pickupAt`, `returnAt`, `pickup.address`, `drop.address`, `passengers`, `passenger.name`, `passenger.mobile`, `specialNotes`, `vehicle.registrationNumber`, `assignedAt`; the trip details' `reference`, `bookingStatus`, `status` (trip status), `pickupAt`, step times, odometer readings, km, charges and `events[]` (`type`, `note`, `actorType`, `at`); the booking's `assignment.driver.name` and `.mobile`, `assignment.vehicle.registrationNumber`, `.make`, `.model` and `.color`, `assignment.assignedAt`, and `trip.status`, `startOtp`, `arrivedAt`, `startedAt`, `completedAt`. Event types: `assigned`, `confirmed`, `en_route`, `arrived`, `started`, `completed`, `cancelled`, `exception_resolved`, and `exception:` followed by `breakdown`, `delay`, `customer_issue`, `accident` or `other`.
- **Admin vendors, drivers, fleet, cancellation and dispatch** — API-connected.
- **Admin trips (A17)** — trips list (status and open exception filters), trip details, resolve exception, admin start and complete. Committed. Response field names are NOT CONFIRMED; tested with mocked data only.

- **Payment and quote handling (P1)** — "confirmed" and later statuses show as paid; expired quotes show the search-again state; friendly messages by API error code; only the API key id and `amountPaise` go to Razorpay. Committed. Tested with mocked data only. Balance payments (purpose "balance") are NOT built.

- **Admin billing (A18)** — final fare on the booking page (read, adjust, generate invoice), Invoices and Credit notes pages (list, details, raise credit note with confirmation, print, CSV), and invoice and credit note links on the customer trip page. A18b: the admin booking header shows the final fare total, with the quoted total below it; the customer page still shows the booking total only. Committed. Response field names and error codes are NOT CONFIRMED; tested with mocked data only.

- **Admin refunds (A19)** — Refunds page: list with a status dropdown (All, Pending, Processed, Failed; applied on Search), details, and retry for failed refunds with confirmation (no second try after a server error until the list is refreshed). Committed. Response field names are NOT CONFIRMED; tested with mocked data only.
- **Admin settlements (A20)** — Settlements page: list filtered by vendor and status (applied on Search), new settlement (vendor, optional "Up to" date, notes), details with amounts in rupees, and approve (draft), mark paid with UTR (approved) and cancel with a reason (draft or approved). Every change is confirmed first; after a server error or no answer nothing more is offered until a refresh. Committed. Response field names are NOT CONFIRMED; tested with mocked data only.
- **Reschedule and edit booking (R1)** — customer trip page: edit passenger details and notes, change the pickup time (preview, then confirm) and see the change history; admin booking page: reschedule with a reason and "Keep the booked fare", and a change history. Only before the trip starts. No balance payment. Committed. Response field names are NOT CONFIRMED; tested with mocked data only.
- **Customer final fare and pay balance (A18c)** — My Trips trip page: final fare card after the trip (charges, extras, already paid, balance due), "Pay balance" through Razorpay with the same protections as the booking payment, and a read-only payments list. Committed. Response field names are NOT CONFIRMED; tested with mocked data and a fake Razorpay only.
- **Polish batch 1 (S1)** — admin dispatch shows friendly times without raw ids, and its offer and assign buttons wait for the booking to be ready; the fare card shows equal Taxes and GST once; vendor service types read as words; a clearer balance-payment time message; completed trips show the final fare in the customer header. Vehicle linking needed no change (only the vendor portal has it, already guarded). Committed. Tested with mocked data only.
- **Polish batch 2 (S2)** — "Auto dispatch" is disabled like "Offer to vendor"; the customer fare card reads "Quoted fare" when the header shows the final fare; My Trips cards show the final total only if the list answer already carries it (NOT CONFIRMED that it does); "Customers" is hidden from the admin menu (the page and route stay). Committed. Tested with mocked data only.
- **Admin coupons (C1)** — Coupons page: list with status and search (applied on Search), create and edit (routes are shown, not edited; an emptied description, maximum discount, limit or end date is cleared), details with redemptions, and pause, activate and delete, each confirmed first. Committed. Response field names are NOT CONFIRMED; tested with mocked data only.
- **No second create after an unclear result (C1b)** — after a server error or no answer on "New coupon", the form closes and "Add new" is hidden until the list is refreshed; a refusal (400, 409) keeps the form for another save. Edit is unchanged. Committed. Tested with mocked data only.
- **Customer coupons (C2)** — booking page: offers list, one coupon code with Apply and Remove, the API's discount and total, and the code sent with the booking (a changed booking gets a new Idempotency-Key). Committed. Response field names are NOT CONFIRMED; tested with mocked data only.
- **Polish batch 3 (S3)** — admin edit forms now clear a saved value where the API takes null (city latitude and longitude; vehicle type examples and image; trip type description; pricing rule cities, GST %, package hours and night times; cancellation policy trip type). Nothing changed for the My Trips final fare (already built in S2) or past pickups in Upcoming (the API decides the list). Committed. Tested with mocked data only.
- **Coupon GST label (C2b)** — while a coupon is applied the fare card reads "GST before coupon" and, when the API sends a total, "GST is recalculated in the total." The API's new GST and subtotal are not shown: their field names are NOT CONFIRMED. Committed. Tested with mocked data only.
- **Coupon fare from the API (C2c)** — while a coupon is applied the fare card shows the API's charge lines, subtotal, coupon, GST and total from the check answer's `fare` (field names taken from a real answer). The C2b labels stay as the fallback when any of those figures is missing. Committed. Tested with mocked data only.
- **Passenger name error (S4)** — when the API answers `PASSENGER_NAME_REQUIRED` (an account with no name), the booking page shows "Enter the passenger's name." on the field and moves focus to it. The field stays optional otherwise. Committed. Tested with mocked data only.
- **Customer support tickets (T1)** — Account → Support: ticket list with a status filter, raise a ticket (category, subject, description, optional related trip), and one ticket with its messages, reply and close (confirmed first). After a server error or no answer no second try is offered until the Support list has been opened. Internal notes and staff names are not shown. Committed. Response field names are NOT CONFIRMED; tested with mocked data only.
- **Admin support tickets (T2)** — Admin → Support: summary counts, ticket list with filters (applied on Search), new ticket (confirmed first), and the ticket page with messages, replies and internal notes, priority, status, assign, resolve, close, reopen and escalate. After a server error or no answer nothing is offered again until a refresh. Committed. Response field names are NOT CONFIRMED; tested with mocked data only.
- **Support categories and SLA (T2b)** — Admin → Support → Categories: list, add, edit and switch off. SLA times: one per priority, changes confirmed first. After a server error or no answer on adding a category or saving an SLA time, that action is not offered again until a refresh. Category and SLA field names match the gocabxi-backend source at 69a0459, not checked on the live API. Committed. Tested with mocked data only, at 390, 820 and 1280 px.
- **Ratings (T3)** — a completed trip has a "Rate your trip" card (stars, optional aspects, tags and comment; changeable afterwards; stars and comment still work if the options cannot be loaded). Admin → Ratings: list with filters, Hide (reason, confirmed) and Restore (confirmed). Vendor → Ratings: read-only list with a driver filter. After a server error or no answer nothing is offered again until the rating or list has been read again. Committed. Response field names are NOT CONFIRMED; tested with mocked data only.
- **Ratings fixes (T3-fix)** — the vendor list is read from `recent`; admin rows show the driver, vendor, rating date and Hidden or Visible, with one action each; the From and To filters are sent as YYYY-MM-DD India dates. The list, driver, vendor, date and hidden shapes are from the backend source (`ratings.service.ts`, as given in the task); other field names are still NOT CONFIRMED. Committed. Tested with mocked data only.
- **Dashboards and reports (R2)** — the admin and vendor dashboards keep their cards and gain "Figures for a date range" (the last 30 days at first). Admin → Reports: bookings or revenue, date range, group by, shown as a table, and "Download CSV". Vendor → Reports: Drivers and Performance. The API's answers are shown as they come; which numbers are rupees is judged from their names (NOT CONFIRMED). Only the bookings and revenue reports are documented. Committed. Tested with mocked data only.
- **Launch fixes (L1)** — `/contact` has a working form that calls the API's public `POST /forms/contact` (enquiry types from `GET /forms/options`; no file attachment; the "unavailable" message if the API asks for a security check). After a server error or no answer it says the message may have been sent and offers no second Send until a reload. Admin → Support → Enquiries: list with type, status and search filters, 50 a page, one enquiry with its message as plain text, and status and internal notes changed with confirmation. `/track-ride` and `/customer/trips` show the sample trip GCX123456 only in demo mode (never in production). The Resend route and the unused SupportForm were removed. Committed. Tested with mocked data only, at 390, 820 and 1280 px. CONFIRMED on the live API and in the backend source (gocabxi-backend at 69a0459): `GET /forms/options`, `POST /forms/contact` and the `/admin/enquiries` endpoints exist. CONFIRMED in the source only: the answers, field limits and error codes. NOT CONFIRMED: no real message has been sent and no real admin answer has been read.
- **Driver live location and navigation (D4)** — while a trip is on the way, arrived or started (read from the trip's details, never from the list alone; one trip, in the order started, arrived, on the way), the driver portal keeps one position every 10 seconds and sends them at most every 30 seconds, only while the page is on screen. The permission is asked when the driver taps "On the way" or "Turn on location". After no answer or a server error the newest 100 points are kept in memory for the next send; after a refusal they are dropped, and 409 or 404 stops sharing and reads the trip once. Every step but "confirm" adds the position when one from the last minute is known. "Navigate to pickup" / "Navigate to drop" opens Google Maps. Positions are not logged or saved. Committed. Tested with a mocked API and mocked location only, at 390, 820 and 1280 px. The location request, its limits, the statuses and the list's coordinates are from the backend source (the live server may differ). NOT CONFIRMED: nothing has been sent to the live API, and it has not been tried on a real phone.
- **Live tracking for customer, vendor and admin (LT1)** — built, tested with a mocked API and a production build, and committed. Customer: a card under the start code on `/customer/live-trips/{reference}` while the trip is on the way, arrived or started, refreshed every 30 s while the tab is visible. Vendor `/vendor/live-trips` and admin `/admin/live-trips`: total and "No signal" counts (counted from the loaded trips; an arrived trip with a location is not counted), one card per trip, 30 s refresh; admin also has a "No signal only" filter. Admin trip page: "Show tracking" loads once. Shared reader and line: `features/tracking/`. Positions are shown only as a Google Maps link.
  - CONFIRMED from the backend source (69a0459): the four tracking endpoints and their fields. NOT CONFIRMED on the live server: any of their answers. The backend source sends the admin list's `vendor` as plain text.
- **Documents (DOC1)** — vendor: a Documents section on Vendor details, the driver page and the vehicle page (view, upload, upload again, delete for waiting and rejected, older documents on request). Admin: the same section on the vendor, driver and fleet pages with Verify and Reject, and a new Documents page (`/admin/documents`, filters by status and owner type kept in the address). File links are asked for only on View and are not cached or stored. Code in `features/documents/`. Committed. Tested with a mocked API on a production build only, at 390, 820 and 1280 px; the endpoint paths and upload fields match the live API docs. Live test on 2 Jan 2027 (as reported by the project owner): document upload, reject, upload again and verify passed. Other live answers, file links and error codes are NOT CONFIRMED. The Vendor Admin role is read from `GET /auth/me` (`roles[].key`, from the backend source): the company section offers upload and upload again only when `vendor_admin` is there (if the role cannot be checked, a message with "Try again" is shown); delete is hidden when the roles are readable without it. Driver and vehicle documents are not limited. The stricter role rule is committed. "Upload again" is hidden when a newer waiting or verified document of the same type exists (not for type "other").
- **Driver and vehicle photos (PH1)** — committed. **Live photo tests are still to do.** Vendor: add or change the photo on the driver and vehicle pages. Driver portal: photo in the profile card; add, change and remove on the Profile tab (`/me/photo`, driver login). Admin: view only on the driver and fleet pages. Code in `features/photos/`. `photoUrl` is never shown as text (hidden in `RecordView` and table columns). Tested with a mocked API on a production build only, at 390, 820 and 1280 px; the upload paths and field match the live API docs. NOT CONFIRMED on the live server: any photo upload, link or answer.

### IN PROGRESS
- **Uncommitted:** the other project documents and `artifacts/`.

### PENDING (waiting on backend endpoints / content)
- **Admin modules not yet wired** — `customers`, `users`, `cms`, `audit-logs` are empty-state pages marked `// TODO: connect the API when the endpoint is available.`
- **Backend answers needed** — response fields for vendor offers, earnings, settlements, driver profile and trips, admin trips, final fare, invoices, credit notes, refunds, admin settlements, reschedule previews, booking changes, customer final fare and payments list; billing and settlement error codes; whether the payment 503 is fixed.
- **Customer notifications** — page renders a component but there is no notifications API endpoint. **NEEDS VERIFICATION** of whether it is real or placeholder.
- **Content placeholders** (intentionally `noindex` / hidden): `/media` (press articles), `/refund-policy` (approved text), `/reviews` ("coming soon"), home PressSection & Testimonials ("coming soon"), AppDownload QR image.

### NEEDS FIXING
- **Contact form** — built on the GoCabxi API (L1), so no email key is needed. **NEEDS VERIFICATION**: send one real message and open it in Admin → Support → Enquiries.
- **ESLint errors** (2) — `Testimonials.tsx` (setState in effect) and `use-otp.ts` (ref passed to function). Non-blocking for build but fail `npm run lint`.

### NOT IMPLEMENTED (out of current scope / absent)
- **Live map & GPS tracking** — location sharing (D4) and the live tracking screens (LT1) are built; a map inside the app is not (no map library). Pickup/drop are city dropdowns only.
- **Native driver app**, and location while the driver portal is closed or the screen is off.
- **Automated tests / CI** — none.

## 6. Security & performance (summary — details in KNOWN_ISSUES.md)
- Tokens in `localStorage` → readable by any injected script (accepted trade-off, documented).
- Demo shortcuts (`NEXT_PUBLIC_DEMO_PAYMENTS`, `NEXT_PUBLIC_DEMO_OTP`) are force-disabled in production builds. ✅
- Secrets handling is clean: only public (`NEXT_PUBLIC_`) + server API URL in env; no secrets in client code. ✅
- **Dead code**: admin console relay (`/api/console/[...path]`, `API_ROUTES.admin`, admin branch of `shared/api/client.ts`) is orphaned since admin moved to the direct API.

## 7. Database & API status
- **Database:** none in this repo (owned by the GoCabxi API). Admin "system health" surfaces the API's DB/Redis readiness.
- **API:** direct GoCabxi API for auth, service-types, bookings, payments, admin. Still proxied through local `/api` routes: **cities**, **quotes** (`quotes` is server-only relay).

## 8. Testing status
**NEEDS FIXING / PENDING** — no test framework or test files; the only "tests" referenced in docs were one-off logic checks that are not in the repo. Verification today was type-check + production build + lint.

## 9. Current development progress & recommended next task
**Currently being developed:** nothing. Documents (DOC1), the stricter Vendor Admin rule and driver and vehicle photos (PH1) are committed. Live tracking (LT1), driver live location and navigation (D4), launch fixes (L1), driver trip details, start code and driver card (D3b), support categories and SLA (T2b), ratings fixes (T3-fix), dashboards and reports (R2), ratings (T3), admin support tickets (T2), customer support tickets (T1), passenger name error (S4), coupon fare from the API (C2c), coupon GST label (C2b), polish batch 3 (S3), customer coupons (C2), admin coupons (C1, C1b), polish batches 1 and 2 (S1, S2), customer pay balance (A18c), reschedule and edit booking (R1), admin settlements (A20), admin refunds (A19), admin billing (A18), payment and quote handling (P1), admin trips (A17) and driver trip actions (D3) are committed.

**Next:** try the photos with real vendor, driver and admin accounts; test the admin trips screens and the vendor and driver portals with real accounts (and correct the guessed field names and statuses).

See [DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md) for the older backlog (not updated on 2026-12-31).
