# AI and RAG Design

## 1. Document Overview

| Item | Description |
|---|---|
| Project | ResolveFlow |
| Document | AI and Retrieval-Augmented Generation (RAG) Design |
| Version | 1.0 |
| Status | Proposed Design |
| Related Documents | System Architecture, Database Design, API Documentation |

This document describes how ResolveFlow uses Artificial Intelligence (AI) to support issue management.

The AI system is designed to assist support agents by analysing incoming issues, identifying potentially similar issues, retrieving relevant knowledge, and generating resolution suggestions.

AI-generated results are recommendations. They do not automatically replace human decision-making.

## 2. AI Design Objectives

The AI subsystem has the following objectives:

1. Automatically classify incoming issues.
2. Identify potentially duplicated or similar issues.
3. Retrieve relevant information from an organization's knowledge base.
4. Generate contextual resolution suggestions.
5. Reduce repetitive investigation and manual work.
6. Keep support agents responsible for reviewing and approving AI-generated suggestions.

## 3. AI Capabilities

### 3.1 Issue Classification

**Purpose:** Automatically identify the category and priority of an incoming issue.

When a customer submits an issue, ResolveFlow sends the issue title and description to the AI integration layer.

The AI model analyses the content and returns a structured classification.

Example input:

```json
{
  "title": "Unable to reset my password",
  "description": "I requested a password reset link, but I have not received an email."
}
```

Example output:

```json
{
  "category": "Authentication",
  "priority": "MEDIUM",
  "confidence": 0.94,
  "reason": "The customer cannot complete the password reset process."
}
```

The classification result is stored as part of the issue's AI analysis.

**Important considerations:**

- The model must return categories supported by the application.
- Confidence scores should be treated as model estimates, not guaranteed probabilities.
- Invalid or unexpected model responses must be handled safely.
- Support agents should be able to correct classifications.
- The system should retain the original issue content.

### 3.2 Similar Issue Detection

**Purpose:** Identify existing issues that may describe the same or a closely related problem.

ResolveFlow can generate an embedding from an issue's title and description. The embedding represents the semantic meaning of the text.

The system compares this embedding with embeddings of existing issues.

The PostgreSQL database with pgvector can perform vector similarity searches.

Example:

| Issue | Description |
|---|---|
| Current issue | Users cannot reset their passwords |
| Existing issue A | Password reset emails are not being delivered |
| Existing issue B | The dashboard background colour is incorrect |

Issue A is likely to be more relevant because its meaning is closer to the current issue.

**Proposed workflow:**

1. Receive a new issue.
2. Prepare its title and description.
3. Generate an embedding.
4. Search existing issue embeddings.
5. Retrieve the most similar candidates.
6. Apply a similarity threshold.
7. Return candidate issues to the support agent.

Similarity scores are indicators, not proof that two issues are duplicates.

The system should not automatically merge or delete issues.

### 3.3 Knowledge Base Semantic Search

**Purpose:** Help support agents find useful information without requiring exact keyword matches.

Organizations can upload or maintain knowledge documents such as:

- Troubleshooting guides.
- Frequently asked questions.
- Product documentation.
- Internal support procedures.
- Previously documented solutions.

Traditional keyword search looks for matching words. Semantic search compares meaning.

For example, a search for "cannot sign in" may retrieve a document containing "troubleshooting authentication failures" even though the exact wording is different.

ResolveFlow uses embeddings and vector similarity search to support this capability.

### 3.4 Resolution Suggestions Using RAG

**Purpose:** Generate contextual resolution suggestions using information retrieved from an organization's knowledge base.

RAG stands for Retrieval-Augmented Generation.

It combines two main operations:

1. **Retrieval:** Find relevant information from stored knowledge.
2. **Generation:** Provide the retrieved information to an AI model so it can generate a contextual response.

The model should use retrieved organizational information as supporting context rather than relying only on its general training knowledge.

Example:

A customer reports:

> I cannot access my account after changing my email address.

ResolveFlow searches the organization's knowledge base for relevant account recovery procedures.

The retrieved document sections are provided to the AI model along with the issue details.

The model generates a suggested resolution for the support agent to review.

## 4. RAG Processing Architecture

The RAG process contains two main workflows:

- Knowledge ingestion: preparing documents for retrieval.
- Query processing: retrieving knowledge and generating suggestions.

### 4.1 Knowledge Ingestion Workflow

```mermaid
flowchart TD
    A["Organization uploads document"] --> B["Validate document"]
    B --> C["Extract text"]
    C --> D["Clean and normalize text"]
    D --> E["Split text into chunks"]
    E --> F["Generate embeddings"]
    F --> G["Store chunks and embeddings"]
    G --> H["Document ready for retrieval"]
```

**Step descriptions:**

| Step | Responsibility |
|---|---|
| Upload | Receive a knowledge document from an authorized organization member |
| Validation | Check file type, size, and upload permissions |
| Text extraction | Extract readable text from the document |
| Cleaning | Remove unnecessary formatting and normalize content |
| Chunking | Divide large documents into smaller sections |
| Embedding | Convert each chunk into a vector representation |
| Storage | Save chunk content, metadata, and embeddings in PostgreSQL |

The original document should be stored separately from the database. The database stores its metadata and a reference to its storage location.

### 4.2 Chunking Strategy

Large documents should be divided into smaller chunks before generating embeddings.

A chunk represents a section of information that can be independently retrieved.

Example:

```text
Document: Account Recovery Guide

Chunk 1:
How users can request a password reset.

Chunk 2:
How to troubleshoot missing password reset emails.

Chunk 3:
How support agents can verify account ownership.
```

Each chunk should contain:

- Chunk ID.
- Document ID.
- Organization ID.
- Chunk index.
- Text content.
- Embedding vector.

**Configuration to finalize:**

- Chunk size.
- Chunk overlap.
- Embedding model.
- Embedding vector dimensions.
- Supported document formats.

These values should be selected based on the chosen embedding model and retrieval quality tests.

### 4.3 Query Processing Workflow

```mermaid
flowchart TD
    A["Support agent requests suggestion"] --> B["Load issue details"]
    B --> C["Generate issue query embedding"]
    C --> D["Search knowledge chunks"]
    D --> E["Apply organization filter"]
    E --> F["Rank relevant chunks"]
    F --> G["Build AI prompt"]
    G --> H["Call AI provider"]
    H --> I["Validate generated response"]
    I --> J["Save resolution suggestion"]
    J --> K["Display suggestion to agent"]
    K --> L["Agent reviews suggestion"]
```

**Step descriptions:**

1. The support agent requests a resolution suggestion.
2. ResolveFlow retrieves the relevant issue details.
3. The issue content is converted into an embedding.
4. The vector database searches for semantically similar knowledge chunks.
5. The search is restricted to the current organization.
6. Relevant chunks are ranked and selected.
7. ResolveFlow builds a prompt containing the issue and retrieved context.
8. The AI integration layer calls the configured AI provider.
9. The generated result is validated.
10. The suggestion is stored.
11. The support agent reviews it.

If relevant information cannot be found, the system should communicate that limitation rather than presenting unsupported information as an established organizational procedure.

## 5. AI Integration Layer

ResolveFlow should communicate with external AI providers through a dedicated integration layer.

This avoids tightly coupling business modules to a specific AI provider.

**Proposed module structure:**

```text
src/
└── modules/
    └── ai/
        ├── ai.module.ts
        ├── ai.controller.ts
        ├── ai.service.ts
        ├── providers/
        │   ├── ai-provider.interface.ts
        │   └── external-ai.provider.ts
        ├── classification/
        │   └── classification.service.ts
        ├── embeddings/
        │   └── embedding.service.ts
        ├── duplicate-detection/
        │   └── duplicate-detection.service.ts
        └── rag/
            ├── document-processing.service.ts
            ├── retrieval.service.ts
            └── resolution-suggestion.service.ts
```

The exact module boundaries can be adjusted during implementation.

### 5.1 Provider Abstraction

The application should define an interface for AI operations.

Illustrative TypeScript interface:

```typescript
export interface AIProvider {
  generateText(prompt: string): Promise<string>;

  generateEmbedding(text: string): Promise<number[]>;
}
```

A provider implementation can then connect to an external AI service.

The business logic should depend on the interface rather than a specific provider SDK.

### 5.2 Provider Responsibilities

The AI integration layer is responsible for:

- Sending requests to the configured provider.
- Managing provider credentials securely.
- Handling API errors.
- Handling timeouts and rate limits.
- Validating provider responses.
- Converting provider responses into application-level results.

API keys must not be exposed to the frontend.

## 6. Prompt Design

Prompts should provide clear instructions and structured context.

A resolution suggestion prompt may contain:

```text
You are an assistant helping a software support team.

Analyze the issue using the supplied knowledge context.

Issue:
{issue_title}

Description:
{issue_description}

Retrieved Knowledge:
{retrieved_chunks}

Instructions:
1. Use the retrieved knowledge where relevant.
2. Do not invent organizational policies or procedures.
3. Clearly state when the available context is insufficient.
4. Provide practical troubleshooting steps.
5. Do not claim that an action has already been completed.
6. Return a structured response.
```

The application should distinguish trusted instructions from retrieved document content.

Retrieved documents and customer-provided text must be treated as untrusted input. They must not be allowed to override system instructions or authorize actions.

## 7. Suggested AI Response Structure

Resolution suggestions should use a predictable structure.

Example:

```json
{
  "summary": "The user is unable to receive password reset emails.",
  "possibleCause": "The registered email address may be incorrect or email delivery may be delayed.",
  "suggestedSteps": [
    "Confirm the registered email address.",
    "Ask the user to check their spam folder.",
    "Verify whether the password reset service is operating correctly."
  ],
  "knowledgeSources": [
    {
      "documentId": "document-uuid",
      "chunkId": "chunk-uuid"
    }
  ],
  "confidence": 0.88
}
```

The response should be validated against an application-defined schema before it is stored or displayed.

## 8. Human Review and Approval

AI-generated suggestions must not automatically resolve issues.

Proposed suggestion lifecycle:

```mermaid
stateDiagram-v2
    [*] --> PENDING
    PENDING --> ACCEPTED
    PENDING --> REJECTED
    ACCEPTED --> [*]
    REJECTED --> [*]
```

The support agent can:

- Review the generated suggestion.
- Accept the suggestion.
- Reject the suggestion.
- Provide feedback.
- Manually update the issue resolution.

Only an authorized user should be able to change the issue's resolution status.

## 9. Error Handling and Fallbacks

| Scenario | Expected behaviour |
|---|---|
| AI provider unavailable | Display a temporary AI service error |
| Provider timeout | Stop waiting after the configured timeout |
| Rate limit reached | Handle the rate-limit response and retry only when appropriate |
| Invalid model output | Reject or safely handle the response |
| No relevant knowledge found | Inform the agent that supporting knowledge was not found |
| Embedding generation fails | Do not store an invalid embedding |
| Document extraction fails | Mark processing as failed and report the reason |
| Empty issue description | Request sufficient issue information before analysis |

AI features should not prevent users from manually creating, updating, and managing issues.

## 10. AI Security Considerations

The AI subsystem must consider:

- Tenant isolation during every retrieval operation.
- Protection of provider API credentials.
- Prompt injection from customer input and uploaded documents.
- Sensitive information included in prompts.
- Validation of model-generated content.
- Restrictions on AI-triggered actions.
- Rate limiting and cost control.
- Logging without unnecessarily exposing sensitive content.

The AI model must never be treated as an authorization mechanism.

## 11. Performance and Scalability

Potential improvements include:

- Asynchronous document processing.
- Background embedding generation.
- Caching frequently requested information where safe.
- Limiting the number of retrieved chunks.
- Database indexing for vector search.
- Provider request timeouts.
- Retry policies for transient failures.
- Monitoring AI usage and provider costs.

For the MVP, AI operations may begin with a simpler request-processing approach. A background job system can be introduced when processing time or reliability requirements justify it.

## 12. Testing Strategy

| Test Area | Example |
|---|---|
| Classification | Verify that an authentication issue receives an appropriate category |
| Embeddings | Confirm that valid text produces an embedding |
| Similarity search | Verify that related issues appear among search results |
| Tenant isolation | Ensure knowledge from another organization is never retrieved |
| Chunking | Verify that long documents are divided correctly |
| RAG retrieval | Check whether relevant knowledge chunks are returned |
| Response validation | Reject malformed AI responses |
| Human review | Verify that suggestions require an authorized human decision |
| Provider failure | Verify that the application handles timeouts and unavailable services |

## 13. Open Technical Decisions

The following decisions remain to be finalized during implementation:

1. AI provider and model.
2. Embedding provider and model.
3. Vector dimensions.
4. Chunk size and overlap.
5. Similarity metric and thresholds.
6. Number of knowledge chunks retrieved.
7. Supported document formats.
8. Background processing technology.
9. AI usage limits and cost controls.
10. Retention policy for AI prompts and outputs.

## 14. Conclusion

The AI subsystem is a supporting component of ResolveFlow rather than an autonomous decision-maker.

By combining issue classification, similarity detection, semantic retrieval, and RAG-based resolution suggestions, ResolveFlow aims to reduce repetitive support work while keeping organizational knowledge and human review central to the workflow.