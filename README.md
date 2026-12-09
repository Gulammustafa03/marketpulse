# MarketPulse — AI-Powered B2B Sales & Marketing Intelligence Platform

> **Build. Analyze. Prioritize. Convert.**

MarketPulse is a MERN-stack B2B Account-Based Marketing (ABM) & Sales Intelligence platform inspired by Demandbase, tailored for tracking and prioritizing jewellery ERP prospects across manufacturers, wholesalers, and retailers.

## Tech Stack
- **Frontend:** React.js (Vite), Tailwind CSS, React Router, Axios, Recharts, Lucide Icons, Socket.IO Client
- **Backend:** Node.js, Express.js, Mongoose ODM, JWT Authentication, bcrypt, Socket.IO, Multer
- **Database:** MongoDB

## Module-Wise Branch Structure
Each module is developed in its own dedicated branch before integration into `main`:
- `feat/module-0-foundation` — Architecture, 9-collection MongoDB schema & ER design, Express + React shell, Atelier design system
- `feat/module-1-auth-users` — Authentication, JWT, bcrypt, RBAC (`Admin`, `Sales Manager`, `Sales Representative`, `Marketing Manager`), User management
- `feat/module-2-companies` — Company & Account Management (CRUD, server-side search, filtering, sorting, pagination)
- `feat/module-3-contacts-leads` — Contact & Lead Management (7-stage pipeline Kanban & table, assignments, notes, follow-ups)
- `feat/module-4-activity-tracking` — Demonstration Jewellery ERP website (`AureliaERP`) + Visitor Activity Tracking
- `feat/module-5-intent-scoring` — Backend Buying Intent Scoring Engine (`0–100`, Low/Medium/High classification, deduplication)
- `feat/module-6-campaigns` — Marketing Campaign Management & Automated Audience Targeting
- `feat/module-7-analytics-dashboard` — MongoDB Aggregation Analytics & Recharts Executive Dashboards
- `feat/module-8-tasks-notifications` — Follow-Up Task Management & Real-Time Socket.IO Notifications
- `feat/module-9-ai-polish-docs` — AI extensions, seed data, Postman collection & final documentation

## Documentation
- [Database Design & ER Diagram](./docs/DATABASE_DESIGN.md)
