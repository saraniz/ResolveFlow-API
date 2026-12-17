import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

// crypto is a Node.js built-in module — no installation required.
// createHash generates a SHA-256 hash of the supplied API key.
import { createHash } from 'node:crypto';
import { Request } from 'express';

// Extend Express Request so TypeScript knows about the fields we attach.
// After the ApiKeyGuard runs, req.organizationId and req.apiKeyId are available
// to downstream controllers/services for external issue submission.
interface ApiKeyRequest extends Request {
  user?: { id: string };
  apiKey?: {
    id: string;
    organizationId: string;
    createdById: string;
    name: string;
  };
}

// ApiKeyGuard authenticates external API requests using an organization API key.
// It is different from JwtAuthGuard:
//   - JwtAuthGuard authenticates a human user (session-based).
//   - ApiKeyGuard authenticates an external integration (key-based).
//
// Flow:
//   1. Read the Authorization header.
//   2. Extract the Bearer token (the API key).
//   3. SHA-256 hash the supplied key.
//   4. Look up the hash in the ApiKey table.
//   5. Reject if missing, revoked, or expired.
//   6. Attach organizationId and apiKeyId to the request.
//   7. Update lastUsedAt.
//   8. Allow the request to proceed.
@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<ApiKeyRequest>();

    // 1. Read the Authorization header.
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('API key is required');
    }

    // 2. Extract the Bearer API key (everything after "Bearer ").
    const apiKey = authHeader.slice(7).trim();

    if (!apiKey) {
      throw new UnauthorizedException('API key is required');
    }

    // 3. Hash the supplied key using SHA-256 (same algorithm used at creation).
    const keyHash = createHash('sha256').update(apiKey).digest('hex');

    // 4. Look up the key by its hash, including the organization.
    const storedKey = await this.prisma.apiKey.findUnique({
      where: { keyHash },
      include: {
        organization: {
          select: {
            id: true,
            isActive: true,
          },
        },
      },
    });

    // 5a. Reject if no matching key exists (invalid key).
    if (!storedKey) {
      throw new UnauthorizedException('Invalid API key');
    }

    // 5b. Reject if the key has been revoked.
    if (storedKey.revokedAt !== null) {
      throw new UnauthorizedException('API key has been revoked');
    }

    // 5c. Reject if the key has expired.
    if (
      storedKey.expiresAt !== null &&
      new Date(storedKey.expiresAt) < new Date()
    ) {
      throw new UnauthorizedException('API key has expired');
    }

    // 5d. Reject if the organization is inactive.
    if (storedKey.organization.isActive === false) {
      throw new UnauthorizedException('Organization is not active');
    }

    // 6. Attach organization and key info to the request for downstream use.
    request.apiKey = {
      id: storedKey.id,
      organizationId: storedKey.organizationId,
      createdById: storedKey.createdById,
      name: storedKey.name,
    };

    // 7. Update lastUsedAt so we know when the key was last used.
    // We fire-and-forget this update — it should not block the request.
    this.prisma.apiKey
      .update({
        where: { id: storedKey.id },
        data: { lastUsedAt: new Date() },
      })
      .catch(() => {
        // Ignore errors — updating lastUsedAt should not fail the request.
      });

    // 8. Allow the request to continue.
    return true;
  }
}
