# MarketPulse — AI-Powered B2B Sales & Marketing Intelligence Platform

> **Build. Analyze. Prioritize. Convert.**

MarketPulse is a MERN-stack B2B Account-Based Marketing (ABM) & Sales Intelligence platform inspired by Demandbase, built specifically to help an enterprise Jewellery ERP vendor (**AureliaERP**) track, score, target, and convert jewellery manufacturers, wholesalers, and retailers.

---

## Key Capabilities
- **Role-Based Access Control (RBAC):** JWT authentication + `bcryptjs` hashing across `Admin`, `Sales Manager`, `Sales Representative`, and `Marketing Manager`.
- **Company & Account Database:** Full CRUD, soft-archive/restore, debounced search, multi-facet filtering (`industry`, `location`, `companySize`, `status`, `intentTier`), sorting, and server-side pagination.
- **Contacts & 7-Stage Leads Pipeline:** Stakeholder management + dual Kanban/Table pipeline (`New → Contacted → Qualified → Proposal → Negotiation → Converted / Lost`) with notes & follow-up scheduling.
- **AureliaERP Demonstration Microsite (`/erp-demo`) & Activity Tracking:** Public vertical SaaS website with simulated company visitor tracking (`HOMEPAGE_VISIT`, `PRODUCT_VISIT`, `PRICING_VISIT`, `BROCHURE_DOWNLOAD`, `CONTACT_FORM`, `REPEATED_VISIT`), downloadable brochure, and optional automatic lead creation.
- **Backend Buying Intent Scoring Engine:** Deterministic scoring (`+5/+10/+20/+15/+30/+10`) normalized `0–100`, duplicate/burst-click protection, and `Low (0–39)` / `Medium (40–69)` / `High (70–100)` classification.
- **Marketing Campaign Management:** Dynamic audience rule matching (`industry`, `location`, `companySize`, `minIntentScore`), `CampaignAccounts` linkage, and conversion analytics.
- **Executive Analytics Dashboard:** MongoDB `$group` / `$lookup` aggregation pipelines powering 8 KPI cards and 6 Recharts visualizations.
- **Follow-Up Tasks & Real-Time Socket.IO Notifications:** Automatic `Overdue` evaluation + live WebSocket alerts persisted in MongoDB.
- **AI Intelligence Extensions:** AI Account Summary, Natural Language Company Search, AI Sales Assistant, and AI Campaign Copy Generator (supports optional `GEMINI_API_KEY` or built-in deterministic intelligence).

---

## Local Setup & Installation

### Prerequisites
- Node.js `v20+`
- MongoDB (local service on `mongodb://127.0.0.1:27017/marketpulse` or MongoDB Atlas URI)

### 1. Backend Setup
```bash
cd backend
npm install
copy .env.example .env   # Adjust MONGO_URI or JWT_SECRET if needed
npm run seed:all         # Seeds users, companies, contacts, leads, activities, campaigns & tasks
npm run dev              # Starts API + Socket.IO on http://localhost:5000
```

### 2. Frontend Setup
```bash
cd frontend
npm install
copy .env.example .env
npm run dev              # Starts Vite React app on http://localhost:5173
```

---

## Seeded Demo Accounts (Password: `MarketPulse@123`)
| Role | Email | Focus |
| :--- | :--- | :--- |
| `Admin` | `admin@marketpulse.io` | Full access + User Management |
| `Sales Manager` | `manager@marketpulse.io` | Team pipeline, rep assignment, analytics |
| `Sales Representative` | `rep@marketpulse.io` | Assigned accounts, leads, tasks |
| `Marketing Manager` | `marketing@marketpulse.io` | Campaigns, audience targeting, marketing analytics |

---

## Module-Wise Branch History
| Branch | Module |
| :--- | :--- |
| `feat/module-0-foundation` | Architecture, 9-collection Mongoose schemas, ER docs & Atelier UI shell |
| `feat/module-1-auth-users` | JWT auth, bcrypt hashing, RBAC, Profile & Admin User Management |
| `feat/module-2-companies` | Company CRUD, search, multi-filters, sorting & pagination |
| `feat/module-3-contacts-leads` | Contacts directory & 7-stage Kanban/Table Leads pipeline |
| `feat/module-4-activity-tracking` | AureliaERP Demo Microsite & Visitor Activity Timeline |
| `feat/module-5-intent-scoring` | Buying Intent Scoring Engine (`0–100`) & Score Breakdown UI |
| `feat/module-6-campaigns` | Marketing Campaigns, Audience Rule Matcher & Campaign Analytics |
| `feat/module-7-analytics-dashboard` | MongoDB Aggregation API & 6-Chart Recharts Dashboard |
| `feat/module-8-tasks-notifications` | Follow-Up Tasks & Real-Time Socket.IO Notifications |
| `feat/module-9-ai-polish-docs` | AI Extensions, Unified Seeder, Postman Collection & Docs |

---

## Documentation
- [Database Design & ER Diagram](./docs/DATABASE_DESIGN.md)
- [REST API & Socket.IO Documentation](./docs/API_DOCUMENTATION.md)
- [Postman Collection v2.1](./docs/MarketPulse.postman_collection.json)
