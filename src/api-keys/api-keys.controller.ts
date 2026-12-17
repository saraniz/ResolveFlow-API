import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Param,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';

import { ApiKeysService } from './api-keys.service.js';
import { CreateApiKeyDto } from './dto/create-api-key.dto.js';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import {
  OrganizationMembershipGuard,
} from '../common/guards/organization-membership.guard.js';
import {
  OrganizationRolesGuard,
} from '../common/guards/organization-roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { MembershipRole } from '@prisma/client';

// Extend Express Request so TypeScript knows about req.user and req.membership.
interface ApiKeyRequest extends Request {
  user: { id: string };
  membership?: {
    id: string;
    userId: string;
    orgId: string;
    role: MembershipRole;
  };
}

// All API key routes are nested under an organization:
//   /api/v1/organizations/:organizationId/api-keys
// The :organizationId param comes from the URL, enforcing tenant isolation.
@Controller('organizations/:organizationId/api-keys')
@UseGuards(
  JwtAuthGuard,           // 1. Authenticate the user via JWT
  OrganizationMembershipGuard, // 2. Verify user belongs to the org
  OrganizationRolesGuard,   // 3. Check role-based permissions
)
export class ApiKeysController {
  constructor(
    private readonly apiKeysService: ApiKeysService,
  ) {}

  // POST /organizations/:organizationId/api-keys — generate a new API key.
  // Only OWNER and ADMIN can create keys (enforced by @Roles + OrganizationRolesGuard).
  @Post()
  @Roles(MembershipRole.OWNER, MembershipRole.ADMIN)
  async createApiKey(
    @Param('organizationId') organizationId: string,
    @Body() dto: CreateApiKeyDto,
    @Req() req: ApiKeyRequest,
  ) {
    // userId comes from the verified JWT, never from the request body.
    const userId = req.user.id;

    return this.apiKeysService.createApiKey(organizationId, userId, dto);
  }

  // GET /organizations/:organizationId/api-keys — list API keys for an organization.
  // Only OWNER and ADMIN can list keys.
  // Never returns keyHash or the plaintext key.
  @Get()
  @Roles(MembershipRole.OWNER, MembershipRole.ADMIN)
  async listApiKeys(
    @Param('organizationId') organizationId: string,
  ) {
    return this.apiKeysService.listApiKeys(organizationId);
  }

  // DELETE /organizations/:organizationId/api-keys/:keyId — revoke an API key.
  // Only OWNER and ADMIN can revoke keys.
  // Performs a soft revocation (sets revokedAt), not a hard delete.
  @Delete(':keyId')
  @Roles(MembershipRole.OWNER, MembershipRole.ADMIN)
  async revokeApiKey(
    @Param('organizationId') organizationId: string,
    @Param('keyId') keyId: string,
  ) {
    return this.apiKeysService.revokeApiKey(organizationId, keyId);
  }
}
