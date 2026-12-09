# ResolveFlow – Database Design Document

**Document ID:** RF-DB-001  
**Version:** 1.0  
**Status:** Draft  
**Project:** ResolveFlow  
**Database:** PostgreSQL + pgvector

---

## 1. Introduction

### 1.1 Purpose

This document describes the proposed database structure for ResolveFlow.

It identifies the main entities, their attributes, relationships, constraints and indexing requirements.

### 1.2 Database Objectives

The database design aims to:

- Store application data reliably.
- Support multiple organizations.
- Maintain organization-level data isolation.
- Represent issue management workflows.
- Store AI analysis results.
- Support knowledge document processing.
- Enable semantic similarity search.
- Maintain relationships between issues and generated suggestions.

## 2. Database Technology

| Technology | Purpose |
|---|---|
| PostgreSQL | Relational database |
| pgvector | Vector storage and similarity search |
| UUID | Primary identifier strategy |
| SQL | Data querying and manipulation |

The final ORM and migration strategy will be documented when selected.

## 3. Database Design Approach

### 3.1 Multi-Tenant Strategy

ResolveFlow uses a shared database and shared schema approach.

Multiple organizations share the same database tables.

Each organization-owned record is associated with an `organization_id`.

For example:

```text
Organization A
    |
    ├── Issues
    ├── Members
    └── Knowledge Documents

Organization B
    |
    ├── Issues
    ├── Members
    └── Knowledge Documents
```

Records are logically separated using organization ownership and backend authorization.

### 3.2 Primary Keys

UUIDs will be used as primary identifiers for major entities.

Benefits include:

- Globally unique identifiers.
- Reduced dependence on sequential identifiers.
- Easier integration with external systems.
- Consistent identifier strategy across modules.

### 3.3 Timestamp Fields

Important entities should maintain:

- `created_at`
- `updated_at`

These fields support auditing and record lifecycle management.

## 4. Entity Overview

The initial database will contain the following entities:

| Entity | Purpose |
|---|---|
| users | Stores user account information |
| organizations | Stores organization information |
| memberships | Connects users with organizations |
| issues | Stores reported issues |
| issue_comments | Stores issue investigation comments |
| ai_analyses | Stores AI analysis results |
| resolution_suggestions | Stores generated resolution recommendations |
| knowledge_documents | Stores uploaded document metadata |
| knowledge_chunks | Stores extracted document content and embeddings |

The list is a proposed MVP data model and may be refined during implementation.

## 5. Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ MEMBERSHIPS : has
    ORGANIZATIONS ||--o{ MEMBERSHIPS : contains

    ORGANIZATIONS ||--o{ ISSUES : owns
    USERS ||--o{ ISSUES : reports
    USERS ||--o{ ISSUES : assigned_to

    ISSUES ||--o{ ISSUE_COMMENTS : contains
    USERS ||--o{ ISSUE_COMMENTS : writes

    ISSUES ||--o{ AI_ANALYSES : analyzed_by
    AI_ANALYSES ||--o{ RESOLUTION_SUGGESTIONS : generates

    ORGANIZATIONS ||--o{ KNOWLEDGE_DOCUMENTS : owns
    USERS ||--o{ KNOWLEDGE_DOCUMENTS : uploads

    KNOWLEDGE_DOCUMENTS ||--o{ KNOWLEDGE_CHUNKS : contains

    USERS {
        uuid id PK
        varchar email UK
        varchar password_hash
        varchar display_name
        timestamp created_at
        timestamp updated_at
    }

    ORGANIZATIONS {
        uuid id PK
        varchar name
        varchar slug UK
        timestamp created_at
        timestamp updated_at
    }

    MEMBERSHIPS {
        uuid id PK
        uuid user_id FK
        uuid organization_id FK
        varchar role
        timestamp created_at
    }

    ISSUES {
        uuid id PK
        uuid organization_id FK
        uuid reporter_id FK
        uuid assignee_id FK
        varchar title
        text description
        varchar category
        varchar priority
        varchar status
        text resolution
        timestamp created_at
        timestamp updated_at
    }

    ISSUE_COMMENTS {
        uuid id PK
        uuid issue_id FK
        uuid author_id FK
        text content
        timestamp created_at
    }

    AI_ANALYSES {
        uuid id PK
        uuid issue_id FK
        uuid organization_id FK
        varchar suggested_category
        text summary
        jsonb analysis_data
        varchar status
        timestamp created_at
    }

    RESOLUTION_SUGGESTIONS {
        uuid id PK
        uuid ai_analysis_id FK
        text suggestion
        varchar review_status
        uuid reviewed_by FK
        timestamp created_at
        timestamp reviewed_at
    }

    KNOWLEDGE_DOCUMENTS {
        uuid id PK
        uuid organization_id FK
        uuid uploaded_by FK
        varchar title
        varchar file_name
        varchar storage_key
        varchar processing_status
        timestamp created_at
    }

    KNOWLEDGE_CHUNKS {
        uuid id PK
        uuid document_id FK
        uuid organization_id FK
        integer chunk_index
        text content
        vector embedding
        timestamp created_at
    }
```

## 6. Table Specifications

### 6.1 Users

**Purpose:** Stores user account information.

| Column | Data Type | Constraints |
|---|---|---|
| id | UUID | Primary Key |
| email | VARCHAR(255) | Unique, Not Null |
| password_hash | VARCHAR(255) | Not Null |
| display_name | VARCHAR(150) | Not Null |
| created_at | TIMESTAMPTZ | Not Null |
| updated_at | TIMESTAMPTZ | Not Null |

Notes:

- Passwords must be stored as secure hashes.
- Email addresses must be unique.
- A user may belong to multiple organizations through memberships.

### 6.2 Organizations

**Purpose:** Stores tenant organization information.

| Column | Data Type | Constraints |
|---|---|---|
| id | UUID | Primary Key |
| name | VARCHAR(200) | Not Null |
| slug | VARCHAR(150) | Unique, Not Null |
| created_at | TIMESTAMPTZ | Not Null |
| updated_at | TIMESTAMPTZ | Not Null |

Notes:

- Each organization represents a tenant.
- Organization-owned resources must reference the organization.

### 6.3 Memberships

**Purpose:** Represents the relationship between users and organizations.

| Column | Data Type | Constraints |
|---|---|---|
| id | UUID | Primary Key |
| user_id | UUID | FK → users.id |
| organization_id | UUID | FK → organizations.id |
| role | VARCHAR(30) | Not Null |
| created_at | TIMESTAMPTZ | Not Null |

Suggested roles:

- `ORG_ADMIN`
- `SUPPORT_AGENT`
- `CUSTOMER`

Constraints:

- A user should have only one membership per organization.
- Add a unique constraint on `(user_id, organization_id)`.

### 6.4 Issues

**Purpose:** Stores reported issues.

| Column | Data Type | Constraints |
|---|---|---|
| id | UUID | Primary Key |
| organization_id | UUID | FK → organizations.id |
| reporter_id | UUID | FK → users.id |
| assignee_id | UUID | FK → users.id, Nullable |
| title | VARCHAR(255) | Not Null |
| description | TEXT | Not Null |
| category | VARCHAR(100) | Nullable |
| priority | VARCHAR(30) | Not Null |
| status | VARCHAR(30) | Not Null |
| resolution | TEXT | Nullable |
| created_at | TIMESTAMPTZ | Not Null |
| updated_at | TIMESTAMPTZ | Not Null |

Suggested statuses:

- `OPEN`
- `IN_PROGRESS`
- `RESOLVED`
- `CLOSED`

Suggested priorities:

- `LOW`
- `MEDIUM`
- `HIGH`
- `CRITICAL`

Business rules:

- Every issue must belong to an organization.
- The reporter must be authorized to submit issues for that organization.
- An assigned user must have appropriate membership and permissions.
- Status transitions must be validated by the backend.

### 6.5 Issue Comments

**Purpose:** Stores investigation comments and discussion.

| Column | Data Type | Constraints |
|---|---|---|
| id | UUID | Primary Key |
| issue_id | UUID | FK → issues.id |
| author_id | UUID | FK → users.id |
| content | TEXT | Not Null |
| created_at | TIMESTAMPTZ | Not Null |

Comments must only be visible to users authorized to access the associated issue.

### 6.6 AI Analyses

**Purpose:** Stores AI-generated analysis information.

| Column | Data Type | Constraints |
|---|---|---|
| id | UUID | Primary Key |
| issue_id | UUID | FK → issues.id |
| organization_id | UUID | FK → organizations.id |
| suggested_category | VARCHAR(100) | Nullable |
| summary | TEXT | Nullable |
| analysis_data | JSONB | Nullable |
| status | VARCHAR(30) | Not Null |
| created_at | TIMESTAMPTZ | Not Null |

The `analysis_data` field may contain structured information such as:

- Identified keywords.
- Detected technical area.
- Suggested priority.
- Classification confidence, if provided by the selected model.
- Analysis metadata.

The exact JSON structure should be defined in the AI integration design.

### 6.7 Resolution Suggestions

**Purpose:** Stores AI-generated resolution recommendations and their review status.

| Column | Data Type | Constraints |
|---|---|---|
| id | UUID | Primary Key |
| ai_analysis_id | UUID | FK → ai_analyses.id |
| suggestion | TEXT | Not Null |
| review_status | VARCHAR(30) | Not Null |
| reviewed_by | UUID | FK → users.id, Nullable |
| created_at | TIMESTAMPTZ | Not Null |
| reviewed_at | TIMESTAMPTZ | Nullable |

Suggested review statuses:

- `PENDING`
- `ACCEPTED`
- `REJECTED`

Accepting a suggestion does not automatically change the issue status to resolved. That must be a separate authorized action.

### 6.8 Knowledge Documents

**Purpose:** Stores information about uploaded knowledge resources.

| Column | Data Type | Constraints |
|---|---|---|
| id | UUID | Primary Key |
| organization_id | UUID | FK → organizations.id |
| uploaded_by | UUID | FK → users.id |
| title | VARCHAR(255) | Not Null |
| file_name | VARCHAR(255) | Not Null |
| storage_key | TEXT | Not Null |
| processing_status | VARCHAR(30) | Not Null |
| created_at | TIMESTAMPTZ | Not Null |

Suggested processing statuses:

- `PENDING`
- `PROCESSING`
- `COMPLETED`
- `FAILED`

The actual file should be stored using an appropriate file storage mechanism. PostgreSQL stores its metadata and storage reference.

### 6.9 Knowledge Chunks

**Purpose:** Stores smaller text sections extracted from knowledge documents.

| Column | Data Type | Constraints |
|---|---|---|
| id | UUID | Primary Key |
| document_id | UUID | FK → knowledge_documents.id |
| organization_id | UUID | FK → organizations.id |
| chunk_index | INTEGER | Not Null |
| content | TEXT | Not Null |
| embedding | VECTOR(N) | Nullable |
| created_at | TIMESTAMPTZ | Not Null |

`N` represents the embedding dimension returned by the selected embedding model.

The actual dimension must be finalized when the embedding model is selected.

The embedding column uses the pgvector extension.

## 7. Entity Relationships

### 7.1 Users and Organizations

Users and organizations have a many-to-many relationship.

A user can belong to multiple organizations, and an organization can contain multiple users.

The `memberships` table represents this relationship.

### 7.2 Organizations and Issues

An organization can contain multiple issues.

Each issue belongs to one organization.

Relationship:

`organizations (1) → (N) issues`

### 7.3 Issues and AI Analyses

An issue can have multiple AI analysis records over time.

This supports re-analysis when issue information changes or AI processing is retried.

### 7.4 AI Analyses and Resolution Suggestions

An AI analysis may generate one or more resolution suggestions.

Each suggestion belongs to an AI analysis.

### 7.5 Knowledge Documents and Chunks

A knowledge document can contain multiple extracted text chunks.

Each chunk belongs to one document and one organization.

## 8. Indexing Strategy

The following indexes are proposed.

| Table | Index | Purpose |
|---|---|---|
| users | email | Login lookup |
| organizations | slug | Organization lookup |
| memberships | user_id, organization_id | Membership validation |
| issues | organization_id | Tenant filtering |
| issues | status | Issue filtering |
| issues | assignee_id | Assigned issue lookup |
| issues | created_at | Sorting |
| ai_analyses | issue_id | Analysis lookup |
| knowledge_documents | organization_id | Tenant filtering |
| knowledge_chunks | organization_id | Tenant filtering |
| knowledge_chunks | document_id | Chunk retrieval |

Additional composite and vector indexes should be introduced based on actual query patterns.

## 9. Data Integrity and Constraints

The database should enforce:

- Primary key constraints.
- Foreign key constraints.
- Unique email addresses.
- Unique organization slugs.
- Unique user-organization membership pairs.
- Required fields using NOT NULL constraints.
- Valid status and role values using appropriate constraints or database enums.

Where appropriate, composite foreign keys can be used to strengthen organization ownership relationships.

## 10. Tenant Isolation Considerations

Tenant isolation must be enforced at the application and data-access levels.

Important rules:

1. Every tenant-owned resource must have an organization ownership relationship.
2. Organization context must be derived from authenticated membership, not blindly trusted from a request body.
3. Every tenant-specific query must apply the correct organization restriction.
4. AI retrieval must filter knowledge by organization.
5. Duplicate detection must not expose another organization's private issues.
6. Document downloads must validate organization access.
7. Automated tests must verify cross-tenant access prevention.

PostgreSQL Row-Level Security may be considered as an additional protection layer, but it must be deliberately configured and tested if adopted.

## 11. Vector Search Design

pgvector will support semantic retrieval.

### Proposed Workflow

1. Extract text from a knowledge document.
2. Split text into chunks.
3. Send chunks to the selected embedding model.
4. Receive vector representations.
5. Store the vectors in `knowledge_chunks`.
6. Generate an embedding for an incoming issue or search query.
7. Search for similar vectors.
8. Filter results by organization.
9. Return relevant knowledge chunks.

### Important Considerations

- Query and stored embeddings must use compatible dimensions.
- The same embedding model should be used consistently for a vector space.
- Similarity thresholds must be evaluated.
- Vector indexes should be selected based on dataset size and retrieval requirements.

## 12. Migration Strategy

Database schema changes must be managed through version-controlled migrations.

Each migration should:

- Represent a controlled schema change.
- Be reviewed before deployment.
- Preserve existing data where required.
- Be reversible where practical.

## 13. Open Design Decisions

The following decisions must be finalized during implementation:

- ORM or database access technology.
- Exact embedding model and vector dimension.
- File storage provider.
- Whether database Row-Level Security will be enabled.
- Whether issue activity history requires a separate audit table.
- Whether issue attachments are required in the MVP.
- Whether external API integrations require organization-specific API keys.

---

**Document End**