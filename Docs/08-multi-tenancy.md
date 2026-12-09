# Multi-Tenancy Design

## 1. Document Overview

| Item | Description |
|---|---|
| Project | ResolveFlow |
| Document | Multi-Tenancy Design |
| Version | 1.0 |
| Status | Proposed Design |
| Related Documents | System Architecture, Database Design, Security Design |

## 2. Introduction

ResolveFlow is designed as a multi-tenant issue management platform.

A tenant represents an organization that uses ResolveFlow to manage its customer issues, support agents, and knowledge base.

For example, two different companies can use the same ResolveFlow application:

- Organization A manages its software support requests.
- Organization B manages its customer service requests.

Although both organizations use the same application infrastructure, their data must remain logically isolated.

Organization A must never access Organization B's issues, members, comments, documents, or AI-generated information.

## 3. Multi-Tenancy Architecture Decision

ResolveFlow will use the following proposed approach:

**Shared database + shared schema.**

This means:

- All organizations use the same PostgreSQL database.
- All organizations use the same database tables.
- Tenant-owned records contain an `organization_id`.
- Backend queries enforce organization-level access.
- Data isolation is implemented at the application and database access layers.

### 3.1 Architecture Diagram

```mermaid
flowchart TD
    A["ResolveFlow Application"] --> B["NestJS Backend"]
    B --> C["Authentication and Tenant Context"]
    C --> D["Organization A Request"]
    C --> E["Organization B Request"]
    D --> F["Tenant-Aware Services"]
    E --> F
    F --> G["Shared PostgreSQL Database"]
    G --> H["Organization A Records"]
    G --> I["Organization B Records"]
```

Both organizations use the same application and database infrastructure, but their data access is restricted by tenant ownership.

## 4. Tenant Data Model

The `organizations` table represents tenants.

Example:

| id | name |
|---|---|
| org-001 | Alpha Solutions |
| org-002 | Beta Technologies |

The `memberships` table connects users to organizations.

A user may belong to one or more organizations, depending on the product's membership rules.

Example:

| user_id | organization_id | role |
|---|---|---|
| user-001 | org-001 | ORG_ADMIN |
| user-002 | org-001 | SUPPORT_AGENT |
| user-003 | org-002 | ORG_ADMIN |

### 4.1 Organization-Owned Records

Tenant-owned tables should include an `organization_id` where appropriate.

Examples:

- Issues.
- Issue comments.
- AI analyses.
- Resolution suggestions.
- Knowledge documents.
- Knowledge chunks.

Illustrative issue records:

| id | organization_id | title |
|---|---|---|
| issue-001 | org-001 | Login failure |
| issue-002 | org-001 | Payment error |
| issue-003 | org-002 | Email notification issue |

The organization identifier establishes which tenant owns each issue.

The exact database relationships and constraints should be defined in the database design and implementation.

## 5. Tenant Identification and Request Flow

The backend must identify the organization associated with each request before accessing tenant-owned data.

### 5.1 Proposed Request Flow

```mermaid
flowchart TD
    A["Client sends request"] --> B["Validate access token"]
    B --> C["Identify authenticated user"]
    C --> D["Identify requested organization"]
    D --> E["Verify organization membership"]
    E --> F{"Authorized member?"}
    F -->|No| G["Reject request"]
    F -->|Yes| H["Establish tenant context"]
    H --> I["Execute tenant-scoped operation"]
    I --> J["Return response"]
```

### 5.2 Tenant Identification Options

The organization context may be supplied through:

- A route parameter, such as `/organizations/:organizationId/issues`.
- A selected organization stored in the authenticated application context.
- Another explicitly defined tenant-selection mechanism.

For the proposed REST API, organization-specific routes provide a clear way to identify the requested tenant.

However, a route parameter is not proof of access.

The backend must verify that the authenticated user is a member of the requested organization and has the required permissions.

## 6. Tenant Isolation Rules

The following rules apply to tenant-owned data.

### Rule 1: Validate Organization Membership

Every organization-specific operation must verify that the authenticated user belongs to the requested organization.

### Rule 2: Scope Database Queries

Every tenant-owned database query must include the appropriate organization filter.

Example:

```typescript
const issues = await this.issueRepository.find({
  where: {
    organizationId: currentOrganizationId,
  },
});
```

This is an illustrative example. The final query syntax depends on the ORM selected for the project.

### Rule 3: Validate Resource Ownership

When retrieving an issue by its ID, the backend must verify that it belongs to the active organization.

Illustrative query:

```sql
SELECT *
FROM issues
WHERE id = :issueId
AND organization_id = :organizationId;
```

The backend must not retrieve an issue using only its ID and assume that the authenticated user can access it.

### Rule 4: Protect Related Records

The same isolation requirements apply to related resources.

For example:

- Issue comments must belong to an accessible issue.
- AI analyses must belong to an accessible issue and organization.
- Resolution suggestions must belong to an accessible issue.
- Knowledge chunks must belong to the appropriate organization.
- Documents must be accessed only by authorized organization members.

### Rule 5: Validate Writes

When creating a tenant-owned record, the backend must assign the organization identifier from the validated tenant context.

It must not blindly trust an `organizationId` supplied in the request body.

## 7. Multi-Tenant AI and Vector Search

Tenant isolation is especially important in ResolveFlow's AI subsystem.

Knowledge from one organization must never be used to generate suggestions for another organization.

### 7.1 Example

Organization A uploads:

```text
Internal Password Recovery Procedure
```

Organization B uploads:

```text
Customer Account Recovery Guide
```

When an agent from Organization A requests a resolution suggestion, the retrieval system must search only Organization A's knowledge chunks.

### 7.2 Tenant-Filtered Vector Search

Illustrative SQL:

```sql
SELECT
    id,
    content,
    embedding <=> :queryEmbedding AS distance
FROM knowledge_chunks
WHERE organization_id = :organizationId
ORDER BY embedding <=> :queryEmbedding
LIMIT 5;
```

The organization filter is part of the retrieval query.

Filtering results only after retrieving data from all organizations is not an acceptable isolation strategy.

### 7.3 AI Isolation Requirements

- Generate embeddings using the correct organization's data.
- Include tenant filters in vector searches.
- Verify document ownership before processing.
- Store AI analyses with the correct organization association.
- Prevent cross-tenant retrieval through caching.
- Do not expose another organization's documents through AI responses.
- Ensure background jobs retain the correct organization context.

## 8. Background Job Tenant Context

If ResolveFlow introduces background jobs for document processing or AI analysis, the tenant context must travel with each job.

Example job payload:

```json
{
  "organizationId": "org-001",
  "documentId": "document-001",
  "operation": "PROCESS_KNOWLEDGE_DOCUMENT"
}
```

When a worker receives the job, it must validate that the document belongs to the specified organization.

The worker must not rely solely on a tenant identifier included in an untrusted external request.

## 9. Tenant-Aware Module Design

Each module that works with tenant-owned data should follow a consistent access pattern.

| Module | Tenant responsibility |
|---|---|
| Organizations | Manage organization information |
| Memberships | Verify user membership and roles |
| Issues | Restrict issue access to the owning organization |
| Comments | Restrict comments through their associated issue |
| AI Analysis | Associate analysis with the correct tenant and issue |
| Knowledge Base | Restrict documents and chunks by organization |
| Resolution Suggestions | Restrict suggestions through their associated issue |

A reusable tenant-context mechanism can help avoid repeating organization identification logic across modules.

However, tenant validation must remain explicit and testable.

## 10. Database-Level Isolation

Application-level filtering is required.

PostgreSQL Row-Level Security (RLS) may provide an additional database-level protection layer.

RLS policies can restrict which rows a database role can access based on a tenant context.

**Proposed future enhancement:**

- Define tenant-aware RLS policies.
- Set tenant context safely within each database transaction.
- Ensure pooled database connections cannot leak tenant context between requests.
- Test access through both the application and direct database queries.

RLS is not assumed to be implemented in the initial MVP. It requires a deliberate design that matches the selected database access and connection-pooling strategy.

## 11. Tenant Isolation Testing

Tenant isolation must be treated as a critical security requirement.

| Test | Expected result |
|---|---|
| Organization A requests its own issue | Access permitted if authorized |
| Organization A requests Organization B's issue | Access denied |
| Organization A lists issues | Only Organization A's issues returned |
| Organization A searches knowledge | Only Organization A's knowledge returned |
| Organization A requests another tenant's document | Access denied |
| Organization A submits another tenant's organization ID in a request body | Backend ignores or rejects the unauthorized tenant assignment |
| Background job uses mismatched tenant and document IDs | Processing rejected |
| AI retrieval searches for similar knowledge | Results restricted to the current tenant |

## 12. Common Risks and Prevention

| Risk | Prevention |
|---|---|
| Missing organization filter | Centralize tenant-aware repository/service patterns and test them |
| Guessable resource IDs | Always validate resource ownership and authorization |
| Incorrect organization context | Validate membership on each organization-specific request |
| Cross-tenant AI retrieval | Include tenant filters in vector queries |
| Cache leakage | Include organization identity in cache keys and access checks |
| Background job leakage | Carry and validate tenant context in jobs |
| Unauthorized tenant assignment | Derive organization ownership from validated server-side context |

## 13. Open Technical Decisions

The following details remain to be finalized:

1. Whether a user can belong to multiple organizations.
2. How users switch between organizations.
3. Whether PostgreSQL RLS will be implemented in the MVP.
4. How tenant context will be propagated through the NestJS application.
5. How background jobs will establish tenant context.
6. Whether organization-level storage quotas are required.
7. Whether organization-level AI usage limits are required.
8. How organization deletion and data retention will work.

## 14. Conclusion

The shared database and shared schema approach provides a practical starting point for ResolveFlow.

It reduces infrastructure complexity while allowing multiple organizations to use the same application.

However, the success of this architecture depends on consistent tenant validation, tenant-scoped database queries, and isolation across all application modules, including AI and background processing.