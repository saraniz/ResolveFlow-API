import {
  Controller,
  Post,
  Body,
  UseGuards,
  Req,
} from '@nestjs/common';
import { Request } from 'express';

import { IntegrationsService } from './integrations.service.js';
import { ExternalCreateIssueDto } from '../api-keys/dto/external-create-issue.dto.js';

import { ApiKeyGuard } from '../api-keys/guards/api-key.guard.js';

// Extend Express Request so TypeScript knows about req.apiKey (attached by ApiKeyGuard).
interface IntegrationRequest extends Request {
  apiKey?: {
    id: string;
    organizationId: string;
    createdById: string;
    name: string;
  };
}

// Integration endpoints are NOT under /organizations/:organizationId —
// the organization is identified from the API key in the Authorization header.
// This is intentional: external applications should not supply organizationId.
@Controller('integrations')
@UseGuards(ApiKeyGuard) // Authenticate via API key, not JWT
export class IntegrationsController {
  constructor(
    private readonly integrationsService: IntegrationsService,
  ) {}

  // POST /integrations/issues — create an issue from an external application.
  // Authentication: API key in Authorization header (Bearer rf_live_...).
  // The organization is identified from the API key, not the request body.
  @Post('issues')
  async createExternalIssue(
    @Req() req: IntegrationRequest,
    @Body() dto: ExternalCreateIssueDto,
  ) {
    // organizationId and createdById come from the authenticated API key
    // (attached by ApiKeyGuard), never from the request body.
    const organizationId = req.apiKey!.organizationId;
    const createdById = req.apiKey!.createdById;

    return this.integrationsService.createExternalIssue(
      organizationId,
      createdById,
      dto,
    );
  }
}
