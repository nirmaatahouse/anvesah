# ANVESAH — Business & Product Overview

> A travel discovery and community platform connecting individual travellers with group trips, compatible co-travellers, and AI-powered journey planning.

---

## What is ANVESAH?

ANVESAH operates on two parallel layers:

1. **Consumer platform** — Individual travellers discover trips, join group travel, build travel profiles, collect memories, review fellow travellers, and chat with an AI travel assistant.
2. **White-label platform** — Travel agencies, tour operators, and travel companies get a fully branded version of ANVESAH to list packages, manage customers, and deploy AI assistants under their own brand.

Both layers live on the same backend. The consumer side is the ANVESAH brand. The white-label side is powered by "Tenants" — organisations that subscribe to the platform.

---

## User Types

### 1. Travellers (Consumer Users)
Regular individuals who sign up on ANVESAH. They have two tiers:

| | Free | Traveler Plus (₹99/mo) |
|---|---|---|
| AI messages / day | 10 | Unlimited |
| Photos (memories) | Up to 5 | Unlimited |
| Videos | Not allowed | Allowed |
| Trip compatibility score | — | ✓ |
| Traveller compatibility badges | — | ✓ |
| Full trip gallery | First 3 photos | All photos |
| Review management | — | Demote / restore received reviews |
| Organizer badge | — | ✓ |

### 2. Tenant Organisations (B2B)
Travel companies that operate white-label instances of ANVESAH. Their subscription tier controls how many trips they can list, AI token limits, and which features their admin panel unlocks.

### 3. Super Admin
The platform operator (Nirmaata House) who manages all tenants, users, flags, and the overall financial health of the platform. Access via `/super-admin`.

---

## Core Features

### Trip Discovery
Travellers browse published trips on the `/discover` page. They can filter by destination, dates, budget range, travel styles, and activities. Results can be viewed as a card grid or on an interactive map.

Trips have a status lifecycle: **Draft → Published → Completed / Archived**. Only published trips are visible to the public.

### Joining Trips
A traveller can request to join any published trip. If the organizer has enabled approval gating, the request enters a pending state until the organizer accepts or rejects it. Once accepted, the traveller appears in the "Who's Going" section of the trip.

Trip organisers can also feature-boost their listing — a paid signal that surfaces them higher and marks them with a "Featured" badge.

### User Profiles
Every traveller has a public profile showing:
- Bio, location, languages spoken
- Travel preferences (styles, pace, accommodation, interests, budget range)
- Trips organised and joined
- Memory gallery (photos and videos of past travel)
- Reviews received from other travellers
- Reviews written for trips and other travellers

The profile is the foundation for compatibility matching — the more a user fills it out, the better their match scores become.

### Memories (Travel Gallery)
Travellers upload photos and videos as "memories." Each memory has:
- **Category** — hotel, food, activity, transport, landscape, people, other
- **Tags** — auto-derived from category for AI searchability
- **Caption** — free text description

Free users are capped at 5 photos and cannot upload videos. Traveler Plus removes both limits.

The AI assistant can surface a user's memories inline in chat — if someone asks "what did my hotel look like?", the AI searches by category and tags and renders the photos directly in the conversation.

### AI Assistant
An always-available chat assistant on the dashboard. It can:
- Recommend trips from the platform based on described preferences
- Find compatible roommates for a trip
- Surface the user's own photo memories by category
- Answer general travel planning questions

Free users get 10 AI messages per day. Traveler Plus subscribers have no daily limit. When the daily limit runs out, users can top up with AI credits (purchased separately).

Across all AI conversations, every request is logged with token counts and estimated USD cost so the platform can track burn rate.

### Reviews
- Travellers write reviews for other travellers and for trips they have attended
- A traveller cannot delete a review someone else wrote about them — only the author can delete their own reviews
- **Traveler Plus only:** Profile owners can demote specific received reviews to the bottom of their review list. Demoted reviews appear blurred to free viewers — Traveler Plus viewers and the profile owner always see them clearly. This gives Pro users control over their reputation presentation without suppressing visibility for paying users.

### Trip Compatibility
When a logged-in Traveler Plus subscriber views a trip detail page, they see:
- **Trip compatibility score** — a 0–100% match score computed from budget overlap, travel style, activity alignment, dates, accommodation preference, and pace
- **Traveller compatibility badges** — on each member card in the "Who's Going" section, a small colour-coded badge (green ≥70%, amber 40–69%, grey <40%) shows how compatible the viewer is with that specific traveller

Free authenticated users see a locked "upgrade" card in place of the trip score, and a lock badge on each member card.

---

## Monetisation Model

### Platform Monetisation Switch
The entire payment layer is controlled by a single master flag: `monetization_enabled`.

When **OFF** (default at launch): All platform features are free. No payments are collected for seat fees, subscriptions, or boosts. This is the intended onboarding mode — burn growth early, flip the switch when there's enough supply.

When **ON**: All paid features activate. AI credits and usage limits apply regardless of this switch.

The switch is controlled from the Super Admin settings page.

### Revenue Streams

#### 1. Traveler Plus Subscription — ₹99 / month per user
The primary consumer revenue stream. Unlocks: review management, unlimited memories, compatibility scores, full trip galleries, unlimited AI.

Payment processor: Razorpay (amounts stored in paise — ₹99 = 9,900 paise).

#### 2. Trip Seat Fee (SEAT_FEE)
A per-seat fee charged when a traveller joins a paid trip. The fee and number of seats are set by the organiser. Stored per payment with `tripId` and `seats`.

#### 3. Featured Listing Boost (FEATURED_BOOST)
Trip organisers pay to feature their trip. Featured trips get a badge and preferential placement in discovery results. Each boost is time-limited (`featuredUntil` on the trip).

#### 4. AI Credits Top-up (AI_CREDITS)
Free users who exhaust their 10 daily messages can buy credit packs. Credits are consumed one-per-message after the daily limit is hit, before the system blocks further usage.

#### 5. Tenant (B2B) Subscriptions
Organisations subscribe on plans: **Starter → Growth → Business → Enterprise**. Each plan tier controls AI token budgets, feature access, and listing capacity. Billed independently from the consumer side.

---

## White-Label Platform (Tenants)

A Tenant is a travel company operating their own branded instance. They get:
- Their own branding (logo, colours, custom domain, font)
- A separate trip catalogue under their tenant ID
- An AI assistant scoped to their brand and packages
- Staff and admin user roles to manage listings and customers
- Per-feature AI toggles: recommendations, package comparison, review summaries, general assistant

Tenants are managed by the Super Admin. They can be suspended, archived, or upgraded without touching the consumer platform.

---

## Super Admin Panel

Access restricted to users with `SUPER_ADMIN` role. Provides:

**Dashboard** — Real-time view of platform health:
- Total users, new users this month, active users
- Pro subscriber count
- Published and featured trip counts
- Tenant count
- AI requests (30-day), AI messages today
- Revenue from users (30-day, in ₹)
- AI cost to platform (30-day, in USD)
- Total tokens consumed (30-day)
- Monetisation status banner with quick link to toggle

**Users** — Full user table with plan badges, login status toggle (enable/disable a user's ability to log in), direct subscription grants

**Tenants** — List and manage all white-label organisations

**Trips** — Platform-wide trip management

**AI Usage** — Per-user AI consumption tracking

**Feature Flags** — Platform-wide feature toggles with default states:
- `ai_consumer_enabled` — consumer AI assistant on/off
- `ai_whitelabel_enabled` — tenant AI on/off
- `trip_recommendations_enabled` — AI trip recommendations
- `monetization_enabled` — master payment switch (default OFF)

**Settings** — Monetisation master toggle (with confirmation)

---

## Content & Trust Rules

- **Trip reviews** — Only written by users who joined a trip (enforced by attendance check)
- **User reviews** — Anyone can review another traveller; only the author can delete what they wrote
- **User banning** — A banned user (`isBanned: true`) cannot log in regardless of `isActive`; platform can also set a `bannedUntil` date for time-limited bans
- **Login disable** — Super Admin can flip `isActive` per user to block access without a full ban
- **Reports** — Users can flag trips, profiles, or reviews for spam, fake profiles, harassment, or scam. Reports go to a review queue with PENDING → REVIEWING → RESOLVED / DISMISSED lifecycle
- **Verifications** — Users can verify via email, phone, identity, or social accounts; verified status is shown as a badge

---

## Compatibility Matching Engine

Scores are computed entirely server-side (no client exposure) and only for logged-in Traveler Plus users.

**Trip ↔ User match** (0–100%):
- Dates overlap — 25%
- Destination preference — 20%
- Budget range overlap — 15%
- Activities / interests alignment — 15%
- Travel style — 10%
- Accommodation preference — 5%
- Pace preference — 5%

**User ↔ User match** (0–100%):
- Travel style Jaccard similarity — 40%
- Interests / activities overlap — 30%
- Budget range overlap — 20%
- Pace preference match — 10%

Scores are colour-coded: green ≥70% (great fit), amber 40–69% (moderate), grey <40% (low).

---

## AI Cost Management

Every AI request logs:
- Provider (OpenRouter, OpenAI, Anthropic)
- Model used
- Input and output token counts
- Estimated cost in USD

Free users are rate-limited to 10 messages/day to cap burn. Traveler Plus removes the daily cap (contributing subscription revenue should offset the cost). Tenants have a configurable `aiMonthlyTokenLimit` that hard-stops their AI when reached.

The Super Admin dashboard shows real-time 30-day AI cost vs. revenue to monitor the unit economics.

---

## Onboarding Philosophy

The platform launches in **free mode** — monetisation switch OFF. The goal is to seed supply (trips) and demand (travellers) before charging anyone. Once the marketplace has liquidity, the Super Admin flips the monetisation switch to begin collecting seat fees, boosts, and subscriptions. AI costs accrue from day one, so the financial dashboard shows the burn rate even in free mode.
