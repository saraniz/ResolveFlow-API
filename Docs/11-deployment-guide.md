# Deployment Guide

## 1. Document Overview

| Item | Description |
|---|---|
| Project | ResolveFlow |
| Document | Deployment Guide |
| Version | 1.0 |
| Status | Proposed Guide |
| Related Documents | System Architecture, Database Design, API Documentation, Security Design |

## 2. Introduction

This document describes the proposed deployment strategy for ResolveFlow.

ResolveFlow consists of multiple application components that must work together:

- Next.js frontend.
- NestJS backend.
- PostgreSQL database.
- pgvector extension for vector similarity search.
- External AI provider.
- File storage for knowledge documents.

The deployment approach should support local development, testing, and production environments while keeping configuration and secrets separate.

## 3. Deployment Architecture

ResolveFlow will initially follow a modular monolith architecture.

The frontend and backend can be deployed as separate application services while the backend maintains its internal modular structure.

### 3.1 High-Level Deployment Architecture

```mermaid
flowchart TD
    U["Users"] --> F["Next.js Frontend"]
    F --> B["NestJS Backend"]
    B --> DB["PostgreSQL + pgvector"]
    B --> AI["External AI Provider"]
    B --> FS["File Storage"]
    B --> L["Application Logs"]
```

### 3.2 Component Responsibilities

| Component | Responsibility |
|---|---|
| Next.js | Provides the user interface |
| NestJS | Handles business logic and REST APIs |
| PostgreSQL | Stores application data |
| pgvector | Supports embedding storage and vector similarity search |
| AI Provider | Performs AI classification, embedding generation, and text generation |
| File Storage | Stores uploaded knowledge documents |
| Logging | Records application events and errors |

## 4. Deployment Environments

ResolveFlow should maintain separate environments.

| Environment | Purpose |
|---|---|
| Development | Local development and debugging |
| Testing | Automated and manual testing |
| Production | Live application used by organizations |

### 4.1 Development Environment

Developers run the frontend and backend locally.

The database can run through Docker or use a managed PostgreSQL service.

The development environment should support:

- Local API development.
- Database migrations.
- Test data creation.
- AI provider integration.
- Document upload testing.

### 4.2 Testing Environment

The testing environment should be isolated from production.

It should contain:

- A separate database.
- Test organization accounts.
- Test documents.
- Test configuration and credentials.
- Appropriate AI mocks or dedicated test provider credentials.

### 4.3 Production Environment

The production environment must use:

- Secure HTTPS communication.
- Production database credentials.
- Secure environment variables.
- Restricted database access.
- Production file storage.
- Monitoring and logging.
- Automated backups.
- Appropriate access controls.

## 5. Technology and Infrastructure Requirements

| Component | Technology |
|---|---|
| Frontend | Next.js |
| Backend | NestJS |
| Runtime | Node.js |
| Database | PostgreSQL |
| Vector Search | pgvector |
| Containerization | Docker |
| Container Orchestration | Docker Compose for local development |
| File Storage | Object storage or another private storage service |
| AI Integration | External AI provider |
| Version Control | Git and GitHub |

The final hosting provider and infrastructure configuration remain to be selected.

## 6. Environment Configuration

Different environments require different configuration values.

The backend should use environment variables rather than hardcoding credentials and configuration.

### 6.1 Backend Environment Variables

Example `.env.example`:

```env
# Application
NODE_ENV=development
PORT=3000

# Database
DATABASE_URL=postgresql://username:password@localhost:5432/resolveflow

# Authentication
JWT_ACCESS_SECRET=
JWT_REFRESH_SECRET=

# Frontend
FRONTEND_URL=http://localhost:3001

# AI Provider
AI_PROVIDER_API_KEY=
AI_MODEL=
EMBEDDING_MODEL=

# File Storage
STORAGE_PROVIDER=
STORAGE_BUCKET=
STORAGE_ACCESS_KEY=
STORAGE_SECRET_KEY=
```

These are proposed configuration names. Actual variables depend on the implementation and selected providers.

### 6.2 Frontend Environment Variables

Example `.env.example`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1
```

Only values intended to be exposed to the browser should use the `NEXT_PUBLIC_` prefix.

Private API keys and database credentials must never be placed in frontend environment variables.

### 6.3 Environment File Management

Recommended practices:

1. Keep `.env.example` in version control.
2. Add actual `.env` files to `.gitignore`.
3. Use different credentials for each environment.
4. Store production secrets in a secure secret-management service.
5. Rotate credentials when necessary.
6. Never commit real API keys or database passwords.

## 7. Local Deployment Using Docker

Docker can simplify the local development environment by providing consistent infrastructure.

For the initial setup, Docker Compose can run PostgreSQL with the pgvector extension.

The Next.js and NestJS applications may run locally during development.

### 7.1 Suggested Project Structure

```text
ResolveFlow/
├── frontend/
├── backend/
├── infrastructure/
│   └── docker/
│       └── docker-compose.yml
├── docs/
├── diagrams/
├── .gitignore
└── README.md
```

### 7.2 Docker Compose Example

Create:

`infrastructure/docker/docker-compose.yml`

```yaml
services:
  database:
    image: pgvector/pgvector:pg16
    container_name: resolveflow-db
    restart: unless-stopped

    environment:
      POSTGRES_DB: resolveflow
      POSTGRES_USER: resolveflow_user
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}

    ports:
      - "5432:5432"

    volumes:
      - resolveflow_data:/var/lib/postgresql/data

    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U resolveflow_user -d resolveflow"]
      interval: 10s
      timeout: 5s
      retries: 5

volumes:
  resolveflow_data:
```

The example uses PostgreSQL 16 with pgvector. The exact database image version should be pinned and tested before production use.

Create a local environment file for Docker Compose containing the required database password. Do not commit it.

### 7.3 Start the Database

From the directory containing the Compose file:

```bash
docker compose up -d
```

Verify that the container is running:

```bash
docker compose ps
```

View database logs:

```bash
docker compose logs database
```

Stop the database:

```bash
docker compose down
```

To permanently remove the local database volume, use the appropriate volume-removal command only when its data is no longer needed.

## 8. Database Setup and Migrations

ResolveFlow uses PostgreSQL as its primary relational database.

The backend must apply database migrations before the application starts serving requests.

### 8.1 Initial Database Setup

The deployment process should:

1. Create or provision the PostgreSQL database.
2. Enable the pgvector extension.
3. Configure the backend database connection.
4. Apply database migrations.
5. Verify that required tables and indexes exist.

Enable pgvector through a migration or controlled database setup:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

The database user must have the necessary permissions to perform this operation.

### 8.2 Migration Management

Database schema changes should be tracked through version-controlled migrations.

Example migration workflow:

```text
Developer changes entity or schema
              |
              v
Generate migration
              |
              v
Review migration
              |
              v
Test migration locally
              |
              v
Commit migration to Git
              |
              v
Apply migration in deployment
```

Do not rely on automatic production schema synchronization.

Production migrations should be reviewed and applied through a controlled deployment process.

### 8.3 Database Backup

Production database backups should be scheduled.

The backup strategy should define:

- Backup frequency.
- Backup retention period.
- Backup encryption.
- Storage location.
- Restoration procedure.
- Recovery Point Objective (RPO).
- Recovery Time Objective (RTO).

A restoration test should be performed periodically.

## 9. Backend Deployment

The NestJS backend is responsible for application logic and API requests.

### 9.1 Build Process

Typical build commands:

```bash
npm install
npm run build
```

The exact package manager and scripts should match the backend repository.

### 9.2 Production Startup

After the application has been built and the required migrations have been applied:

```bash
npm run start:prod
```

The backend should:

- Load production configuration.
- Establish the database connection.
- Validate required environment variables.
- Register application modules.
- Expose the configured API.
- Handle errors without exposing internal information.

### 9.3 Backend Deployment Requirements

- Configure HTTPS at the hosting or reverse-proxy layer.
- Restrict database access to authorized services.
- Configure CORS for the production frontend.
- Enable health checks.
- Configure logs and monitoring.
- Set appropriate request timeouts.
- Configure graceful shutdown.
- Avoid exposing internal debug endpoints.

## 10. Frontend Deployment

The Next.js frontend provides the user-facing application.

### 10.1 Build Process

Typical commands:

```bash
npm install
npm run build
```

### 10.2 Production Startup

For a Node.js deployment:

```bash
npm run start
```

The frontend must be configured with the correct backend API URL.

### 10.3 Frontend Deployment Requirements

- Use HTTPS.
- Configure the production API URL.
- Avoid exposing private environment variables.
- Handle authentication securely.
- Configure allowed origins and cookies correctly.
- Display appropriate error messages when the backend is unavailable.

The hosting platform may provide a managed Next.js deployment process. The final choice remains open.

## 11. File Storage Deployment

ResolveFlow stores knowledge documents uploaded by organizations.

The original files should not be stored directly as large binary objects inside ordinary relational database records.

A private object-storage service is a proposed production option.

The database stores metadata such as:

- Document ID.
- Organization ID.
- Original filename.
- Storage key.
- Content type.
- File size.
- Processing status.
- Upload timestamp.

### 11.1 Storage Security

- Keep uploaded documents private.
- Validate uploaded file types and sizes.
- Generate server-controlled storage keys.
- Restrict file access through backend authorization.
- Avoid exposing permanent public file URLs.
- Consider signed URLs with limited validity when direct downloads are needed.
- Back up uploaded files according to the data recovery strategy.

## 12. AI Provider Configuration

The backend communicates with the configured AI provider.

Production configuration must include the required provider credentials and model settings.

The application should support:

- Secure credential storage.
- Request timeouts.
- Rate-limit handling.
- Provider error handling.
- Usage monitoring.
- Cost monitoring.
- Safe fallback behaviour.

The provider must be evaluated for its data handling and retention policies before production use.

## 13. CI/CD Pipeline

Continuous Integration and Continuous Deployment (CI/CD) automate application validation and release.

### 13.1 Proposed CI/CD Workflow

```mermaid
flowchart TD
    A["Developer pushes code"] --> B["GitHub repository"]
    B --> C["CI pipeline starts"]
    C --> D["Install dependencies"]
    D --> E["Run linting"]
    E --> F["Run unit tests"]
    F --> G["Run integration tests"]
    G --> H["Build frontend and backend"]
    H --> I{"Checks passed?"}
    I -->|No| J["Report failure"]
    I -->|Yes| K["Build deployment artifacts"]
    K --> L["Deploy to target environment"]
    L --> M["Run health checks"]
    M --> N{"Deployment healthy?"}
    N -->|Yes| O["Release completed"]
    N -->|No| P["Investigate and roll back if necessary"]
```

### 13.2 Pipeline Responsibilities

| Stage | Responsibility |
|---|---|
| Checkout | Retrieve the source code |
| Dependency installation | Install required packages |
| Linting | Identify code-quality issues |
| Unit tests | Validate individual components |
| Integration tests | Validate module interactions |
| Build | Compile frontend and backend |
| Artifact creation | Prepare deployable application artifacts |
| Deployment | Release to the selected environment |
| Health checks | Verify that the deployment is functioning |

A deployment should not proceed when required checks fail.

### 13.3 Deployment Strategy

For the MVP, a straightforward deployment process is sufficient.

Potential strategies include:

- Direct deployment with a controlled release.
- Rolling deployment when supported by the hosting platform.
- Blue-green deployment as a future improvement.

The selected strategy should support rollback and minimize downtime.

## 14. Monitoring and Logging

Production monitoring helps detect application problems.

Important areas to monitor:

- Backend availability.
- API response times.
- API error rates.
- Database connection health.
- Database query performance.
- AI provider failures and latency.
- Document-processing failures.
- Storage usage.
- Application resource utilization.

Logs should include useful context such as request IDs and organization IDs where appropriate, without exposing unnecessary sensitive data.

## 15. Production Readiness Checklist

### Application

- [ ] Frontend builds successfully.
- [ ] Backend builds successfully.
- [ ] Required environment variables are configured.
- [ ] Production API URL is configured.
- [ ] Error handling is enabled.
- [ ] Health checks are available.

### Database

- [ ] Production database is provisioned.
- [ ] pgvector extension is enabled.
- [ ] Database migrations are applied.
- [ ] Database credentials are secured.
- [ ] Backups are configured.
- [ ] Restoration procedure is tested.

### Security

- [ ] HTTPS is enabled.
- [ ] Production secrets are protected.
- [ ] CORS is restricted.
- [ ] Authentication is configured.
- [ ] Tenant isolation tests pass.
- [ ] File access is protected.
- [ ] Sensitive information is excluded from logs.

### AI and Storage

- [ ] AI provider credentials are configured.
- [ ] AI timeouts and error handling are configured.
- [ ] File storage is private.
- [ ] Document access is authorized.
- [ ] Tenant-filtered vector search is verified.

### Release

- [ ] Automated tests pass.
- [ ] Deployment health checks pass.
- [ ] Rollback procedure is documented.
- [ ] Monitoring is enabled.

## 16. Open Deployment Decisions

The following decisions remain to be finalized:

1. Frontend hosting provider.
2. Backend hosting provider.
3. Managed PostgreSQL versus self-hosted PostgreSQL.
4. Production containerization strategy.
5. Object-storage provider.
6. CI/CD provider.
7. Domain and DNS configuration.
8. Production monitoring solution.
9. Backup frequency and retention.
10. Deployment and rollback strategy.

## 17. Conclusion

ResolveFlow's deployment architecture separates the frontend, backend, database, AI integration, and file storage responsibilities.

Docker provides a consistent local development environment, while controlled deployment pipelines, database migrations, secure configuration, monitoring, and backups support reliable production operation.

The initial deployment should remain simple and manageable. More advanced infrastructure can be introduced when the application's usage and operational requirements justify it.