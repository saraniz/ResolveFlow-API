# ResolveFlow – System Architecture Document

**Document ID:** RF-ARCH-001  
**Version:** 1.0  
**Status:** Draft  
**Project:** ResolveFlow  
**Document Type:** System Architecture

---

## 1. Introduction

### 1.1 Purpose

This document describes the high-level and detailed architecture of ResolveFlow.

It defines the major system components, their responsibilities, communication mechanisms, architectural style and technology choices.

The document provides an architectural reference for implementing the frontend, backend, database and AI integration components.

### 1.2 Architectural Goals

The architecture aims to:

- Maintain clear separation of responsibilities.
- Support multiple organizations.
- Provide secure organization-level data isolation.
- Keep the initial system simple enough for MVP development.
- Support AI integration without tightly coupling AI logic to business logic.
- Allow individual backend modules to evolve independently.
- Provide a foundation for future scalability.

## 2. Architectural Style

### 2.1 Modular Monolith

ResolveFlow will follow a Modular Monolith architecture.

The backend will be deployed as one application, but its internal responsibilities will be separated into logical modules.

Each module will own a specific business responsibility and expose functionality through well-defined interfaces.

The initial architecture will not introduce independent microservices.

### 2.2 Why Modular Monolith?

The modular monolith approach is appropriate for the initial MVP because:

- It reduces deployment complexity.
- It simplifies development and debugging.
- Modules can communicate without requiring network calls.
- Transactions can be managed within one application and database.
- Business responsibilities remain separated.
- Future extraction into services remains possible if justified.

## 3. High-Level System Architecture

### 3.1 Architecture Diagram

```mermaid
flowchart TB
    Customer[Customer / Reporter]
    Agent[Support Agent]
    Admin[Organization Admin]
    External[External Application]

    Frontend[Next.js Frontend]
    API[NestJS Backend]

    subgraph BackendModules["Backend Modules"]
        Auth[Authentication Module]
        Users[Users Module]
        Organizations[Organizations Module]
        Memberships[Memberships Module]
        Issues[Issues Module]
        AI[AI Analysis Module]
        Knowledge[Knowledge Base Module]
    end

    DB[(PostgreSQL)]
    Vector[(pgvector)]
    AIProvider[External AI Provider]

    Customer --> Frontend
    Agent --> Frontend
    Admin --> Frontend

    Frontend -->|HTTPS / REST| API
    External -->|Authenticated REST API| API

    API --> Auth
    API --> Users
    API --> Organizations
    API --> Memberships
    API --> Issues
    API --> AI
    API --> Knowledge

    Auth --> DB
    Users --> DB
    Organizations --> DB
    Memberships --> DB
    Issues --> DB
    AI --> DB
    Knowledge --> DB

    AI --> Vector
    Knowledge --> Vector
    AI --> AIProvider
    Knowledge --> AIProvider
```

### 3.2 Architecture Components

| Component | Responsibility |
|---|---|
| Next.js Frontend | User interaction and presentation |
| NestJS Backend | Business logic and API handling |
| PostgreSQL | Relational data persistence |
| pgvector | Vector storage and semantic similarity search |
| External AI Provider | AI-based classification and generation |

## 4. Frontend Architecture

### 4.1 Technology

Next.js.

### 4.2 Responsibilities

The frontend is responsible for:

- User authentication interfaces.
- Organization management interfaces.
- Issue submission and tracking.
- Support agent workspace.
- Knowledge document management.
- AI analysis visualization.
- Resolution suggestion review.

### 4.3 Proposed Frontend Structure

```text
frontend/
│
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   ├── dashboard/
│   │   ├── organizations/
│   │   ├── issues/
│   │   ├── knowledge/
│   │   └── settings/
│   │
│   ├── components/
│   │   ├── common/
│   │   ├── forms/
│   │   ├── issues/
│   │   └── layout/
│   │
│   ├── services/
│   │   ├── api.ts
│   │   ├── auth.ts
│   │   └── issues.ts
│   │
│   ├── hooks/
│   ├── types/
│   └── lib/
│
└── package.json
```

The exact folder structure can evolve during frontend development.

## 5. Backend Architecture

### 5.1 Technology

NestJS.

### 5.2 Backend Responsibilities

The backend is responsible for:

- Processing HTTP requests.
- Authentication and authorization.
- Organization-level access control.
- Business logic execution.
- Database operations.
- AI service integration.
- Knowledge retrieval.
- Input validation.
- Error handling.

### 5.3 Proposed Backend Modules

#### Authentication Module

Responsible for:

- User registration.
- Login.
- Token generation.
- Authentication strategies.
- Authentication guards.

#### Users Module

Responsible for:

- User profile management.
- User account information.
- User-related operations.

#### Organizations Module

Responsible for:

- Organization creation.
- Organization information.
- Organization settings.

#### Memberships Module

Responsible for:

- Connecting users to organizations.
- Managing organization roles.
- Validating membership permissions.

#### Issues Module

Responsible for:

- Issue creation.
- Issue retrieval.
- Issue updates.
- Issue assignment.
- Issue status management.
- Investigation notes.
- Resolution information.

#### AI Analysis Module

Responsible for:

- Issue classification.
- Duplicate detection orchestration.
- Embedding generation orchestration.
- Resolution suggestion generation.
- AI result persistence.

#### Knowledge Base Module

Responsible for:

- Document upload management.
- Document text extraction.
- Text chunking.
- Embedding generation.
- Vector storage.
- Semantic retrieval.

### 5.4 Proposed Backend Structure

```text
backend/
│
├── src/
│   ├── auth/
│   ├── users/
│   ├── organizations/
│   ├── memberships/
│   ├── issues/
│   ├── ai-analysis/
│   ├── knowledge-base/
│   │
│   ├── common/
│   │   ├── decorators/
│   │   ├── guards/
│   │   ├── filters/
│   │   ├── interceptors/
│   │   └── pipes/
│   │
│   ├── database/
│   ├── config/
│   ├── app.module.ts
│   └── main.ts
│
├── test/
└── package.json
```

## 6. Database Architecture

### 6.1 PostgreSQL

PostgreSQL will be the primary relational database.

It will store:

- User accounts.
- Organizations.
- Memberships.
- Issues.
- AI analysis records.
- Knowledge document metadata.
- Knowledge chunks.
- Resolution suggestions.

### 6.2 pgvector

pgvector will extend PostgreSQL with vector storage and similarity search capabilities.

It will support:

- Knowledge chunk embeddings.
- Semantic retrieval.
- Similar issue detection.

### 6.3 Database Interaction

Backend modules will interact with PostgreSQL through the selected database access layer.

The database access layer and ORM/query technology should be finalized before implementation.

## 7. AI Integration Architecture

### 7.1 AI Integration Layer

The AI integration layer will isolate external AI provider communication from the main business logic.

The backend should not allow individual modules to directly depend on provider-specific implementation details.

A dedicated provider abstraction can expose operations such as:

- Generate structured analysis.
- Generate text embeddings.
- Generate resolution suggestions.

### 7.2 AI Processing Flow

```mermaid
flowchart TD
    A[Issue Submitted] --> B[Persist Issue]
    B --> C[Start AI Analysis]
    C --> D[Classify Issue]
    D --> E[Generate Issue Embedding]
    E --> F[Search Similar Issues]
    F --> G[Retrieve Knowledge]
    G --> H[Construct Context]
    H --> I[Generate Resolution Suggestion]
    I --> J[Store AI Results]
    J --> K[Human Review]
    K --> L[Accept or Reject]
```

The workflow may be implemented synchronously for a small initial scope or through background processing as the system evolves.

AI processing failures must not invalidate an already submitted issue.

## 8. Communication Architecture

| Source | Destination | Communication |
|---|---|---|
| Browser | Next.js | HTTPS |
| Next.js | NestJS | REST API |
| External Application | NestJS | Authenticated REST API |
| NestJS | PostgreSQL | Database connection |
| NestJS | AI Provider | HTTPS API |
| NestJS | pgvector | PostgreSQL vector queries |

## 9. Security Architecture

The system must implement:

- Authentication for protected endpoints.
- Role-based authorization.
- Organization membership validation.
- Tenant-aware database access.
- Request validation.
- Secure password hashing.
- Environment-based secrets.
- Protected document access.

Tenant authorization must be enforced by the backend rather than relying on frontend filtering.

## 10. Scalability Considerations

The initial application will use a modular monolith.

Future improvements may include:

- Background job queues for AI processing.
- Separate workers for document processing.
- Caching frequently requested data.
- Database query optimization.
- Independent scaling of AI processing workloads.
- Service extraction if operational requirements justify it.

These are future options, not requirements for the initial MVP.

## 11. Architectural Constraints

- The backend must remain a modular monolith for the MVP.
- PostgreSQL is the primary relational database.
- pgvector is used for vector similarity search.
- External AI services are accessed through a backend integration layer.
- Organization data must remain logically isolated.
- AI recommendations require human review.

## 12. Summary

ResolveFlow uses a modular monolithic backend with a separate Next.js frontend, PostgreSQL persistence and an AI integration layer.

This architecture provides a manageable foundation for the initial MVP while preserving clear module boundaries and future extension possibilities.

---

**Document End**