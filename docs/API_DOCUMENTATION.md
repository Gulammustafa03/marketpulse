# MarketPulse — REST API & Socket.IO Documentation

Base URL: `http://localhost:5000/api`  
Authentication: `Authorization: Bearer <jwt_token>`

---

## 1. Health & Diagnostics
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Server & MongoDB connection diagnostics |

## 2. Authentication (`/auth`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | Register user (first user becomes `Admin`, others `Sales Representative`) |
| `POST` | `/auth/login` | Public | Authenticate user & issue JWT |
| `POST` | `/auth/logout` | Protected | Log out current session |
| `GET` | `/auth/me` | Protected | Get authenticated user profile |
| `PUT` | `/auth/profile` | Protected | Update `name`, `phone`, `department` |
| `PUT` | `/auth/change-password` | Protected | Verify current password & update password hash |

## 3. User Management (`/users`)
| Method | Endpoint | Roles | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/users` | `Admin`, `Sales Manager` | Paginated user list (`Sales Manager` scoped to `Sales Representative`) |
| `POST` | `/users` | `Admin` | Create user with assigned role |
| `GET` | `/users/:id` | `Admin` | Get user details |
| `PUT` | `/users/:id` | `Admin` | Update user profile, role, or active status |
| `DELETE` | `/users/:id` | `Admin` | Delete user (self-delete prevented) |

## 4. Companies & Accounts (`/companies`)
| Method | Endpoint | Roles | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/companies` | All authenticated | Search, multi-filter (`industry`, `location`, `companySize`, `status`, `intentTier`), sort, paginate |
| `POST` | `/companies` | `Admin`, `Sales Manager`, `Sales Representative` | Create company |
| `GET` | `/companies/:id` | All authenticated (Rep scoped) | Get company details, signal breakdown, and entity counts |
| `PUT` | `/companies/:id` | `Admin`, `Sales Manager`, `Sales Representative` | Update company fields |
| `PATCH` | `/companies/:id/archive` | `Admin`, `Sales Manager` | Soft-archive company |
| `PATCH` | `/companies/:id/restore` | `Admin`, `Sales Manager` | Restore archived company |
| `POST` | `/companies/:id/recalculate-intent` | `Admin`, `Sales Manager` | Recompute normalized `0–100` intent score from `Activity` records |
| `DELETE` | `/companies/:id` | `Admin`, `Sales Manager` | Permanently delete company |

## 5. Contacts & Leads (`/contacts`, `/leads`)
| Method | Endpoint | Roles | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/contacts` | All authenticated (Rep scoped) | Search & filter contacts by `companyId` |
| `POST` | `/contacts` | `Admin`, `Sales Manager`, `Sales Representative` | Create company stakeholder contact |
| `PUT` | `/contacts/:id` | `Admin`, `Sales Manager`, `Sales Representative` | Update contact |
| `DELETE` | `/contacts/:id` | `Admin`, `Sales Manager`, `Sales Representative` | Delete contact |
| `GET` | `/leads` | `Admin`, `Sales Manager`, `Sales Representative` | List leads + 7-stage counts |
| `POST` | `/leads` | `Admin`, `Sales Manager`, `Sales Representative` | Create lead (emits `LEAD_ASSIGNED`) |
| `PUT` | `/leads/:id` | `Admin`, `Sales Manager`, `Sales Representative` | Update stage/assignee/follow-up (auto-upgrades company to `Customer` on `Converted`) |
| `POST` | `/leads/:id/notes` | `Admin`, `Sales Manager`, `Sales Representative` | Append interaction note |
| `DELETE` | `/leads/:id` | `Admin`, `Sales Manager` | Delete lead |

## 6. Activity Tracking & Intent Scoring (`/activities`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/activities/demo-companies` | Public | Minimal company list for AureliaERP visitor simulator |
| `GET` | `/activities/brochure` | Public | Download `AureliaERP-Jewellery-Suite-Brochure.txt` |
| `POST` | `/activities` | Public | Record visitor event (`HOMEPAGE_VISIT +5`, `PRODUCT_VISIT +10`, `PRICING_VISIT +20`, `BROCHURE_DOWNLOAD +15`, `CONTACT_FORM +30`, `REPEATED_VISIT +10`), deduplicate, recalculate intent (`0–100`), optionally create Lead |
| `GET` | `/activities` | Protected | List tracked company activities |

## 7. Campaigns (`/campaigns`)
| Method | Endpoint | Roles | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/campaigns/preview-audience` | `Admin`, `Marketing Manager` | Preview companies matching industry/location/size/intent rules |
| `GET` | `/campaigns` | `Admin`, `Marketing Manager`, `Sales Manager` | List campaigns with live analytics |
| `POST` | `/campaigns` | `Admin`, `Marketing Manager` | Create campaign & associate `CampaignAccounts` |
| `GET` | `/campaigns/:id` | `Admin`, `Marketing Manager`, `Sales Manager` | Campaign details, conversion rate & targeted accounts |
| `PUT` | `/campaigns/:id` | `Admin`, `Marketing Manager` | Update campaign or sync audience |
| `POST` | `/campaigns/:id/accounts` | `Admin`, `Marketing Manager` | Add companies to campaign |
| `DELETE` | `/campaigns/:id/accounts/:companyId` | `Admin`, `Marketing Manager` | Remove company from campaign |
| `DELETE` | `/campaigns/:id` | `Admin`, `Marketing Manager` | Delete campaign |

## 8. Analytics, Tasks, Notifications & AI
| Method | Endpoint | Roles | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/analytics/dashboard` | All authenticated | Role-scoped 8 KPIs & 6 MongoDB aggregation charts |
| `GET` | `/tasks` | `Admin`, `Sales Manager`, `Sales Representative` | List tasks (auto-syncs `Overdue` & emits `TASK_DUE` within 24h) |
| `POST` / `PUT` / `DELETE` | `/tasks`, `/tasks/:id` | `Admin`, `Sales Manager`, `Sales Representative` | Create, update/complete, delete task |
| `GET` | `/notifications` | Protected | List user notifications & `unreadCount` |
| `PATCH` | `/notifications/:id/read`, `/notifications/read-all` | Protected | Mark single or all notifications read |
| `DELETE` | `/notifications/:id` | Protected | Delete notification |
| `POST` | `/ai/account-summary/:companyId` | Protected | Generate AI buying-intent summary |
| `POST` | `/ai/sales-assistant` | Protected | Natural-language sales prioritization assistant |
| `POST` | `/ai/natural-search` | Protected | Parse natural-language company search into MongoDB filters |
| `POST` | `/ai/campaign-generator` | `Admin`, `Marketing Manager` | Generate campaign objective copy |

### Real-Time Socket.IO Events
- Connect to `http://localhost:5000` with `auth: { token }`.
- Server joins user to `user:<userId>` and emits `notification:new` for `HIGH_INTENT`, `LEAD_ASSIGNED`, `LEAD_STATUS_CHANGED`, `TASK_DUE`, and `CAMPAIGN_TARGET`.
