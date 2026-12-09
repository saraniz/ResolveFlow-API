# ResolveFlow – Project Scope Document

**Document ID:** RF-SC-001  
**Version:** 1.0  
**Status:** Draft  
**Project:** ResolveFlow  
**Document Type:** Project Scope

---

## 1. Purpose

This document defines the scope and boundaries of the ResolveFlow project.

It identifies the functionalities included in the initial Minimum Viable Product (MVP), the features excluded from the release, expected deliverables, constraints and assumptions.

The purpose is to prevent unnecessary feature expansion and maintain a clear development direction.

## 2. Project Overview

ResolveFlow is an AI-assisted, multi-tenant issue management platform for Small and Medium-Sized Businesses.

Organizations can submit and manage issues through a customer-facing portal or integrate existing applications through REST APIs.

The platform uses AI to assist with issue classification, duplicate detection, knowledge retrieval and resolution suggestions.

## 3. Project Goals

The MVP aims to:

1. Provide centralized issue management.
2. Support multiple organizations.
3. Implement organization-based user permissions.
4. Allow customers to submit issues.
5. Provide REST API integration.
6. Introduce AI-assisted issue analysis.
7. Identify potentially duplicate issues.
8. Retrieve relevant knowledge using semantic search.
9. Generate contextual resolution suggestions.
10. Require human approval before accepting AI-generated recommendations.

## 4. Scope of the MVP

### 4.1 User Authentication and Authorization

Included functionalities:

- User registration.
- User login and logout.
- Secure password storage.
- Authentication using access tokens.
- Role-based authorization.
- Organization membership validation.

### 4.2 Organization Management

Included functionalities:

- Create an organization.
- View organization details.
- Update organization information.
- Invite or add members.
- Assign organization-level roles.
- Manage organization membership.

### 4.3 Issue Management

Included functionalities:

- Submit a new issue.
- View organization issues.
- View individual issue details.
- Update issue information.
- Assign issues to support agents.
- Change issue status.
- Add investigation notes.
- Record resolution information.

### 4.4 Customer-Facing Issue Portal

Included functionalities:

- Submit issues through a portal.
- Provide issue title and description.
- Include relevant issue details.
- Track submitted issue status.
- View permitted issue information.

### 4.5 REST API Integration

Included functionalities:

- Expose REST endpoints for issue creation.
- Allow existing applications to submit issues.
- Validate incoming requests.
- Authenticate API requests.
- Associate submitted issues with the correct organization.

The MVP will provide the API foundation for integrations rather than implementing numerous third-party integrations.

### 4.6 AI-Assisted Issue Classification

Included functionalities:

- Analyze issue descriptions.
- Suggest an issue category.
- Identify relevant keywords.
- Generate a structured issue analysis.
- Store AI analysis results.

AI-generated classifications should remain editable by authorized users.

### 4.7 Duplicate Issue Detection

Included functionalities:

- Compare incoming issues against existing issues.
- Use semantic similarity to identify potentially related issues.
- Return relevant existing issue references.
- Allow support agents to review potential duplicates.

Duplicate detection should provide suggestions rather than automatically merging issues.

### 4.8 Knowledge Base Management

Included functionalities:

- Upload knowledge documents.
- Store document metadata.
- Extract document content.
- Divide content into smaller chunks.
- Generate embeddings.
- Store embeddings for semantic retrieval.
- Associate knowledge resources with the appropriate organization.

Supported file formats will be finalized during implementation.

### 4.9 AI-Assisted Resolution Suggestions

Included functionalities:

- Retrieve relevant knowledge chunks.
- Retrieve relevant previous issues where appropriate.
- Construct contextual prompts.
- Generate suggested resolutions.
- Display retrieved context or references where available.
- Allow human users to review suggestions.
- Accept or reject suggested resolutions.

AI-generated content must not automatically resolve issues.

## 5. Out of Scope

The following functionalities are excluded from the initial MVP.

| ID | Feature | Reason |
|---|---|---|
| OS-01 | Microservices architecture | Unnecessary complexity for MVP |
| OS-02 | Fully autonomous issue resolution | Human review is required |
| OS-03 | Advanced billing and subscriptions | Not essential to core workflow |
| OS-04 | Native mobile applications | Web application is sufficient initially |
| OS-05 | Complex workflow automation | Future enhancement |
| OS-06 | Advanced analytics dashboards | Outside initial core scope |
| OS-07 | Multiple enterprise integrations | Focus on REST API foundation |
| OS-08 | Advanced SLA management | Future enhancement |
| OS-09 | Enterprise SSO | Not required for MVP |
| OS-10 | Complex organization hierarchies | Initial organization model is sufficient |

## 6. User Roles

The initial system will support the following roles.

| Role | Main Responsibilities |
|---|---|
| Platform Admin | Platform-level administration |
| Organization Admin | Manage organization and members |
| Support Agent | Investigate and resolve issues |
| Customer / Reporter | Submit issues and view permitted status |

Exact permission boundaries will be defined in the authorization design.

## 7. System Boundaries

### Inside the System

- Authentication and authorization.
- Organization management.
- Issue management.
- Customer issue portal.
- REST API.
- AI analysis orchestration.
- Duplicate detection.
- Knowledge document processing.
- Semantic retrieval.
- Resolution suggestion generation.
- Persistent data storage.

### Outside the System

- External AI model providers.
- External application integrations.
- Third-party hosting infrastructure.
- External identity providers, if introduced later.

ResolveFlow communicates with external AI services through a backend integration layer.

## 8. Technical Scope

| Component | Technology | Responsibility |
|---|---|---|
| Frontend | Next.js | User interface |
| Backend | NestJS | Business logic and APIs |
| Database | PostgreSQL | Persistent relational data |
| Vector Search | pgvector | Semantic similarity search |
| AI Services | External AI provider | AI-assisted processing |
| Communication | REST API | Frontend and external integrations |

### Architecture Style

The backend will use a modular monolith architecture.

Backend responsibilities will be separated into modules while remaining within a single deployable application.

### Database Strategy

The MVP will use a shared database and shared schema multi-tenancy strategy.

Organization-owned records will be associated with an organization identifier and protected through tenant-aware access control.

## 9. Key Deliverables

| ID | Deliverable | Description |
|---|---|---|
| D-01 | Frontend Application | Next.js application |
| D-02 | Backend Application | NestJS modular backend |
| D-03 | Database Schema | PostgreSQL data model |
| D-04 | Authentication | User authentication and authorization |
| D-05 | Organization Management | Organization and membership functionality |
| D-06 | Issue Management | Issue lifecycle management |
| D-07 | REST API | External issue submission endpoints |
| D-08 | AI Analysis | Issue classification and analysis |
| D-09 | Duplicate Detection | Similar issue identification |
| D-10 | Knowledge Base | Document processing and storage |
| D-11 | RAG Workflow | Context retrieval and resolution suggestions |
| D-12 | Documentation | Technical and project documentation |

## 10. MVP Acceptance Criteria

The MVP will be considered functionally complete when the following scenarios work.

### Scenario 1: Organization Creation

An authorized user can create an organization and become its administrator.

### Scenario 2: Member Management

An organization administrator can add members and assign appropriate roles.

### Scenario 3: Issue Submission

A customer can submit an issue through the portal or an authorized REST API.

### Scenario 4: Issue Management

A support agent can view, investigate, update and resolve authorized organization issues.

### Scenario 5: AI Analysis

A newly submitted issue can be analyzed and assigned suggested classification information.

### Scenario 6: Duplicate Detection

The system can identify potentially similar existing issues and present them for review.

### Scenario 7: Knowledge Retrieval

The system can retrieve relevant organizational knowledge using semantic similarity.

### Scenario 8: Resolution Suggestion

The system can generate a contextual resolution suggestion using retrieved information.

### Scenario 9: Human Approval

An authorized user can review, accept or reject an AI-generated suggestion.

### Scenario 10: Tenant Isolation

Users from one organization cannot access another organization's private issue or knowledge data without authorization.

## 11. Assumptions

- Each organization operates independently.
- Users can belong to organizations through memberships.
- Organization-specific resources are associated with an organization.
- AI capabilities depend on external AI service availability.
- The initial product is a web application.
- Human users retain control over issue resolution.
- The MVP prioritizes core functionality over enterprise-level complexity.

## 12. Constraints

- Development time and resources are limited.
- External AI services may have usage restrictions.
- The project should prioritize affordable technologies.
- The MVP should remain manageable as a modular monolith.
- Multi-tenant security must be considered from the beginning.

## 13. Future Scope

Potential future releases may include:

- Advanced analytics and reporting.
- Workflow automation.
- SLA management.
- Subscription management.
- Advanced integrations.
- Organization-specific AI configurations.
- Notification automation.
- Advanced audit logs.
- Microservices or distributed processing if justified by future scale.

---

**Document End**