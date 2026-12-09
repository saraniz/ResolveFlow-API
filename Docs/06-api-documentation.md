# ResolveFlow – API Documentation

**Document ID:** RF-API-001  
**Version:** 1.0  
**Status:** Draft  
**Project:** ResolveFlow  
**API Style:** REST  
**Base Path:** `/api/v1`

---

## 1. Introduction

### 1.1 Purpose

This document defines the REST API endpoints exposed by ResolveFlow.

It describes endpoint responsibilities, HTTP methods, request parameters, response structures, authentication requirements and error handling conventions.

### 1.2 API Objectives

The API should:

- Provide communication between the frontend and backend.
- Support external application integrations.
- Expose organization and issue management functionality.
- Support AI-assisted issue processing.
- Provide knowledge document management.
- Enforce authentication and authorization.
- Maintain tenant-level data isolation.

## 2. API Conventions

### 2.1 Base URL

Development:

```text
http://localhost:3000/api/v1
```

Production:

```text
https://api.resolveflow.example/api/v1
```

The production hostname is a placeholder and must be replaced with the actual deployment domain.

### 2.2 HTTP Methods

| Method | Purpose |
|---|---|
| GET | Retrieve resources |
| POST | Create resources or initiate operations |
| PATCH | Partially update resources |
| PUT | Replace resources |
| DELETE | Delete resources |

### 2.3 Response Format

Successful API responses should use JSON.

Example:

```json
{
  "success": true,
  "message": "Issue retrieved successfully",
  "data": {
    "id": "issue-uuid",
    "title": "Login page not loading",
    "status": "OPEN"
  }
}
```

The exact response envelope should be applied consistently across endpoints.

### 2.4 Error Response Format

Example:

```json
{
  "success": false,
  "message": "You do not have permission to access this issue",
  "error": {
    "code": "FORBIDDEN",
    "details": null
  }
}
```

### 2.5 HTTP Status Codes

| Status | Meaning |
|---|---|
| 200 | Successful request |
| 201 | Resource created |
| 202 | Request accepted for asynchronous processing |
| 204 | Successful request with no response body |
| 400 | Invalid request |
| 401 | Unauthenticated |
| 403 | Unauthorized |
| 404 | Resource not found |
| 409 | Resource conflict |
| 422 | Validation or business rule failure |
| 429 | Rate limit exceeded |
| 500 | Internal server error |
| 502 | External service failure |

## 3. Authentication

### 3.1 Authentication Mechanism

Protected endpoints require a valid access token.

The proposed authentication approach uses bearer tokens.

Request header:

```http
Authorization: Bearer <access_token>
```

The token must be validated by the backend before protected operations are executed.

### 3.2 Authentication Endpoints

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| POST | `/auth/register` | Register a user | No |
| POST | `/auth/login` | Authenticate a user | No |
| POST | `/auth/refresh` | Refresh access token | Refresh token |
| POST | `/auth/logout` | Logout / invalidate session | Yes |

### 3.3 Register User

**Endpoint**

```http
POST /api/v1/auth/register
```

Request:

```json
{
  "displayName": "Alex Perera",
  "email": "alex@example.com",
  "password": "StrongPassword123!"
}
```

Response:

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": "user-uuid",
    "displayName": "Alex Perera",
    "email": "alex@example.com"
  }
}
```

### 3.4 Login

**Endpoint**

```http
POST /api/v1/auth/login
```

Request:

```json
{
  "email": "alex@example.com",
  "password": "StrongPassword123!"
}
```

Response:

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "accessToken": "access-token",
    "refreshToken": "refresh-token",
    "user": {
      "id": "user-uuid",
      "email": "alex@example.com"
    }
  }
}
```

Token delivery and refresh-token storage must follow the final security design.

## 4. User Management

| Method | Endpoint | Description |
|---|---|---|
| GET | `/users/me` | Get authenticated user profile |
| PATCH | `/users/me` | Update authenticated user profile |
| GET | `/users/:userId` | Retrieve permitted user information |

All endpoints require authentication.

## 5. Organization Management

| Method | Endpoint | Description | Permission |
|---|---|---|---|
| POST | `/organizations` | Create organization | Authenticated user |
| GET | `/organizations` | List user's organizations | Member |
| GET | `/organizations/:organizationId` | Get organization details | Member |
| PATCH | `/organizations/:organizationId` | Update organization | Org Admin |
| DELETE | `/organizations/:organizationId` | Delete organization | Org Admin / defined policy |

### 5.1 Create Organization

**Endpoint**

```http
POST /api/v1/organizations
```

Request:

```json
{
  "name": "Acme Technologies",
  "slug": "acme-technologies"
}
```

Response:

```json
{
  "success": true,
  "message": "Organization created successfully",
  "data": {
    "id": "organization-uuid",
    "name": "Acme Technologies",
    "slug": "acme-technologies"
  }
}
```

The organization creator should automatically receive the organization administrator membership.

## 6. Membership Management

| Method | Endpoint | Description | Permission |
|---|---|---|---|
| POST | `/organizations/:organizationId/members` | Add or invite a member | Org Admin |
| GET | `/organizations/:organizationId/members` | List members | Org Admin |
| PATCH | `/organizations/:organizationId/members/:membershipId` | Update member role | Org Admin |
| DELETE | `/organizations/:organizationId/members/:membershipId` | Remove member | Org Admin |

### 6.1 Add Member

**Endpoint**

```http
POST /api/v1/organizations/:organizationId/members
```

Request:

```json
{
  "email": "agent@example.com",
  "role": "SUPPORT_AGENT"
}
```

The final implementation must define whether this endpoint adds an existing registered user or sends an invitation to a new user.

## 7. Issue Management

### 7.1 Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/organizations/:organizationId/issues` | Create issue |
| GET | `/organizations/:organizationId/issues` | List organization issues |
| GET | `/issues/:issueId` | Retrieve issue |
| PATCH | `/issues/:issueId` | Update issue |
| PATCH | `/issues/:issueId/status` | Update issue status |
| PATCH | `/issues/:issueId/assignment` | Assign issue |
| POST | `/issues/:issueId/comments` | Add investigation comment |
| GET | `/issues/:issueId/comments` | Retrieve issue comments |
| POST | `/issues/:issueId/resolve` | Record resolution |

All organization and issue operations must enforce appropriate membership and resource permissions.

### 7.2 Create Issue

**Endpoint**

```http
POST /api/v1/organizations/:organizationId/issues
```

Request:

```json
{
  "title": "Unable to log in",
  "description": "Users receive an error when submitting their login credentials.",
  "priority": "HIGH"
}
```

Response:

```json
{
  "success": true,
  "message": "Issue created successfully",
  "data": {
    "id": "issue-uuid",
    "title": "Unable to log in",
    "description": "Users receive an error when submitting their login credentials.",
    "priority": "HIGH",
    "status": "OPEN",
    "organizationId": "organization-uuid",
    "createdAt": "2026-12-06T10:00:00Z"
  }
}
```

The organization identifier in the URL must be validated against the authenticated user's membership.

The backend should derive the reporter from the authenticated identity rather than trusting a client-supplied reporter ID.

### 7.3 List Issues

**Endpoint**

```http
GET /api/v1/organizations/:organizationId/issues
```

Optional query parameters:

```text
?page=1
&limit=20
&status=OPEN
&priority=HIGH
&assigneeId=user-uuid
&search=login
&sortBy=createdAt
&sortOrder=DESC
```

Response:

```json
{
  "success": true,
  "message": "Issues retrieved successfully",
  "data": {
    "items": [
      {
        "id": "issue-uuid",
        "title": "Unable to log in",
        "status": "OPEN",
        "priority": "HIGH"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "totalItems": 1,
      "totalPages": 1
    }
  }
}
```

### 7.4 Retrieve Issue

**Endpoint**

```http
GET /api/v1/issues/:issueId
```

Response:

```json
{
  "success": true,
  "message": "Issue retrieved successfully",
  "data": {
    "id": "issue-uuid",
    "title": "Unable to log in",
    "description": "Users receive an error when submitting their login credentials.",
    "status": "OPEN",
    "priority": "HIGH",
    "category": null,
    "resolution": null
  }
}
```

### 7.5 Update Issue

**Endpoint**

```http
PATCH /api/v1/issues/:issueId
```

Request:

```json
{
  "title": "Login authentication failure",
  "description": "Users receive an authentication error."
}
```

Only permitted fields should be updated.

### 7.6 Update Issue Status

**Endpoint**

```http
PATCH /api/v1/issues/:issueId/status
```

Request:

```json
{
  "status": "IN_PROGRESS"
}
```

The backend must validate whether the requested status transition is permitted.

### 7.7 Assign Issue

**Endpoint**

```http
PATCH /api/v1/issues/:issueId/assignment
```

Request:

```json
{
  "assigneeId": "user-uuid"
}
```

The assigned user must have appropriate membership and permissions within the issue's organization.

### 7.8 Add Comment

**Endpoint**

```http
POST /api/v1/issues/:issueId/comments
```

Request:

```json
{
  "content": "Investigating the authentication service."
}
```

The comment author should be derived from the authenticated user.

### 7.9 Record Resolution

**Endpoint**

```http
POST /api/v1/issues/:issueId/resolve
```

Request:

```json
{
  "resolution": "The authentication configuration was corrected."
}
```

This operation should apply the required authorization and issue status transition rules.

## 8. AI Analysis

### 8.1 Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/issues/:issueId/ai-analysis` | Start AI analysis |
| GET | `/issues/:issueId/ai-analysis` | Retrieve analysis history |
| GET | `/ai-analyses/:analysisId` | Retrieve specific analysis |

### 8.2 Start AI Analysis

**Endpoint**

```http
POST /api/v1/issues/:issueId/ai-analysis
```

Request:

```json
{
  "includeDuplicateDetection": true,
  "includeClassification": true
}
```

Possible response for background processing:

```json
{
  "success": true,
  "message": "AI analysis has been queued",
  "data": {
    "analysisId": "analysis-uuid",
    "issueId": "issue-uuid",
    "status": "PENDING"
  }
}
```

If the MVP uses synchronous processing, the endpoint may instead return the completed analysis.

### 8.3 Retrieve Analysis

**Endpoint**

```http
GET /api/v1/ai-analyses/:analysisId
```

Response:

```json
{
  "success": true,
  "message": "Analysis retrieved successfully",
  "data": {
    "id": "analysis-uuid",
    "issueId": "issue-uuid",
    "suggestedCategory": "AUTHENTICATION",
    "summary": "The issue appears to involve a login authentication failure.",
    "status": "COMPLETED"
  }
}
```

## 9. Duplicate Detection

### 9.1 Endpoint

```http
GET /api/v1/issues/:issueId/similar
```

Optional query parameters:

```text
?limit=5
&threshold=0.80
```

The similarity threshold must be validated and constrained by the backend.

Response:

```json
{
  "success": true,
  "message": "Similar issues retrieved successfully",
  "data": {
    "items": [
      {
        "issueId": "similar-issue-uuid",
        "title": "Authentication error during login",
        "similarity": 0.91,
        "status": "RESOLVED"
      }
    ]
  }
}
```

The backend must restrict similarity searches to issues the requesting user is permitted to access.

Similarity values are technical matching indicators, not proof that two issues are duplicates.

## 10. Knowledge Base Management

### 10.1 Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/organizations/:organizationId/knowledge/documents` | Upload document |
| GET | `/organizations/:organizationId/knowledge/documents` | List documents |
| GET | `/knowledge/documents/:documentId` | Retrieve document metadata |
| DELETE | `/knowledge/documents/:documentId` | Delete document |
| GET | `/knowledge/documents/:documentId/status` | Retrieve processing status |
| POST | `/organizations/:organizationId/knowledge/search` | Search knowledge |

### 10.2 Upload Document

**Endpoint**

```http
POST /api/v1/organizations/:organizationId/knowledge/documents
```

Content type:

```http
Content-Type: multipart/form-data
```

Form fields:

```text
file: <document-file>
title: Authentication Troubleshooting Guide
```

The backend must validate:

- File type.
- File size.
- Organization permissions.
- Upload authorization.

### 10.3 List Documents

**Endpoint**

```http
GET /api/v1/organizations/:organizationId/knowledge/documents
```

Response:

```json
{
  "success": true,
  "message": "Knowledge documents retrieved successfully",
  "data": {
    "items": [
      {
        "id": "document-uuid",
        "title": "Authentication Troubleshooting Guide",
        "processingStatus": "COMPLETED"
      }
    ]
  }
}
```

### 10.4 Search Knowledge

**Endpoint**

```http
POST /api/v1/organizations/:organizationId/knowledge/search
```

Request:

```json
{
  "query": "How can I fix login authentication failures?",
  "limit": 5
}
```

Response:

```json
{
  "success": true,
  "message": "Knowledge search completed",
  "data": {
    "items": [
      {
        "documentId": "document-uuid",
        "chunkId": "chunk-uuid",
        "content": "Verify the authentication service configuration...",
        "similarity": 0.88
      }
    ]
  }
}
```

## 11. Resolution Suggestions

### 11.1 Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/issues/:issueId/resolution-suggestions` | Generate a suggestion |
| GET | `/issues/:issueId/resolution-suggestions` | List suggestions |
| GET | `/resolution-suggestions/:suggestionId` | Retrieve suggestion |
| PATCH | `/resolution-suggestions/:suggestionId/review` | Accept or reject suggestion |

### 11.2 Generate Resolution Suggestion

**Endpoint**

```http
POST /api/v1/issues/:issueId/resolution-suggestions
```

Request:

```json
{
  "analysisId": "analysis-uuid"
}
```

Response:

```json
{
  "success": true,
  "message": "Resolution suggestion generated",
  "data": {
    "id": "suggestion-uuid",
    "issueId": "issue-uuid",
    "suggestion": "Check the authentication configuration and verify the login service connection.",
    "reviewStatus": "PENDING"
  }
}
```

### 11.3 Review Resolution Suggestion

**Endpoint**

```http
PATCH /api/v1/resolution-suggestions/:suggestionId/review
```

Request:

```json
{
  "decision": "ACCEPTED"
}
```

Possible decisions:

- `ACCEPTED`
- `REJECTED`

The backend must record the reviewing user and review timestamp.

Accepting a suggestion must not automatically resolve the issue.

## 12. API Security Requirements

All protected endpoints must enforce:

1. Authentication.
2. Role-based authorization.
3. Organization membership validation.
4. Resource ownership validation.
5. Input validation.
6. Tenant-aware database access.

The frontend must never be treated as the authority for organization membership or permission checks.

External API clients must use an appropriate authentication mechanism. Organization-specific API credentials and their management are an implementation decision to be finalized before exposing production integrations.

## 13. API Error Handling

Common errors:

| Error Code | HTTP Status | Description |
|---|---|---|
| VALIDATION_ERROR | 400 | Invalid request data |
| UNAUTHORIZED | 401 | Missing or invalid authentication |
| FORBIDDEN | 403 | Insufficient permissions |
| RESOURCE_NOT_FOUND | 404 | Requested resource does not exist or is not accessible |
| CONFLICT | 409 | Conflicting resource operation |
| RATE_LIMIT_EXCEEDED | 429 | Too many requests |
| AI_SERVICE_ERROR | 502 | External AI service failure |
| INTERNAL_SERVER_ERROR | 500 | Unexpected backend failure |

The system should avoid revealing whether another organization's private resource exists when a caller is not authorized to access it.

## 14. API Versioning

The initial API version will use:

```text
/api/v1
```

Future breaking changes should be introduced through a new API version when required.

Non-breaking additions should maintain backward compatibility where practical.

## 15. API Documentation and Testing

The API should be documented using OpenAPI/Swagger.

Testing should cover:

- Successful requests.
- Invalid request bodies.
- Authentication failures.
- Authorization failures.
- Organization isolation.
- Missing resources.
- External AI failures.
- Database failures.
- Pagination and filtering.

## 16. Implementation Notes

This document defines a proposed API contract, not a list of endpoints that already exist.

Before implementation, the following decisions should be finalized:

- Access-token and refresh-token strategy.
- Invitation workflow.
- API key authentication for external integrations.
- Synchronous versus asynchronous AI processing.
- File upload limits and supported formats.
- Exact pagination and filtering conventions.
- Whether comments are internal-only or visible to customers.
- API response envelope consistency.

---

**Document End**