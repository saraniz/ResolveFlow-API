import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateApiKeyDto } from './dto/create-api-key.dto.js';

// crypto is a Node.js built-in module — no installation required.
// randomBytes generates cryptographically strong random data.
// createHash creates a hash (SHA-256) of the API key for secure storage.
import { randomBytes, createHash } from 'node:crypto';

@Injectable()
export class ApiKeysService {
  constructor(private readonly prisma: PrismaService) {}

  // Generate a new API key for an organization.
  // 1. Generate a random 32-byte secret (hex encoded).
  // 2. Prefix it with "rf_live_" so it is recognizable.
  // 3. Hash the full key with SHA-256 — we store ONLY the hash, never the plaintext key.
  // 4. Save metadata (name, prefix, hash, expiration) to the database.
  // 5. Return the plaintext key ONCE — after this it cannot be retrieved again.
  async createApiKey(
    organizationId: string,
    userId: string,
    dto: CreateApiKeyDto,
  ) {
    // 1. Generate a cryptographically secure random secret.
    // randomBytes(32) produces 32 random bytes; .toString('hex') makes it a 64-char hex string.
    const randomSecret = randomBytes(32).toString('hex');

    // 2. Build the full API key with a recognizable prefix.
    // Example: rf_live_a1b2c3d4e5f6...
    const apiKey = `rf_live_${randomSecret}`;

    // 3. Hash the full key using SHA-256.
    // We store keyHash in the database, not apiKey.
    // If the database is compromised, the attacker cannot use the hash as the key.
    const keyHash = createHash('sha256').update(apiKey).digest('hex');

    // 4. Save the API key record.
    // keyPrefix is the first 16 characters of the key — safe to display in lists.
    // expiresAt is parsed from the ISO date string, or null if not provided.
    const savedKey = await this.prisma.apiKey.create({
      data: {
        name: dto.name,
        organizationId,
        createdById: userId,
        keyPrefix: apiKey.slice(0, 16),
        keyHash,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
      },
      // Select only safe fields to return — never include keyHash.
      select: {
        id: true,
        name: true,
        keyPrefix: true,
        expiresAt: true,
        createdAt: true,
        revokedAt: true,
        lastUsedAt: true,
      },
    });

    // 5. Return the plaintext key immediately so the user can copy it.
    // After this response, the original key is unrecoverable from the database.
    return {
      message: 'API key created successfully',
      apiKey,
      details: savedKey,
    };
  }

  // List all API keys for an organization.
  // Uses select to exclude keyHash (never expose the hash or plaintext key).
  async listApiKeys(organizationId: string) {
    return this.prisma.apiKey.findMany({
      where: { organizationId },
      select: {
        id: true,
        name: true,
        keyPrefix: true,
        createdAt: true,
        expiresAt: true,
        lastUsedAt: true,
        revokedAt: true,
        createdBy: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Revoke (soft-delete) an API key.
  // Sets revokedAt to now instead of deleting the record, preserving history.
  async revokeApiKey(organizationId: string, keyId: string) {
    // Verify the key exists and belongs to this organization.
    const existingKey = await this.prisma.apiKey.findFirst({
      where: { id: keyId, organizationId },
    });

    if (!existingKey) {
      throw new NotFoundException('API key not found');
    }

    // Reject if already revoked.
    if (existingKey.revokedAt !== null) {
      throw new ForbiddenException('API key is already revoked');
    }

    // Soft revoke: set revokedAt to current timestamp.
    return this.prisma.apiKey.update({
      where: { id: keyId },
      data: { revokedAt: new Date() },
      select: {
        id: true,
        name: true,
        keyPrefix: true,
        revokedAt: true,
      },
    });
  }

  // Validate an API key by hashing the supplied value and looking it up.
  // Used by the ApiKeyGuard to authenticate external requests.
  // Returns the key record with its organization, or null if invalid.
  async validateApiKey(apiKey: string) {
    // Hash the supplied key using the same SHA-256 algorithm.
    const keyHash = createHash('sha256').update(apiKey).digest('hex');

    // Find the key by its hash.
    const storedKey = await this.prisma.apiKey.findUnique({
      where: { keyHash },
      include: {
        organization: {
          select: {
            id: true,
            orgName: true,
            isActive: true,
          },
        },
      },
    });

    if (!storedKey) {
      return null; // Invalid key
    }

    // Check revocation.
    if (storedKey.revokedAt !== null) {
      return null; // Revoked key
    }

    // Check expiration.
    if (
      storedKey.expiresAt !== null &&
      new Date(storedKey.expiresAt) < new Date()
    ) {
      return null; // Expired key
    }

    return storedKey;
  }

  // Update lastUsedAt for a key after a successful authentication.
  async touchLastUsed(keyId: string) {
    await this.prisma.apiKey.update({
      where: { id: keyId },
      data: { lastUsedAt: new Date() },
    });
  }
}
