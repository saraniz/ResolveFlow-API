import {
  Injectable,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { ExternalCreateIssueDto } from '../api-keys/dto/external-create-issue.dto.js';
import { IssueSource } from '@prisma/client';

// Selects only basic, non-sensitive user fields for embedding in issue responses.
const userBasicSelect = {
  id: true,
  fullName: true,
  email: true,
} as const;

@Injectable()
export class IntegrationsService {
  constructor(private readonly prisma: PrismaService) {}

  // Create an issue through the external integration endpoint.
  // 1. The organization is identified from the authenticated API key (not the body).
  // 2. createdById is the API key creator (the integration owner), not the actual reporter.
  // 3. The actual reporter's name/email are stored in reporterName/reporterEmail.
  // 4. source is set to API to distinguish from portal submissions.
  // 5. Issue and activity are created in a transaction — both succeed or neither.
  async createExternalIssue(
    organizationId: string,
    createdById: string,
    dto: ExternalCreateIssueDto,
  ) {
    // Create the issue and activity together in a transaction.
    const issue = await this.prisma.$transaction(async (tx) => {
      const createdIssue = await tx.issue.create({
        data: {
          title: dto.title,
          description: dto.description,
          priority: dto.priority,
          // organizationId and createdById come from the authenticated API key,
          // never from the request body — this prevents an external app from
          // creating issues in another organization.
          organizationId,
          createdById,
          // Mark this as an API-created issue.
          source: IssueSource.API,
          // Store the actual reporter's details from the external application.
          reporterName: dto.reporterName ?? null,
          reporterEmail: dto.reporterEmail ?? null,
        },
        include: {
          createdBy: { select: userBasicSelect },
          assignedTo: { select: userBasicSelect },
        },
      });

      // Record an audit activity indicating the issue came via API.
      await tx.issueActivity.create({
        data: {
          issueId: createdIssue.id,
          userId: createdById,
          action: 'CREATED_VIA_API',
          newValue: 'OPEN',
        },
      });

      return createdIssue;
    });

    return {
      message: 'Issue created successfully via API',
      issueId: issue.id,
      issue,
    };
  }
}
