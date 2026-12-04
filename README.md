# KrishiBid AI — কৃষিবিড এআই (Aethermind 2026 Round 1 Frontend Mockup)

**KrishiBid AI** is a bilingual (Bangla & English), mobile-first agricultural marketplace and farmer intelligence frontend prototype designed for Bangladesh.

> **Round 1 Competition Notice (Mockup Limitations):** In compliance with the Aethermind 2026 Official Rulebook (prior to December 11, 2026 at 12:00 PM), this repository contains **only the static Round 1 frontend UI mockup and essential public documentation**. All marketplace listings, bidding, checkout, KYC flows, crop disease diagnosis, and agronomy advisory conversations run exclusively on **local in-browser mock data and simulated state** (`frontend/src/lib/mockData.ts`, `frontend/src/lib/api.ts`). **No backend server, database schema, live API integration, or AI/ML inference model is implemented or included.**

---

## Problem Statement

Smallholder farmers in Bangladesh frequently face fragmented market access, opaque intermediary pricing, and difficulty connecting directly with wholesale and institutional buyers. At the same time, buyers struggle to discover graded produce lots, and farmers lack accessible Bangla-language tools for crop health guidance and government agricultural schemes.

## Proposed Solution

KrishiBid AI presents an integrated, mobile-first digital agricultural commerce and advisory interface featuring:

- **Direct Farm-to-Buyer Marketplace:** Transparent live-style auctions and fixed-price produce listings with district and category filtering.
- **Simulated Escrow & Order Tracking:** Role-based buyer and farmer order workflows showing payment hold/release stages and delivery milestones.
- **Crop & Market Intelligence UI:** Interactive UI mockups for leaf disease diagnosis, Bangla agronomy advisory Q&A, and regional market price snapshots.
- **Learning & Agricultural Schemes:** Farmer training modules and a searchable directory of agricultural subsidy/credit programs.

## Target Users

- **Farmers & Farm Owners:** Listing produce lots, tracking bids/orders, requesting payouts, and exploring simulated crop advisory tools.
- **Wholesale & Institutional Buyers:** Discovering graded produce, placing simulated bids, buying at fixed prices, and tracking orders.
- **Platform Reviewers / Admins (Demo Role):** Reviewing simulated KYC queues and editorial advisories.

---

## Main Features Demonstrated

- **Public Marketplace:** Guest & Market Home (`/`), About (`/about`), Live Auctions (`/auctions`), Fixed-Price Shop (`/shop`), Categories (`/categories`), Listing Detail (`/listing/:id`), Market Insights (`/insights`), Learning Centre (`/learn`), Schemes (`/schemes`), Blog (`/blog`), and Contact (`/contact`).
- **Role-Based Demo Journeys (`/login`):** Instant one-click demo sign-in for **Demo Farmer**, **Demo Buyer**, and **Demo Admin** views (simulated in-memory/localStorage state only).
- **Bilingual Support (বাংলা / English):** Instant locale toggle with bundled `Noto Sans Bengali` WOFF2 fonts.

---

## Technology Stack

- **Framework & Build:** React 19, TypeScript 5.7, Vite 6, `vite-plugin-pwa`
- **Styling:** Tailwind CSS 3.4, PostCSS, Autoprefixer
- **Routing & Client State:** React Router v7, TanStack Query v5, Zustand v5
- **Internationalization:** `i18next`, `react-i18next`

---

## Local Setup & Preview Instructions

### Prerequisites
- Node.js `>= 18` and `npm`

### Run Locally
```bash
cd frontend
npm install
npm run typecheck
npm run dev
```
Open `http://localhost:5173` in your browser.

### Preview Production Build
```bash
cd frontend
npm run build
npm run preview
```

### Quick Walkthrough
1. Visit `/` to inspect the bilingual marketplace homepage and switch between **বাংলা** and **EN** in the header.
2. Visit `/auctions` or `/shop` and open any produce lot (`/listing/lst-101`) to test simulated bidding/ordering.
3. Visit `/login` to switch into the **Demo Farmer**, **Demo Buyer**, or **Demo Admin** dashboards, or test `/diagnose` and `/advisor` `[Demo Mode]` UI flows.

---

## Disclosures

### External APIs & Services Disclosure
- **None in Round 1.** This static frontend mockup makes **zero** external HTTP/REST/GraphQL API calls, WebSocket connections, or cloud database requests. Static reference URLs (`moa.gov.bd`, `bari.gov.bd`, `brri.gov.bd`, `dae.gov.bd`) are informational text links only.

### AI Tools Used
- AI coding assistance was used during UI prototyping, TypeScript/Tailwind refactoring, bilingual copy structuring, and pre-push compliance auditing. No AI/ML model inference runs in the application; crop diagnosis and advisor screens use deterministic local simulation responses.

### Open-Source Tools & Licences
- **Repository Code & Brand Artwork:** MIT License — see [LICENSE](./LICENSE).
- **Typography (`Noto Sans Bengali`):** SIL Open Font License 1.1 (`OFL-1.1`) — see [frontend/public/fonts/LICENSE.txt](./frontend/public/fonts/LICENSE.txt).
- **Agricultural Photography:** Bundled WebP images in `frontend/public/assets/agriculture/` are verified Wikimedia Commons photographs (`CC BY 4.0`, `CC BY-SA 4.0`, `CC BY-SA 3.0`) — see [docs/ASSET_CREDITS.md](./docs/ASSET_CREDITS.md) for full per-image attribution.
- **Frontend Packages:** Open-source MIT/ISC/Apache-2.0 packages listed in [frontend/package.json](./frontend/package.json).

---

## Repository Structure

```text
Aethermind-2026-KrishiBid-AI/
├── frontend/
│   ├── public/
│   │   ├── assets/agriculture/   # 11 verified Wikimedia WebP agricultural images
│   │   ├── assets/brand/         # Concept A brand SVGs, favicons, social PNG
│   │   └── fonts/                # Noto Sans Bengali WOFF2 + OFL-1.1 license
│   ├── src/                      # React components, pages, i18n, local mock data
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.ts
├── docs/
│   ├── ASSET_CREDITS.md          # Image & font attribution and licence inventory
│   ├── PRODUCT_FEATURES.md       # Round 1 mockup feature summary
│   ├── PROJECT_OVERVIEW.md       # Problem, solution & architecture overview
│   └── SDG_ALIGNMENT.md          # UN SDG alignment summary
├── .gitignore
├── LICENSE
└── README.md
```
