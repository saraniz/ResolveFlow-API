# ResolveFlow – Project Documentation

**Project:** ResolveFlow  
**Project Type:** AI-Assisted Issue Management Platform  
**Target Audience:** Small and Medium-Sized Businesses (SMBs)  
**Architecture:** Modular Monolith  
**Backend:** NestJS  
**Frontend:** Next.js  
**Database:** PostgreSQL + pgvector  
**Status:** MVP Planning and Development

---

## 1. Project Overview

ResolveFlow is an AI-assisted issue management platform designed to help small and medium-sized businesses manage, organize, investigate and resolve customer-reported issues.

The platform provides a centralized issue management environment where organizations can receive issues through a customer-facing portal or integrate existing applications through REST APIs.

AI capabilities assist with issue classification, duplicate detection, semantic search and resolution suggestions.

The primary objective is to reduce manual issue-handling effort while improving the efficiency and consistency of issue resolution.

## 2. Problem Statement

Small and medium-sized businesses often manage customer issues using disconnected tools, spreadsheets, emails and manually maintained support systems.

This creates several problems:

- Issues are scattered across different communication channels.
- Similar issues are repeatedly investigated.
- Support teams spend time manually categorizing incoming issues.
- Previous solutions are difficult to retrieve.
- Organizations lack a centralized knowledge base.
- Issue resolution depends heavily on individual employees' experience.

ResolveFlow aims to address these challenges through centralized issue management and AI-assisted workflows.

## 3. Proposed Solution

ResolveFlow provides a centralized platform with the following capabilities:

1. Organization-based issue management.
2. Customer issue submission through a portal.
3. REST API integration with existing applications.
4. AI-assisted issue classification and analysis.
5. Duplicate issue detection.
6. Semantic knowledge retrieval using vector embeddings.
7. AI-generated resolution suggestions.
8. Human review and approval of suggested resolutions.

AI-generated results are recommendations. Human users remain responsible for approving and applying resolutions.

## 4. Business Objectives

- Reduce the time required to investigate reported issues.
- Improve issue categorization and organization.
- Reduce repeated investigation of duplicate issues.
- Make previously documented solutions easier to retrieve.
- Help SMBs establish a reusable organizational knowledge base.
- Provide an affordable and manageable issue management solution.

## 5. Target Users

### Organization Administrator

Responsible for managing the organization, members, permissions and organizational settings.

### Support Agent

Responsible for reviewing, assigning, investigating and resolving issues.

### Customer / Reporter

Submits issues and tracks their progress through the customer-facing interface.

### Platform Administrator

Responsible for platform-level administration and operational management.

## 6. MVP Scope

The initial release focuses on a manageable set of core capabilities.

### Included

- User authentication.
- Organization creation and membership.
- Role-based access control.
- Issue submission and management.
- Issue status management.
- Customer-facing issue portal.
- REST API integration.
- AI-assisted issue classification.
- Duplicate issue detection.
- Knowledge document management.
- Semantic knowledge retrieval.
- AI-generated resolution suggestions.
- Human review of AI recommendations.

### Excluded from the Initial MVP

- Microservices architecture.
- Advanced billing and subscription management.
- Complex workflow automation.
- Fully autonomous issue resolution.
- Large-scale enterprise integrations.
- Advanced analytics and reporting.
- Native mobile applications.

These features may be considered in future releases.

## 7. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js |
| Backend | NestJS |
| Database | PostgreSQL |
| Vector Search | pgvector |
| AI Integration | External AI service |
| API Style | REST |
| Architecture | Modular Monolith |
| Version Control | Git and GitHub |

Technology choices may evolve during implementation.

## 8. Architectural Overview

ResolveFlow follows a modular monolithic architecture.

The backend is maintained as one deployable application, but its responsibilities are separated into independent modules.

Proposed backend modules:

- Authentication Module
- Users Module
- Organizations Module
- Memberships Module
- Issues Module
- AI Analysis Module
- Knowledge Base Module
- Notifications Module

The frontend communicates with the backend through REST APIs.

The backend communicates with PostgreSQL for persistent storage and pgvector for semantic similarity searches.

External AI services are accessed through a dedicated AI integration layer.

## 9. Multi-Tenancy Strategy

ResolveFlow uses a shared database and shared schema approach.

Multiple organizations use the same database infrastructure, while their records remain logically isolated.

Tenant-owned records contain an organization identifier.

The backend must enforce organization-level access restrictions for every tenant-specific operation.

Application-level authorization and database constraints should support this isolation.

## 10. AI and RAG Overview

ResolveFlow uses AI to assist with issue investigation and resolution.

The proposed AI workflow includes:

1. Receive a newly submitted issue.
2. Extract and analyze the issue description.
3. Identify relevant issue categories.
4. Search for potentially duplicate issues.
5. Generate an embedding for semantic retrieval.
6. Retrieve relevant knowledge documents and previous solutions.
7. Provide relevant context to the AI model.
8. Generate a suggested resolution.
9. Present the recommendation for human review.

The RAG workflow combines retrieved organizational knowledge with the submitted issue before generating a response.

AI output must not be treated as a verified solution without human review.

## 11. Database Overview

The initial data model is expected to include:

- Users
- Organizations
- Organization Memberships
- Issues
- AI Analyses
- Knowledge Documents
- Knowledge Chunks
- Embeddings

The detailed database design should define:

- Primary keys
- Foreign keys
- Entity relationships
- Unique constraints
- Indexes
- Tenant ownership
- Data retention requirements

Refer to `05-database-design.md` for the detailed schema.

## 12. API Overview

The backend exposes REST endpoints for:

- Authentication
- User management
- Organization management
- Membership management
- Issue management
- AI analysis
- Knowledge document management

All tenant-specific endpoints must verify the authenticated user's organization membership and permissions.

Refer to `06-api-documentation.md` for endpoint specifications.

## 13. Security Considerations

Security is a core requirement because multiple organizations share the same database.

Important considerations:

- Secure password hashing.
- Authentication and authorization.
- Role-based access control.
- Organization-level data isolation.
- Request validation.
- Secure API configuration.
- Environment variable management.
- Protection against unauthorized access to AI and knowledge resources.

## 14. Testing Strategy

The project should include:

- Unit testing for business logic.
- Integration testing for database operations.
- API testing for REST endpoints.
- Authorization testing.
- Multi-tenant isolation testing.
- AI output evaluation.
- RAG retrieval quality evaluation.
- End-to-end testing for major user workflows.

## 15. Success Criteria

The MVP should demonstrate that:

1. An organization can register and manage its members.
2. Authorized users can submit and manage issues.
3. Organization data remains isolated.
4. AI can analyze submitted issues.
5. Similar issues can be identified.
6. Relevant knowledge can be retrieved.
7. AI can generate resolution suggestions using retrieved context.
8. Users can review AI suggestions before accepting them.

## 16. Future Improvements

Potential future enhancements include:

- Advanced analytics dashboards.
- Workflow automation.
- More external integrations.
- Improved AI evaluation and feedback loops.
- Organization-specific AI configurations.
- Advanced reporting.
- Subscription and billing functionality.
- Distributed processing for larger workloads.

---

## Documentation Index

| File | Purpose |
|---|---|
| `01-business-case.md` | Business justification |
| `02-project-scope.md` | Project boundaries |
| `03-requirements.md` | Functional and non-functional requirements |
| `04-system-architecture.md` | System architecture |
| `05-database-design.md` | Database schema |
| `06-api-documentation.md` | API specifications |
| `07-ai-rag-design.md` | AI and RAG design |
| `08-multi-tenancy.md` | Tenant isolation |
| `09-security-design.md` | Security requirements |
| `10-testing-strategy.md` | Testing approach |
| `11-deployment-guide.md` | Deployment instructions |
| `12-development-roadmap.md` | Development plan |

## Architecture Decision Records

- `ADR-001`: Modular Monolith Architecture
- `ADR-002`: Shared Database and Shared Schema Multi-Tenancy

**Documentation Status:** Initial documentation baseline. Update these documents whenever implementation decisions or requirements change.