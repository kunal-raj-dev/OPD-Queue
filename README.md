# OPD Queue

**Know if the doctor is in — *before* you leave home.**

A zero-login, real-time OPD queue, doctor availability, and Hindi/English voice-first token tracker built specifically for **rural Primary Health Centres (PHCs)** and Tier-2/3 clinics — including patients with **no smartphone**.

[![Hackathon](https://img.shields.io/badge/Build%20Window-5%20Hours-orange)](#9-hour-by-hour-5-hour-execution-plan)
[![Team](https://img.shields.io/badge/Team-3%20Members-166534)](#8-team-division--ownership-kunal--urvashi--anirudh)
[![Stack](https://img.shields.io/badge/Stack-React%20%2B%20Vite%20%2B%20TS%20%2B%20Supabase-1d4ed8)](#5-system-architecture--tech-stack)
[![WCAG](https://img.shields.io/badge/Contrast-WCAG%202.2%20AA%2FAAA%20Verified-15803d)](#4-zero-literacy-uiux--verified-design-tokens)

> **15-Second Pitch Snapshot**
> - **Problem:** Rural families spend ₹50–₹100 and 2+ hours traveling to a PHC only to find the doctor on a ward round, on break, or buried in a 3-hour blind queue.
> - **Solution:** One tiny web URL — no app install, no login, no ABHA required — connecting the **PHC compounder (`/reception`)**, **waiting-room TV (`/tv`)**, and **patient phone (`/`)** in real time (<300ms) with Hindi voice readout and hybrid paper walk-in tokens.
> - **Why It Wins:** Zero LLM hallucination risk, zero DLT SMS wait, works on weak 3G with offline caching, includes non-smartphone elderly patients, and runs live across 3 devices on stage.

---

## Team Roster

| Name | Role | Primary Ownership | Git Branch | Demo Stage Role |
| :--- | :--- | :--- | :--- | :--- |
| **Kunal Raj** *(Team Lead)* | Backend, Realtime Sync, Architecture & Deploy Lead | Supabase schema, atomic RPCs, RLS, `queueService`, `useClinicQueue`, offline cache, Vercel deploy, PR integration & code freeze | `feat/kunal-backend` | Holds **Laptop (`/tv`)**, owns live URL reliability & technical Q&A |
| **Urvashi Rajput** | Patient Mobile View, Voice & Accessibility Lead | `/` Patient View, EN/Hindi dictionary, Web Speech API (`hi-IN`/`hi_IN`), Web Audio chime, `wa.me` share link, 3-spots-away alert, 360px mobile polish | `feat/urvashi-patient-ui` | Runs **Phone 2 (`/`)** & guides judge QR scan + Hindi voice demo |
| **Anirudh** | Reception Dashboard, Waiting-Room TV, QR & Pitch Lead | `/reception` Compounder Deck (demo PIN `1234`), `/tv` Waiting-Room Board, SVG QR modal, Reset Demo confirm, pitch narrative & judge Q&A sheet | `feat/anirudh-reception-tv` | Holds **Phone 1 (`/reception`)** — triggers Walk-In, Break & Next Patient |

---

## Live Demo Routes

| Route | Screen | Primary User | Key Capabilities |
| :--- | :--- | :--- | :--- |
| `/` | **Patient Mobile View** | Patient / Family / Neighbor | Traffic-light doctor status, giant `Now Serving` token, dynamic ETA, 1-tap `Get Live Token`, 2-digit **Track Paper Slip #**, Hindi/English voice readout, automatic **3-spots-away** alert + chime + WhatsApp link |
| `/reception` | **Compounder / Desk Deck** | PHC Reception / Compounder | Demo PIN (`1234`), giant `Next Patient` button, `+ Walk-In Token`, 3-state Doctor Status toggle (`OPEN` / `BREAK` / `CLOSED` + note), `Urgent` priority jump, `Skip / No-Show`, confirmed `Reset Demo` |
| `/tv` | **Waiting-Room Display** | Clinic Hall / Projector | Full-screen high-contrast board, explicit `Enable Sound` button (unlocks autoplay), bell chime + spoken Hindi/English announcement on advance, scannable QR code pointing to `/` |

> **Live URL:** `<paste-vercel-url-at-hour-0:30>`  
> **Pre-Seeded Demo Clinic:** `bihta-phc` — Primary Health Centre, Bihta (`Dr. R.K. Verma · General OPD`)  
> **Demo Reception PIN:** `1234` *(hackathon demo gate — **not** production auth; see [Section 13](#13-security-limitations--post-hackathon-roadmap))*  
> **Scope Note:** Page 1 of `gemini-talk.pdf` began with a solo event listing, while pages 4–13 pivoted to the finalized **3-person team, 5-hour Health sprint** building **OPD Queue**. This README reflects that finalized 3-person plan.

---

## Table of Contents

1. [The Problem & Verified Rural Domain Research](#1-the-problem--verified-rural-domain-research)
2. [Why ABDM Scan & Share Leaves a Rural Gap](#2-why-abdm-scan--share-leaves-a-rural-gap)
3. [Strict 5-Hour Scope: Build vs. Time Traps](#3-strict-5-hour-scope-build-vs-time-traps)
4. [Zero-Literacy UI/UX & Verified Design Tokens](#4-zero-literacy-uiux--verified-design-tokens)
5. [System Architecture & Tech Stack](#5-system-architecture--tech-stack)
6. [Database Schema, Atomic RPCs & RLS SQL](#6-database-schema-atomic-rpcs--rls-sql)
7. [Shared TypeScript & Wait-Time Contracts](#7-shared-typescript--wait-time-contracts)
8. [Team Division & Ownership (Kunal · Urvashi · Anirudh)](#8-team-division--ownership-kunal--urvashi--anirudh)
9. [Hour-by-Hour 5-Hour Execution Plan](#9-hour-by-hour-5-hour-execution-plan)
10. [Folder Structure, Git Workflow & Quick Setup](#10-folder-structure-git-workflow--quick-setup)
11. [Critical Engineering Gotchas & Pre-Demo Checklist](#11-critical-engineering-gotchas--pre-demo-checklist)
12. [2.5-Minute Live Demo Choreography & Judge Q&A](#12-25-minute-live-demo-choreography--judge-qa)
13. [Security Limitations & Post-Hackathon Roadmap](#13-security-limitations--post-hackathon-roadmap)
14. [Real-World Adoption, Cost & Pilot KPIs](#14-real-world-adoption-cost--pilot-kpis)
15. [Verified Sources](#15-verified-sources)

---

## 1. The Problem & Verified Rural Domain Research

In rural India and Tier-2/3 towns, visiting a Primary Health Centre (PHC) is not a 15-minute errand. Families travel kilometers on shared autos or on foot, often forfeiting half a day's daily wage — only to sit outside a cabin with **no visibility into whether the doctor is present or how long the line will take**.

### Verified Ground Truth (No Made-Up Numbers)

| Fact / Metric | Verified Figure | Source |
| :--- | :--- | :--- |
| **Ayushman Arogya Mandirs (AAMs)** | **~1.80–1.87 lakh** operationalized nationwide (upgraded SHCs/PHCs delivering 12 CPHC service packages) | MoHFW / PIB (2025–2026) |
| **IPHS 2022 PHC Population Norms** | **1 PHC per 30,000** (plains) · **1 per 20,000** (hilly/tribal/difficult areas), targeting ~30 min time-to-care | NHSRC / IPHS 2022 Vol. III |
| **Standard PHC OPD Window** | Minimum **6 hours/day** (typically 4h morning + 2h afternoon/evening), 6 days/week | IPHS 2022 Guidelines |
| **Who Actually Visits Rural PHCs** | **47.9%** of OPD patients are **aged 45+**; **29.2%** are **30–45**. Visitors skew heavily toward non-literate and lower-wealth households | *BMC Health Services Research* (Rajasthan rural PHC study) |
| **Distance Barrier** | Utilization drops sharply as distance increases, pushing families to delay care or pay unregulated local practitioners | *BMC Health Services Research* |
| **Average Public OPD Wait Time** | No single uniform RHS national table exists; micro-level studies estimate **20–45 min average**, spiking during morning rushes or single-doctor disruptions | Public health / exit surveys |
| **Bihar Ground Reality (Bihta PHC context)** | Public doctor-to-population ratio around **1 per 22,000**; **70–80%+** specialist shortfalls at rural CHCs; low *paper* vacancies mask severe **under-sanctioning** against real population growth | CAG audits / RHS coverage |
| **e-Sanjeevani Proof of Adoption** | **41+ crore** teleconsultations delivered via AAMs — proving rural citizens adopt digital health *when friction is low and assisted* | MoHFW / PIB (2025–2026) |

### The 4 Real Questions a Rural Patient Needs Answered
1. *"क्या डॉक्टर साहब अभी ओपीडी में हैं?"* (Is the doctor even in right now — before I leave home?)
2. *"मेरे आगे कितने लोग हैं और लगभग कितना समय लगेगा?"* (How many people are ahead and roughly how long?)
3. *"मैं पढ़ नहीं सकता — क्या फोन मुझे हिंदी में बोलकर बता सकता है?"* (Can my phone just speak the update in Hindi?)
4. *"दादी के पास स्मार्टफोन नहीं है — क्या उनका नंबर भी उसी लाइन में लगेगा?"* (Do no-phone patients get included in the exact same queue?)

---

## 2. Why ABDM Scan & Share Leaves a Rural Gap

ABDM's **Scan & Share** (Scan & Register) is a major urban success — crossing **29+ crore registrations across 34,500+ facilities** by late 2026. Judges **will** ask how OPD Queue relates to it.

**Our exact positioning:** OPD Queue **complements** ABDM at the last mile — it does **not** compete with or replace it.

| Real-World Gap | ABDM Scan & Share | OPD Queue |
| :--- | :--- | :--- |
| **Before-you-leave check** | Must be **physically inside the lobby** to scan the counter QR | Check `OPEN / BREAK / CLOSED` from home before spending fare |
| **Onboarding friction** | Needs smartphone + camera + internet + 14-digit **ABHA ID** + PHR consent | **Zero app, zero login, zero ABHA ID** — opens in any browser |
| **Post-registration queue** | Cuts *registration slip* time, not live waiting outside the doctor's room | Live `Now Serving`, sorted progress bar, dynamic ETA, **3-spots-away** alert |
| **Elderly / no-phone access** | High drop-off when seniors lack smartphones or counter HMIS freezes | Compounder issues **walk-in paper tokens** into the *same* live queue; anyone can track a 2-digit number |
| **Low-literacy UX** | Text/QR-heavy PHR app workflows | Traffic-light banner + icons + **1-tap Hindi voice readout** |

---

## 3. Strict 5-Hour Scope: Build vs. Time Traps

With **3 developers and 5 hours**, shipping **one fast, bug-free, multi-device flow** beats shipping five half-broken features.

| Build This (Core 5-Hour Deliverables) | Strictly Avoid (Hackathon Time Traps) |
| :--- | :--- |
| **Patient View (`/`)**: Traffic-light doctor banner, `Now Serving`, sorted ETA, 1-tap `Get Live Token`, **Track Paper Token #** (2-digit input), progress bar, Hindi/English TTS, auto **3-spots-away** chime + high-contrast alert + `wa.me` share button | **User Login / Signup / OTP Auth**: Eats 60+ mins and slows down judge demos. Use PIN `1234` on `/reception` as a clearly labeled demo gate |
| **Reception Deck (`/reception`)**: Giant `Next Patient`, `+ Walk-In Token` (optional name/phone), 3-state Doctor Status toggle (`OPEN` / `BREAK` / `CLOSED` + note), `Urgent` toggle, `Skip / No-Show`, confirmed `Reset Demo` | **Paid SMS / Twilio / Fast2SMS**: **TRAI DLT compliance takes 5–10 business days** (PE KYC 2–5 days, ~₹5,900 incl. GST, Header 1–3 days, Template 1–2 days, strict PE-TM scrubbing). Instant blocker — use in-browser audio + `wa.me` instead |
| **Waiting-Room TV (`/tv`)**: Full-screen huge token numerals, explicit `Enable Sound` unlock button, bell chime + spoken Hindi/English callout on token change, embedded SVG QR pointing to `/` | **AI Symptom Checker / Chatbot / Prescription OCR**: Adds slow APIs, hallucination risk, and distracts from a rock-solid operational tool |
| **Offline & Demo Resilience**: Pre-seeded `Bihta PHC`, `localStorage` snapshot cache, `Connected · Updated Xs ago` / `Offline` pill, repeatable `Reset Demo` | **Medical Records / Multi-Hospital Super Admin**: Triggers DPDP/privacy risks and bloats the DB schema |

---

## 4. Zero-Literacy UI/UX & Verified Design Tokens

Design for a **55-year-old villager outdoors in bright sunlight** and a **busy compounder working one-handed**.

### Verified WCAG 2.2 Color Tokens (Mathematically Computed Contrast)

Both **Urvashi Rajput** (`/`) and **Anirudh** (`/reception`, `/tv`) share these exact tokens so all 3 screens look like one cohesive hospital-grade product:

| Token | Value | Pairing | Verified Contrast | Usage |
| :--- | :--- | :--- | :--- | :--- |
| `bg-canvas` | `#F8FAFC` | `#0F172A` text | **17.06:1** (AAA) | Page background (clean daylight legibility) |
| `text-muted` | `#475569` | `#FFFFFF` surface | **7.58:1** (AAA) | Labels, timestamps, secondary descriptions |
| `status-open` | `#15803D` | `#FFFFFF` text | **5.02:1** (AA) | `OPEN` Doctor Available banner / active button |
| `status-open-deep` | `#166534` | `#FFFFFF` text | **7.13:1** (AAA) | **3-Spots-Away** high-contrast alert banner |
| `status-open-soft` | `#DCFCE7` | `#14532D` text | **8.30:1** (AAA) | Soft badge / success pill |
| `status-break` | `#92400E` | `#FFFFFF` text | **7.09:1** (AAA) | `BREAK` Doctor on Break banner |
| `status-break-soft` | `#FEF3C7` | `#78350F` text | **8.15:1** (AAA) | Amber break note / offline warning card |
| `status-closed` | `#B91C1C` | `#FFFFFF` text | **6.47:1** (AA+) | `CLOSED` OPD Closed banner / Skip destructive action |
| `status-urgent-soft` | `#FEE2E2` | `#7F1D1D` text | **8.20:1** (AAA) | `URGENT` priority badge (always paired with text + icon) |
| `action-primary` | `#1D4ED8` | `#FFFFFF` text | **6.70:1** (AA+) | Primary `Get Live Token` / `Next Patient` button |

### Non-Negotiable UX & Accessibility Rules
- **Traffic-Light + Icon + Bilingual Text** — *never* communicate status by color alone.
- **Giant Touch Targets:** All primary buttons **56px–64px** tall (`min-h-14`). Active press feedback scales subtly (`active:scale-[0.96]`, 150ms ease-out).
- **Huge Non-Jittering Numerals:** Token numbers **72px–96px bold** with `font-variant-numeric: tabular-nums` (and `120px+` on `/tv`).
- **Mobile Input Safety:** Every `<input>` has **`font-size: 16px` minimum** to prevent iOS Safari auto-zoom.
- **Real Interactive Semantics:** Always `<button type="button">` with visible `:focus-visible` ring — never `<div onClick>`.
- **Motion Safety:** Any pulse on the *3-spots-away* alert is gated behind `motion-safe:animate-pulse` (respects `prefers-reduced-motion`).
- **Zero Heavy Assets:** Crisp `lucide-react` SVGs only — zero raster banners, zero videos, ultra-fast on 3G.
- **Concentric Corner Radii:** Nested pill/button radius matches container radius (`R_outer = R_inner + padding`).

### Standard EN / Hindi Copy Dictionary (Shared Between Urvashi & Anirudh)

| Key | English (`en`) | Hindi (`hi`) — Natural & Respectful |
| :--- | :--- | :--- |
| `status.open` | Doctor Available | डॉक्टर उपलब्ध हैं |
| `status.break` | Doctor on Break | डॉक्टर ब्रेक पर हैं |
| `status.closed` | OPD Closed | ओपीडी बंद है |
| `token.nowServing` | Now Serving | अभी चल रहा टोकन |
| `token.yourToken` | Your Token | आपका टोकन |
| `token.getToken` | Get Live Token | नया टोकन लें |
| `token.trackPaper` | Track Paper Token # | पर्ची वाला टोकन देखें |
| `token.ahead` | People Ahead | आपसे आगे लोग |
| `token.estWait` | Estimated Wait | लगभग समय |
| `token.listen` | Listen | सुनें |
| `alert.soonTitle` | Get Ready — Almost Your Turn! | तैयार रहें — आपका नंबर आने वाला है! |
| `alert.soonBody` | 3 or fewer patients ahead | 3 या उससे कम लोग आगे हैं |
| `alert.whatsapp` | Share on WhatsApp | WhatsApp पर भेजें |
| `net.offline` | Offline · Showing last saved token | इंटरनेट बंद · आखिरी सेव टोकन दिख रहा है |

---

## 5. System Architecture & Tech Stack

### Chosen Stack (Supabase Recommended)

| Layer | Choice | Free Tier / Practical Limit | Why It Wins in 5 Hours |
| :--- | :--- | :--- | :--- |
| **Frontend** | React + Vite + TypeScript (strict) | Open source | Instant HMR, tiny ~150KB gzip bundle |
| **Styling & Icons** | Tailwind CSS + `lucide-react` | Open source | Fast responsive layouts, crisp SVGs |
| **Routing & QR** | `react-router-dom` + `qrcode.react` | Open source | Clean `/`, `/reception`, `/tv` + vector QR |
| **Realtime DB** | **Supabase (PostgreSQL + Realtime)** | **200 concurrent conns**, **2M msgs/mo**, **100 msgs/sec**, **500 MB DB** | Atomic SQL RPCs prevent duplicate tokens; clean seed/reset SQL |
| **Voice & Alerts** | `window.speechSynthesis` + Web Audio API + `wa.me` | Free, built into browsers | Zero keys, zero billing, zero DLT approval wait |
| **Hosting** | Vercel (auto-deploy from `main`) | Free hobby tier | Live shareable URL from Hour 0:30 |

> **Alternative Note (Firebase Firestore Spark):** Free tier offers **50,000 reads/day, 20,000 writes/day, 20,000 deletes/day, 1 GiB storage** (resets midnight PT). We recommend **Supabase** because PostgreSQL row-level locking (`FOR UPDATE`) makes race-free token issuance trivial in 15 lines of SQL. *(Remember: Supabase Free projects pause after 1 week of inactivity — unpause before any future demo.)*

### Architecture Diagram

```mermaid
flowchart LR
    subgraph Clients["Zero-Install Browser Clients"]
        P["Patient Phone (/)<br/>Urvashi's Scope"]
        R["Reception Deck (/reception)<br/>Anirudh's Scope"]
        T["Waiting-Room TV (/tv)<br/>Anirudh's Scope"]
    end

    subgraph Backend["Supabase Realtime Backend (Kunal's Scope)"]
        RPC["Atomic Postgres RPCs<br/>issue_token() · call_next_patient()<br/>reset_demo_queue()"]
        DB[("PostgreSQL (2 Tables)<br/>clinics · tokens")]
        RT["Supabase Realtime<br/>(postgres_changes)"]
    end

    subgraph BrowserAPIs["Zero-Cost Browser APIs"]
        TTS["Web Speech API<br/>(hi-IN / hi_IN / en-IN)"]
        AUD["Web Audio API<br/>(Bell Chime)"]
        WA["WhatsApp Deep Link<br/>(wa.me/?text=...)"]
        LS["localStorage<br/>(Offline Snapshot)"]
    end

    P -->|"RPC: issue_token"| RPC
    R -->|"RPC / Updates"| RPC
    RPC -->|"ACID Lock (FOR UPDATE)"| DB
    DB --> RT
    RT -->|"Sub-300ms push"| P
    RT -->|"Sub-300ms push"| R
    RT -->|"Sub-300ms push"| T

    P --> TTS & AUD & WA & LS
    T --> TTS & AUD
```

### Live Update Sequence (What Happens When Anirudh Taps "Next Patient")

```mermaid
sequenceDiagram
    actor C as Compounder (/reception)
    participant DB as Supabase RPC + Postgres
    participant RT as Supabase Realtime
    participant TV as Waiting-Room TV (/tv)
    participant P as Patient Phone (/)

    C->>DB: call_next_patient('bihta-phc')
    Note over DB: Lock clinic row (FOR UPDATE)<br/>Mark SERVING -> DONE<br/>Pick URGENT first, then lowest token_number<br/>Recompute avg_mins_per_patient (last 5, clamped 3..15)
    DB-->>C: Return newly SERVING token
    DB->>RT: Broadcast clinics + tokens UPDATE
    par Sub-300ms Push to All Devices
        RT->>TV: New current_token
        TV->>TV: Play ding chime + speak Hindi/English token
    and
        RT->>P: Updated waitingQueue snapshot
        P->>P: Recompute positionsAhead + ETA + cache localStorage
        P->>P: If positionsAhead <= 3 -> Green Alert + Chime + wa.me
    end
```

### Token & Doctor Status Lifecycle

```mermaid
stateDiagram-v2
    [*] --> WAITING: issue_token() [NORMAL or URGENT]
    WAITING --> SERVING: call_next_patient()
    WAITING --> SKIPPED: skipToken() [No-show]
    SKIPPED --> WAITING: Recall (optional post-MVP)
    SERVING --> DONE: Next patient called
    DONE --> [*]
    SKIPPED --> [*]
```

---

## 6. Database Schema, Atomic RPCs & RLS SQL

Run this **once** in Supabase SQL Editor (`supabase/schema.sql`). Minimal, indexed, race-condition-proof, and includes demo RLS rules.

```sql
-- supabase/schema.sql

create table if not exists public.clinics (
  id text primary key,
  name text not null,
  doctor_name text not null,
  status text not null check (status in ('OPEN', 'BREAK', 'CLOSED')) default 'OPEN',
  status_note text not null default '',
  current_token integer not null default 0,
  last_issued_token integer not null default 0,
  avg_mins_per_patient integer not null default 6 check (avg_mins_per_patient between 3 and 15),
  updated_at timestamptz not null default now()
);

create table if not exists public.tokens (
  id uuid primary key default gen_random_uuid(),
  clinic_id text not null references public.clinics(id) on delete cascade,
  token_number integer not null,
  patient_label text not null default '',
  phone text,
  priority text not null check (priority in ('NORMAL', 'URGENT')) default 'NORMAL',
  status text not null check (status in ('WAITING', 'SERVING', 'DONE', 'SKIPPED')) default 'WAITING',
  created_at timestamptz not null default now(),
  served_at timestamptz,
  completed_at timestamptz,
  unique (clinic_id, token_number)
);

-- Composite index matches exact queue order (equality -> priority DESC -> FIFO ASC)
-- Note: In PostgreSQL ASCII order, 'URGENT' > 'NORMAL' so priority desc puts URGENT first.
create index if not exists idx_tokens_queue
  on public.tokens (clinic_id, status, priority desc, token_number asc);

-- Enable Realtime broadcasts
alter publication supabase_realtime add table public.clinics;
alter publication supabase_realtime add table public.tokens;

-- Enable Row Level Security (RLS)
alter table public.clinics enable row level security;
alter table public.tokens enable row level security;

-- Public read policies (patients & TV need read access with zero login)
drop policy if exists "public_read_clinics" on public.clinics;
create policy "public_read_clinics" on public.clinics for select using (true);

drop policy if exists "public_read_tokens" on public.tokens;
create policy "public_read_tokens" on public.tokens for select using (true);

-- HACKATHON DEMO ONLY: Allow reception mutations via anon key.
-- PRODUCTION: Restrict writes to authenticated staff JWT roles (see Section 13).
drop policy if exists "demo_update_clinics" on public.clinics;
create policy "demo_update_clinics" on public.clinics for update using (true) with check (true);

drop policy if exists "demo_update_tokens" on public.tokens;
create policy "demo_update_tokens" on public.tokens for update using (true) with check (true);

-- Atomic token issuance (prevents duplicate tokens when 2 phones tap simultaneously)
create or replace function public.issue_token(
  p_clinic_id text,
  p_patient_label text default '',
  p_phone text default null,
  p_priority text default 'NORMAL'
)
returns public.tokens
language plpgsql
security definer
set search_path = public
as $$
declare
  v_next_num integer;
  v_token public.tokens;
begin
  if p_priority not in ('NORMAL', 'URGENT') then
    raise exception 'Invalid priority: %', p_priority;
  end if;

  update public.clinics
     set last_issued_token = last_issued_token + 1,
         updated_at = now()
   where id = p_clinic_id
  returning last_issued_token into v_next_num;

  if v_next_num is null then
    raise exception 'Clinic not found: %', p_clinic_id;
  end if;

  insert into public.tokens (clinic_id, token_number, patient_label, phone, priority, status)
  values (
    p_clinic_id,
    v_next_num,
    coalesce(nullif(trim(p_patient_label), ''), 'Walk-in #' || v_next_num),
    nullif(trim(p_phone), ''),
    p_priority,
    'WAITING'
  )
  returning * into v_token;

  return v_token;
end;
$$;

-- Atomic call-next-patient (respects URGENT priority + rolling avg wait time)
create or replace function public.call_next_patient(p_clinic_id text)
returns public.tokens
language plpgsql
security definer
set search_path = public
as $$
declare
  v_next public.tokens;
  v_avg integer;
begin
  perform 1 from public.clinics where id = p_clinic_id for update;

  update public.tokens
     set status = 'DONE',
         completed_at = now()
   where clinic_id = p_clinic_id
     and status = 'SERVING';

  select *
    into v_next
    from public.tokens
   where clinic_id = p_clinic_id
     and status = 'WAITING'
   order by priority desc, token_number asc
   limit 1
   for update;

  select least(15, greatest(3, round(avg(extract(epoch from (completed_at - served_at)) / 60.0))::integer))
    into v_avg
    from (
      select served_at, completed_at
        from public.tokens
       where clinic_id = p_clinic_id
         and status = 'DONE'
         and served_at is not null
         and completed_at is not null
         and completed_at > served_at
       order by completed_at desc
       limit 5
    ) recent;

  if v_next.id is not null then
    update public.tokens
       set status = 'SERVING',
           served_at = now()
     where id = v_next.id
    returning * into v_next;

    update public.clinics
       set current_token = v_next.token_number,
           avg_mins_per_patient = coalesce(v_avg, avg_mins_per_patient),
           updated_at = now()
     where id = p_clinic_id;
  else
    update public.clinics
       set avg_mins_per_patient = coalesce(v_avg, avg_mins_per_patient),
           updated_at = now()
     where id = p_clinic_id;
  end if;

  return v_next;
end;
$$;

-- One-click repeatable demo reset (seed 7 realistic Bihta PHC tokens incl. 1 URGENT)
create or replace function public.reset_demo_queue(p_clinic_id text default 'bihta-phc')
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform 1 from public.clinics where id = p_clinic_id for update;

  delete from public.tokens where clinic_id = p_clinic_id;

  insert into public.clinics (id, name, doctor_name, status, status_note, current_token, last_issued_token, avg_mins_per_patient)
  values (p_clinic_id, 'Primary Health Centre, Bihta', 'Dr. R.K. Verma (General OPD)', 'OPEN', '', 12, 18, 6)
  on conflict (id) do update
    set status = 'OPEN',
        status_note = '',
        current_token = 12,
        last_issued_token = 18,
        avg_mins_per_patient = 6,
        updated_at = now();

  insert into public.tokens (clinic_id, token_number, patient_label, priority, status, served_at)
  values
    (p_clinic_id, 12, 'Ramesh Kumar', 'NORMAL', 'SERVING', now() - interval '3 minutes'),
    (p_clinic_id, 13, 'Sunita Devi', 'NORMAL', 'WAITING', null),
    (p_clinic_id, 14, 'Mohan Prasad', 'URGENT', 'WAITING', null),
    (p_clinic_id, 15, 'Walk-in #15', 'NORMAL', 'WAITING', null),
    (p_clinic_id, 16, 'Asha Kumari', 'NORMAL', 'WAITING', null),
    (p_clinic_id, 17, 'Walk-in #17', 'NORMAL', 'WAITING', null),
    (p_clinic_id, 18, 'Suresh Yadav', 'NORMAL', 'WAITING', null);
end;
$$;

-- Seed immediately after creating schema:
select public.reset_demo_queue('bihta-phc');

-- Explicit execute grants for anon demo client
grant execute on function public.issue_token(text, text, text, text) to anon, authenticated;
grant execute on function public.call_next_patient(text) to anon, authenticated;
grant execute on function public.reset_demo_queue(text) to anon, authenticated;
```

---

## 7. Shared TypeScript & Wait-Time Contracts

**Frozen at Hour 0:30 by Kunal Raj.** Zero `any`. Discriminated unions for connection state so UI never renders ambiguous loading/offline combinations.

### `src/types/queue.ts`

```ts
export type DoctorStatus = 'OPEN' | 'BREAK' | 'CLOSED';
export type TokenPriority = 'NORMAL' | 'URGENT';
export type TokenStatus = 'WAITING' | 'SERVING' | 'DONE' | 'SKIPPED';
export type Language = 'en' | 'hi';

export interface Clinic {
  id: string;
  name: string;
  doctor_name: string;
  status: DoctorStatus;
  status_note: string;
  current_token: number;
  last_issued_token: number;
  avg_mins_per_patient: number;
  updated_at: string;
}

export interface QueueToken {
  id: string;
  clinic_id: string;
  token_number: number;
  patient_label: string;
  phone: string | null;
  priority: TokenPriority;
  status: TokenStatus;
  created_at: string;
  served_at: string | null;
  completed_at: string | null;
}

export type ConnectionState =
  | { status: 'connecting' }
  | { status: 'live'; lastUpdatedAt: string }
  | { status: 'offline'; lastSavedAt: string | null; reason: string };

export interface QueueSnapshot {
  clinic: Clinic;
  tokens: QueueToken[];
  servingToken: QueueToken | null;
  waitingQueue: QueueToken[]; // ALWAYS sorted: URGENT first, then token_number ASC
  connection: ConnectionState;
}
```

### `src/lib/waitTime.ts` (Single Source of Truth for Queue Math)

Using one shared helper guarantees **Urvashi's `/`**, **Anirudh's `/reception`**, and **`/tv`** never disagree on *"people ahead"* or ETA — especially when an `URGENT` patient jumps the line!

```ts
import type { Clinic, QueueToken } from '../types/queue';

export function sortWaitingQueue(tokens: QueueToken[]): QueueToken[] {
  return tokens
    .filter((t) => t.status === 'WAITING')
    .sort((a, b) => {
      if (a.priority !== b.priority) {
        return a.priority === 'URGENT' ? -1 : 1;
      }
      return a.token_number - b.token_number;
    });
}

export interface TokenEstimate {
  positionsAhead: number;
  estimatedWaitMins: number;
  isSoonAlert: boolean; // True when 0..3 people ahead
  isBeingServed: boolean;
}

export function getTokenEstimate(
  tokenNumber: number,
  clinic: Clinic,
  waitingQueue: QueueToken[],
  servingToken: QueueToken | null
): TokenEstimate | null {
  if (servingToken?.token_number === tokenNumber) {
    return { positionsAhead: 0, estimatedWaitMins: 0, isSoonAlert: true, isBeingServed: true };
  }

  const index = waitingQueue.findIndex((t) => t.token_number === tokenNumber);
  if (index === -1) return null;

  const avg = Math.min(15, Math.max(3, clinic.avg_mins_per_patient));
  const positionsAhead = index;
  return {
    positionsAhead,
    estimatedWaitMins: positionsAhead * avg,
    isSoonAlert: positionsAhead <= 3,
    isBeingServed: false,
  };
}
```

---

## 8. Team Division & Ownership (Kunal · Urvashi · Anirudh)

Disjoint file ownership = **zero merge conflicts** during a high-pressure 5-hour sprint.

### Kunal Raj — Team Lead (Backend, Realtime Sync & Deploy)
- **Branch:** `feat/kunal-backend`
- **Owns:** `supabase/schema.sql`, `vercel.json`, `.env.example`, `src/types/queue.ts`, `src/lib/supabase.ts`, `src/lib/waitTime.ts`, `src/services/queueService.ts`, `src/hooks/useClinicQueue.ts`, `src/App.tsx` (thin router).
- **Exact Deliverables:**
  1. Scaffold repo + Vite/React/TS/Tailwind + connect **Vercel auto-deploy** by Hour 0:30.
  2. Provision Supabase, run `schema.sql`, verify seeded `bihta-phc` data appears cleanly.
  3. Ship a **mock-enabled `useClinicQueue`** at Hour 0:45 so Urvashi and Anirudh never sit blocked waiting for API keys.
  4. Wire live Supabase Realtime listener (`postgres_changes` on `clinics` + `tokens`) with `localStorage` snapshot cache & `ConnectionState`.
  5. Test concurrent `issueToken()` calls from 2 phones simultaneously (verify zero duplicate token numbers).
  6. **Team Lead Duties:** Run 5-minute syncs at **0:45, 2:30, 3:45, 4:30**; merge PRs in order (`Kunal → Urvashi → Anirudh`); call **code freeze at 4:30**.
- **Done When:** Zero duplicate tokens under simultaneous taps, <300ms sync across 2 phones + laptop, offline fallback displays last saved snapshot cleanly on Airplane Mode, `npm run build` passes with zero TS errors.

### Urvashi Rajput — Patient Mobile View, Voice & Accessibility Lead
- **Branch:** `feat/urvashi-patient-ui`
- **Owns:** `src/i18n/translations.ts`, `src/lib/audio.ts`, `src/lib/whatsapp.ts`, `src/components/LanguageToggle.tsx`, `src/components/ConnectionBadge.tsx`, `src/components/StatusBanner.tsx`, `src/components/TokenCard.tsx`, `src/pages/PatientView.tsx`.
- **Exact Deliverables:**
  1. Shared EN/Hindi dictionary matching [Section 4](#standard-en--hindi-copy-dictionary-shared-between-urvashi--anirudh).
  2. `/` Patient Mobile View: traffic-light `StatusBanner`, giant 72–96px `Now Serving` numeral, 1-tap `Get Live Token`, **Track Paper Token #** (2-digit numeric input, `font-size: 16px`), live progress bar, sticky `EN / हिं` toggle.
  3. `src/lib/audio.ts`: Web Speech API (`voiceschanged` listener, matches `hi-IN` **and** `hi_IN`, utterance GC guard, `cancel()` before speaking) + Web Audio chime + gesture unlock helper.
  4. Automatic **3-spots-away** alert (emerald high-contrast banner + chime once per threshold crossing + `wa.me` share link via `src/lib/whatsapp.ts`).
  5. Test live on a **real 360px Android phone** — verify Hindi labels never overflow or clip buttons.
- **Done When:** A first-time user gets a token in 1 tap, hears clear Hindi speech after 1 tap, gets the chime + green alert when 3 spots away, and sees readable text even if audio is muted or unsupported.

### Anirudh — Reception Dashboard, Waiting-Room TV, QR & Pitch Lead
- **Branch:** `feat/anirudh-reception-tv`
- **Owns:** `src/components/PinGate.tsx`, `src/components/QrModal.tsx`, `src/components/QueueList.tsx`, `src/pages/ReceptionView.tsx`, `src/pages/TvDisplayView.tsx`, `src/pages/NotFoundView.tsx`.
- **Exact Deliverables:**
  1. `/reception`: demo PIN gate (`1234`), giant `Next Patient` button, `+ Walk-In Token` sheet (optional label & phone), 3-state Doctor Status toggle (`OPEN` / `BREAK` / `CLOSED` + optional note like `"Back at 1:30 PM"`), live waiting list with `Urgent` toggle & `Skip`, and **confirmed** `Reset Demo` button.
  2. `/tv`: full-screen hospital display (`120px+` numerals), explicit **`Enable Sound / आवाज़ चालू करें`** button (unlocks autoplay!), bell chime + voice announcement whenever `current_token` changes, embedded scannable SVG QR pointing to live `/`.
  3. `QrModal` reusable button on `/reception` too so staff can show the QR straight from a phone.
  4. Own the **2.5-minute 3-device demo script** and judge Q&A cheat sheet — run 2 timed rehearsals with Kunal & Urvashi.
- **Done When:** Compounder flow works one-handed, `/tv` reads cleanly from 10 feet away under projector glare, QR scans cleanly onto a judge's phone, and `Reset Demo` restores the exact 7-token Bihta PHC queue.

### Shared Integration Contract (Urvashi & Anirudh only import these — never call `supabase` directly)
- `useClinicQueue('bihta-phc')` → `{ snapshot, isLoading, error, retry }`
- `issueToken({ clinicId, patientLabel?, phone?, priority? })` → `Promise<QueueToken>`
- `callNextPatient(clinicId)` → `Promise<QueueToken | null>`
- `toggleDoctorStatus(clinicId, status, note?)` → `Promise<void>`
- `markUrgent(tokenId, priority)` → `Promise<void>`
- `skipToken(tokenId)` → `Promise<void>`
- `resetDemo(clinicId)` → `Promise<void>`

---

## 9. Hour-by-Hour 5-Hour Execution Plan

| Window | Phase | Kunal Raj *(Lead · Backend)* | Urvashi Rajput *(Patient UI & Voice)* | Anirudh *(Reception, TV & Pitch)* | Sync Gate |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **0:00 – 0:45** | **Setup & Lock** | Init Git repo, Vite + TS + Tailwind, `vercel.json`, live Vercel deploy. Provision Supabase + run `schema.sql`. Freeze `src/types/queue.ts` & `waitTime.ts`. | Finalize `translations.ts` (EN + Hindi). Sketch `/` wireframe using verified color tokens. | Sketch `/reception` & `/tv` layouts. Confirm demo PIN (`1234`), live QR URL, and draft opening pitch lines. | **0:45 Sync:** Blank app live on Vercel; types frozen |
| **0:45 – 2:30** | **Parallel Core Build** | Write `supabase.ts`, `queueService.ts`, `useClinicQueue.ts` (Realtime + `localStorage` offline fallback + mock fallback flag). | Build `StatusBanner`, `TokenCard`, `LanguageToggle`, `ConnectionBadge`, `PatientView` (`/`): Get Token + Paper Token # + progress bar. | Build `PinGate`, `QueueList`, `QrModal`, `ReceptionView` (`/reception`): Next Patient, Walk-In, Status toggle, Urgent, Skip. | **2:30 Merge:** Kunal → Urvashi → Anirudh. `npm run build` green |
| **2:30 – 3:45** | **High-Impact UX** | Stress-test simultaneous taps on 2 phones. Tune reconnect badge, clean error copy, verify `resetDemo()` restores seed cleanly. | Wire `audio.ts` (Hindi/English TTS + chime + unlock), auto **3-spots-away** alert (fires once per crossing), and `wa.me` share button. | Build `TvDisplayView` (`/tv`): huge numerals, `Enable Sound` unlock, ding + voice callout on advance, embedded QR code. | **3:45 Sync:** Full 3-device live sync verified on Vercel URL |
| **3:45 – 4:30** | **Bulletproof & Polish** | Test on mobile data (4G hotspot) + Airplane Mode offline banner. Remove console noise & verify `vercel.json` reload on `/reception` & `/tv`. | Real 360px Android audit: Hindi wrap/overflow check, 56px+ buttons, `16px` input font, text fallback without TTS voice pack. | Confirm `Reset Demo` modal, check `/tv` contrast under room lighting/projector, add live URL + screenshots to `README.md`. | **4:30 Freeze:** `main` frozen — critical fixes only |
| **4:30 – 5:00** | **Rehearse & Pitch** | Verify Supabase & Vercel dashboards healthy; keep backup hotspot ready. | Run 2 timed 2.5-min dry runs + test edge cases (`BREAK → OPEN`, `URGENT` jump, paper token #17). | Lead 3-device demo choreography + polish ABDM/DLT/security Q&A answers. | **Ready on stage** |

---

## 10. Folder Structure, Git Workflow & Quick Setup

### Planned Folder Structure

```text
opd-queue/
├── supabase/
│   └── schema.sql                # Tables, index, RLS, Realtime, atomic RPCs + Bihta seed
├── src/
│   ├── types/
│   │   └── queue.ts              # LOCKED shared contract (Kunal)
│   ├── i18n/
│   │   └── translations.ts       # EN / Hindi copy (Urvashi)
│   ├── lib/
│   │   ├── supabase.ts           # Typed env-validated client (Kunal)
│   │   ├── waitTime.ts           # Priority sort + clamped ETA helper (Kunal)
│   │   ├── audio.ts              # Web Speech (hi-IN/hi_IN) + Web Audio chime (Urvashi)
│   │   └── whatsapp.ts           # Encoded wa.me deep link builder (Urvashi)
│   ├── services/
│   │   └── queueService.ts       # All RPC/DB calls (Kunal)
│   ├── hooks/
│   │   └── useClinicQueue.ts     # Realtime + localStorage offline fallback (Kunal)
│   ├── components/
│   │   ├── ConnectionBadge.tsx   # Live / Updated Xs ago / Offline pill (Urvashi)
│   │   ├── LanguageToggle.tsx    # Sticky EN / हिं switch (Urvashi)
│   │   ├── StatusBanner.tsx      # Green / Amber / Red traffic-light header (Urvashi)
│   │   ├── TokenCard.tsx         # 72-96px numeral + voice readout + bar (Urvashi)
│   │   ├── PinGate.tsx           # Demo PIN gate 1234 (Anirudh)
│   │   ├── QueueList.tsx         # Live waiting list + Urgent/Skip (Anirudh)
│   │   └── QrModal.tsx           # Scannable SVG QR pointing to / (Anirudh)
│   ├── pages/
│   │   ├── PatientView.tsx       # / (Urvashi)
│   │   ├── ReceptionView.tsx     # /reception (Anirudh)
│   │   ├── TvDisplayView.tsx     # /tv (Anirudh)
│   │   └── NotFoundView.tsx      # Fallback route (Anirudh)
│   ├── App.tsx                   # Thin route shell (Kunal)
│   ├── index.css                 # Tailwind + verified color tokens
│   └── main.tsx
├── vercel.json                   # SPA rewrite for /reception & /tv reloads
├── .env.example
└── README.md
```

### `.env.example`

```env
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-supabase-anon-key>
VITE_CLINIC_ID=bihta-phc
VITE_RECEPTION_PIN=1234
```

### `vercel.json` (Prevents 404 on Refreshing `/reception` or `/tv`)

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

### Quick Local Setup

```bash
# 1. Clone & install
npm install

# 2. Configure environment
cp .env.example .env
# Fill VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY from Supabase -> Settings -> API

# 3. Database setup
# Paste supabase/schema.sql into Supabase SQL Editor and click Run
# (Automatically seeds 'bihta-phc' with 7 realistic tokens including 1 URGENT)

# 4. Run locally
npm run dev
```

### Git Workflow Rules (Zero Conflicts)
1. `main` is **always deployable** (Vercel auto-deploys on push).
2. Work only on your branch: `feat/kunal-backend`, `feat/urvashi-patient-ui`, `feat/anirudh-reception-tv`.
3. Never edit another teammate's owned files without telling them first.
4. Merge order at **Hour 2:30** & **3:45**: **Kunal → Urvashi → Anirudh** (pull `main` immediately after Kunal merges).
5. Code freeze at **Hour 4:30** — only demo-breaking bugfixes allowed on `main`.

---

## 11. Critical Engineering Gotchas & Pre-Demo Checklist

### 6 Real-World Bugs We Solve Upfront
1. **Simultaneous Token Race Condition:** Never do `last_issued_token + 1` in frontend JS. Use `issue_token()` RPC (`UPDATE ... RETURNING` locks the clinic row atomically).
2. **`URGENT` Jump Corrupting "People Ahead":** Never compute `myToken - currentToken`. Always use `getTokenEstimate()` on the `priority DESC, token_number ASC` sorted `waitingQueue`.
3. **Silent Hindi Voice on Mobile Browsers:**
   - `speechSynthesis.getVoices()` starts empty → listen to `voiceschanged`.
   - Some Android ROMs report `hi_IN` (underscore) instead of `hi-IN` → match both (`v.lang === 'hi-IN' || v.lang === 'hi_IN'`).
   - Chrome garbage-collects long utterances mid-sentence → store active `SpeechSynthesisUtterance` in a module-level variable until `onend`/`onerror`.
   - Budget phones without Hindi voice packs still show full readable Hindi text.
4. **Autoplay Blocking Chimes on `/tv`:** Mobile Chrome & desktop browsers block audio until a user clicks inside the page. Put a prominent **`Enable Sound / आवाज़ चालू करें`** button on `/tv` that resumes `AudioContext` and plays a soft test blip.
5. **Broken `wa.me` Links:** Strip non-digits; prepend `91` for 10-digit Indian numbers; always wrap Hindi message text in `encodeURIComponent(...)`.
6. **Stale Alert Loops:** Store a `notifiedTokenRef` per token number so the 3-spots-away chime triggers **once**, not on every unrelated DB update!

### Pre-Demo Verification Checklist (Run at Hour 4:30)
- [ ] `Reset Demo` restores `bihta-phc` to `#12 SERVING`, `#14 URGENT`, 6 waiting tokens — tested **twice**
- [ ] Reloading `/reception` and `/tv` directly on Vercel URL returns `200`, not `404`
- [ ] Tested on **mobile data** (4G hotspot), not just venue Wi-Fi
- [ ] Toggling **Airplane Mode** shows `Offline · Showing last saved token` without crashing
- [ ] **Enable Sound** clicked on Laptop `/tv` and volume confirmed audible in the room
- [ ] QR code scanned from Laptop `/tv` by a **different phone** opens live `/` cleanly
- [ ] Hindi labels checked on a **360px phone screen** (zero overflow/truncation)
- [ ] `npm run build` succeeds with **zero TypeScript errors** and clean browser console

---

## 12. 2.5-Minute Live Demo Choreography & Judge Q&A

**No slide deck needed — let the 3 synced devices tell the story.**

| Timestamp | Speaker / Device | Exact Action on Stage | What Judges Feel |
| :--- | :--- | :--- | :--- |
| **0:00 – 0:20** | **Kunal Raj** *(Laptop `/tv`)* | Shows full-screen **`Bihta PHC · Dr. R.K. Verma · Now Serving #12 · Doctor Available`** + QR code. Sets the scene: *"Before a 55-year-old villager spends ₹80 and 2 hours traveling..."* | Instant real-world empathy |
| **0:20 – 0:50** | **Anirudh** *(Phone 1 `/reception`)* | Taps **`+ Walk-In Token`** → creates **`#19`** right into the same live queue (proves **no smartphone** is needed). | Practical Bharat inclusion |
| **0:50 – 1:30** | **Urvashi Rajput** *(Phone 2 `/` or Judge's phone!)* | Invites a judge to scan the QR on `/tv`. Taps **`Get Live Token`** → gets **`#20`**, toggles **`हिं`**, taps **`सुनें (Listen)`** → Hindi voice reads live token & wait time out loud. | Unforgettable interactive "wow" |
| **1:30 – 2:15** | **Anirudh → All 3 Screens** | Toggles **`Doctor on Break ("Back at 1:30 PM")`** → TV + Patient Phone flip **Amber instantaneously**. Switches back to **`OPEN`**, calls **`Next Patient`** (note **`#14 URGENT`** jumps fairly!) until tracked token hits **3 spots away** → **chimes out loud, flashes green, reveals `wa.me` button**. | Rock-solid real-time engineering |
| **2:15 – 2:30** | **Anirudh** *(Close)* | *"Zero login. Zero ABHA hurdle. Zero DLT wait. Zero AI hallucination. Built in 5 hours to wrap around any existing PHC today."* | Crisp, memorable finish |

### Judge Q&A Cheat Sheet

| Likely Judge Question | Sharp, Evidence-Backed Answer | Lead |
| :--- | :--- | :--- |
| **"How is this different from ABDM Scan & Share?"** | *"Scan & Share is great in urban counters (29Cr+ registrations), but needs a smartphone, ABHA ID, HMIS, and standing in the lobby. We complement ABDM with **before-you-leave status, live wait tracking, Hindi voice, and walk-in inclusion**."* | Anirudh |
| **"What about villagers with feature phones or no phone?"** | *"Today: the compounder issues walk-in tokens into the same queue and any family member or neighbor tracks that 2-digit number. Post-hackathon: a **missed-call IVR callback** reading the exact same DB row in Hindi/Bhojpuri."* | Urvashi |
| **"Why not automatic SMS?"** | *"TRAI DLT compliance takes **5–10 business days** plus KYC/template approval (~₹5,900 incl. GST). In a 5-hour sprint, in-browser chime + `wa.me` works instantly. In production, a state health dept plugs in one approved DLT template."* | Kunal |
| **"What if two patients tap Get Token at the exact same millisecond?"** | *"Atomic PostgreSQL row locking in our `issue_token()` RPC (`UPDATE ... RETURNING`). Duplicate tokens are mathematically impossible."* | Kunal |
| **"What if the AI hallucinates medical advice?"** | *"Zero LLMs on the critical path. Wait times, priority ordering, and alerts are 100% deterministic SQL + math — fast, free, zero hallucination."* | Kunal |
| **"Is patient data safe / DPDP friendly?"** | *"Zero medical records, diagnoses, or Aadhaar/ABHA stored — only token numbers and optional labels/phones for `wa.me`. Production replaces demo PIN `1234` with staff auth, strict RLS, and nightly phone-number auto-purge."* | Kunal |

---

## 13. Security Limitations & Post-Hackathon Roadmap

### Current Hackathon Limitations (Transparent by Design)
- Reception PIN `1234` is a **client-side demo convenience gate**, not production authentication.
- Demo `update` policies and `reset_demo_queue()` exist **only** for repeatable hackathon judging and must be locked down behind staff auth before any real clinic pilot.
- Audio callouts depend on browser autoplay unlock & installed TTS voice packs (always backed by visible bilingual text).

### Post-Hackathon Production Roadmap
1. **Production Auth & DPDP Hardening:** Supabase Auth with `staff` JWT role, strict RLS write policies, rate limiting on `issue_token()`, remove `reset_demo_queue()`, nightly auto-deletion of optional phone numbers.
2. **True Feature-Phone Access:** Exotel / Knowlarity **missed-call IVR webhook** reading `current_token` & `status` aloud in Hindi, Bhojpuri, and Maithili.
3. **Official Messaging:** State-approved **TRAI DLT transactional SMS** + **WhatsApp Cloud API** auto-alerts at 3 spots away.
4. **Multi-Clinic & Multi-Room Scaling:** Dynamic `/c/:clinicSlug` routes + separate queues (General OPD, ANC/Maternal, Pharmacy, Lab) on the exact same indexed schema.
5. **ABDM / HMIS Bridge:** Webhook connector syncing ABDM Scan & Share tokens into `tokens` so PHCs gain live wait visibility with zero double-entry.
6. **PWA Offline Write Queue:** Service worker + IndexedDB mutation queue so compounders keep issuing tokens through 10-minute rural signal dropouts.

---

## 14. Real-World Adoption, Cost & Pilot KPIs

- **Pilot Cost (1–5 PHCs):** **₹0/month** during validation using Supabase Free (200 concurrent connections) + Vercel Hobby + existing compounder phone + printed A4 QR poster. *(Production scaling moves to paid Supabase Pro + DLT/IVR telecom costs.)*
- **Distribution Channel (Zero Marketing Budget):**
  - Laminate **one A4 QR poster** at the PHC gate, local *kirana*/medical store, and village *chaupal*.
  - Onboard via **ASHA workers & compounders** during morning OPD briefings — zero patient training needed.
- **Pilot Success KPIs to Track:**
  1. % of patients checking doctor status **before arriving** at the PHC (avoided wasted trips).
  2. Reduction in perceived lobby crowding & counter interruptions (*"mera number kab aayega?"*).
  3. % of queue handled via **hybrid walk-in tokens** (measuring inclusion of non-smartphone patients).
  4. Median discrepancy between predicted ETA and actual wait time.

---

## 15. Verified Sources

1. **Rural PHC Demographics (47.9% aged 45+, 29.2% aged 30–45, distance & literacy barriers):** *Utilisation of rural primary health centers for outpatient services – a study based on Rajasthan, India*, *BMC Health Services Research* (via PubMed Central / ResearchGate).
2. **Ayushman Arogya Mandirs (~1.80–1.87 lakh) & e-Sanjeevani (41+ crore teleconsultations):** MoHFW / Press Information Bureau (PIB) releases (2025–2026).
3. **IPHS 2022 PHC Norms (1 per 30,000 plains · 1 per 20,000 hilly/tribal · 6h OPD):** National Health Systems Resource Centre (NHSRC), Vol. III.
4. **ABDM Scan & Share (29+ crore registrations across 34,500+ facilities) & rural adoption gaps:** National Health Authority (NHA) / PIB (2026) & field literacy evaluations.
5. **Bihar Doctor Ratio (~1 per 22,000), CHC Specialist Shortfalls (70–80%+) & Under-Sanctioning Paradox:** Rural Health Statistics (RHS), CAG audits & public health coverage.
6. **TRAI DLT SMS Timelines (5–10 business days, ~₹5,900 PE fee, variable scrubbing):** TRAI TCCCPR 2018 implementation guidelines.
7. **Supabase Free Tier (200 conns, 2M msgs/mo, 100 msgs/s, 500 MB) & Firebase Spark (50k reads, 20k writes/day, 1 GiB):** Official Supabase & Google Firebase documentation (2025–2026).
8. **Web Speech API (`hi-IN` / `hi_IN`, `voiceschanged`, GC & autoplay quirks):** MDN Web Docs & cross-browser mobile speech references.
