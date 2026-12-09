# MarketPulse — MongoDB Database Design & ER Specification

This document defines the 9 MongoDB collections, schema validation rules, indexes, and relationships used across MarketPulse.

## Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ COMPANIES : "assignedTo / createdBy"
    USERS ||--o{ LEADS : "assignedTo / createdBy"
    USERS ||--o{ CAMPAIGNS : "createdBy"
    USERS ||--o{ TASKS : "assignedTo / createdBy"
    USERS ||--o{ NOTIFICATIONS : "recipientId"

    COMPANIES ||--o{ CONTACTS : "has"
    COMPANIES ||--o{ LEADS : "generates"
    COMPANIES ||--o{ ACTIVITIES : "performs"
    COMPANIES ||--o{ CAMPAIGN_ACCOUNTS : "targeted in"
    COMPANIES ||--o{ TASKS : "linked to"

    CONTACTS ||--o{ LEADS : "primary contact"
    LEADS ||--o{ TASKS : "follow-up for"
    CAMPAIGNS ||--o{ CAMPAIGN_ACCOUNTS : "includes"

    USERS {
        ObjectId _id PK
        string name
        string email UK
        string passwordHash
        string role "Admin | Sales Manager | Sales Representative | Marketing Manager"
        boolean isActive
        date createdAt
    }

    COMPANIES {
        ObjectId _id PK
        string name
        string website
        string industry
        string location
        number employeeCount
        number annualRevenue
        string companySize "Small | Medium | Large"
        string status "Prospect | Customer | Inactive"
        number intentScore "0-100"
        string intentTier "Low | Medium | High"
        ObjectId assignedTo FK
        boolean isArchived
        date createdAt
    }

    CONTACTS {
        ObjectId _id PK
        string firstName
        string lastName
        string email
        string phone
        string designation
        ObjectId companyId FK
        date createdAt
    }

    LEADS {
        ObjectId _id PK
        string title
        ObjectId companyId FK
        ObjectId contactId FK
        ObjectId assignedTo FK
        string status "New | Contacted | Qualified | Proposal | Negotiation | Converted | Lost"
        number estimatedValue
        date nextFollowUp
        date createdAt
    }

    ACTIVITIES {
        ObjectId _id PK
        ObjectId companyId FK
        string eventType
        string page
        string sessionId
        string dedupeKey
        number pointsAwarded
        date occurredAt
    }

    CAMPAIGNS {
        ObjectId _id PK
        string name
        string description
        string targetIndustry
        string targetLocation
        array targetCompanySizes
        number minIntentScore
        date startDate
        date endDate
        string status "Draft | Active | Completed"
        ObjectId createdBy FK
    }

    CAMPAIGN_ACCOUNTS {
        ObjectId _id PK
        ObjectId campaignId FK
        ObjectId companyId FK
        number enquiriesCount
        number convertedLeadsCount
        string engagementStatus
        date addedAt
    }

    TASKS {
        ObjectId _id PK
        string title
        ObjectId assignedTo FK
        ObjectId companyId FK
        ObjectId leadId FK
        date dueDate
        string priority "Low | Medium | High"
        string status "Pending | In Progress | Completed | Overdue"
    }

    NOTIFICATIONS {
        ObjectId _id PK
        ObjectId recipientId FK
        string type
        string title
        string message
        string entityType
        ObjectId entityId
        boolean isRead
        date createdAt
    }
```

## Collection Index Strategy

| Collection | Indexed Fields | Purpose |
| :--- | :--- | :--- |
| `users` | `{ email: 1 }` (unique), `{ role: 1 }` | Fast login lookup & RBAC filtering |
| `companies` | `{ name: "text", location: "text" }`, `{ industry: 1, companySize: 1, status: 1 }`, `{ intentScore: -1 }`, `{ annualRevenue: -1 }` | Server-side search, multi-facet filtering & intent sorting |
| `contacts` | `{ companyId: 1 }`, `{ email: 1 }` | Company contact lookup & duplicate checks |
| `leads` | `{ status: 1, assignedTo: 1 }`, `{ companyId: 1 }`, `{ createdAt: -1 }` | Pipeline Kanban queries & monthly lead aggregations |
| `activities` | `{ companyId: 1, occurredAt: -1 }`, `{ dedupeKey: 1 }` | Activity timeline & duplicate-event prevention |
| `campaigns` | `{ status: 1, createdBy: 1 }`, `{ targetIndustry: 1 }` | Campaign listing & marketing manager filtering |
| `campaignaccounts` | `{ campaignId: 1, companyId: 1 }` (unique) | Prevents associating the same company twice in one campaign |
| `tasks` | `{ assignedTo: 1, status: 1, dueDate: 1 }` | Due/overdue follow-up queries |
| `notifications` | `{ recipientId: 1, isRead: 1, createdAt: -1 }` | Real-time unread feed & notification history |
