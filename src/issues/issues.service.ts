import {
  Injectable,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateIssueDto } from './dto/create-issue.dto.js';
import { UpdateIssueDto } from './dto/update-issue.dto.js';
import { UpdateIssueStatusDto } from './dto/update-issue-status.dto.js';
import { UpdateIssuePriorityDto } from './dto/update-issue-priority.dto.js';
import { AssignIssueDto } from './dto/assign-issue.dto.js';
import { CreateCommentDto } from './dto/create-comment.dto.js';
import {
  IssueStatus,
  IssuePriority,
  MembershipRole,
} from '@prisma/client';

// Roles allowed to perform agent-level operations on issues.
// Only these roles can update details, assign, change status, or change priority.
const AGENT_ROLES: MembershipRole[] = [
  MembershipRole.OWNER,
  MembershipRole.ADMIN,
  MembershipRole.SUPPORT_AGENT,
];

// Roles allowed to assign an issue to another user (not just themselves).
const CAN_ASSIGN_TO_OTHERS: MembershipRole[] = [
  MembershipRole.OWNER,
  MembershipRole.ADMIN,
];

// Selects only basic, non-sensitive user fields for embedding in issue responses.
// passwordHash is intentionally excluded.
const userBasicSelect = {
  id: true,
  fullName: true,
  email: true,
} as const;

@Injectable()
export class IssuesService {
  constructor(private readonly prisma: PrismaService) {}

  // Verifies the authenticated user is a member of the given organization.
  // Returns the membership record (including role) so callers can authorize.
  // Throws Forbidden if no membership exists (tenant isolation).
  async getRequesterMembership(
    organizationId: string,
    userId: string,
  ) {
    const membership = await this.prisma.membership.findFirst({
      where: { userId, orgId: organizationId },
    });

    if (!membership) {
      throw new ForbiddenException(
        'You are not a member of this organization',
      );
    }

    return membership;
  }

  // CREATE issue (POST /organizations/:organizationId/issues)
  // 1. Verify the user belongs to the organization.
  // 2. Create the issue and an activity record in a single transaction so both
  //    succeed or neither is committed.
  // 3. Return the created issue.
  // userId comes from the JWT (trusted), never from the request body.
  async createIssue(
    userId: string,
    organizationId: string,
    dto: CreateIssueDto,
  ) {
    // 1. Confirm membership before creating anything in this org.
    await this.getRequesterMembership(organizationId, userId);

    // 2. Create issue + activity together. $transaction rolls back both if either fails.
    const issue = await this.prisma.$transaction(async (tx) => {
      const createdIssue = await tx.issue.create({
        data: {
          title: dto.title,
          description: dto.description,
          priority: dto.priority,
          // organizationId and createdById come from trusted context, not the client.
          organizationId,
          createdById: userId,
        },
        include: {
          createdBy: { select: userBasicSelect },
          assignedTo: { select: userBasicSelect },
        },
      });

      // Record the creation as an audit activity.
      await tx.issueActivity.create({
        data: {
          issueId: createdIssue.id,
          userId,
          action: 'CREATED',
          newValue: 'OPEN',
        },
      });

      return createdIssue;
    });

    return {
      message: 'Issue created successfully',
      issue,
    };
  }

  // LIST issues (GET /organizations/:organizationId/issues)
  // - Verify the user belongs to the organization.
  // - Return only issues belonging to that organization.
  // - Include creator and assignee basic details.
  // - Support optional status and priority filters.
  // - CUSTOMER sees only issues they created (role-based filter applied here).
  async listIssues(
    organizationId: string,
    userId: string,
    role: MembershipRole,
    status?: IssueStatus,
    priority?: IssuePriority,
  ) {
    // 1. Confirm membership (tenant boundary).
    await this.getRequesterMembership(organizationId, userId);

    // 2. Build the where clause. Every query filters by organizationId so
    //    users can never see issues from another organization.
    const where: Record<string, unknown> = { organizationId };

    // Optional exact-match filters from query params.
    if (status) {
      where.status = status;
    }
    if (priority) {
      where.priority = priority;
    }

    // 3. Customer visibility rule: a CUSTOMER may only see issues they created.
    if (role === MembershipRole.CUSTOMER) {
      where.createdById = userId;
    }

    // 4. findMany returns all matching issues with related user details.
    const issues = await this.prisma.issue.findMany({
      where,
      include: {
        createdBy: { select: userBasicSelect },
        assignedTo: { select: userBasicSelect },
      },
      orderBy: { createdAt: 'desc' },
    });

    return issues;
  }

  // GET ONE issue (GET /organizations/:organizationId/issues/:issueId)
  // - Check organization membership.
  // - Find the issue using BOTH its ID and organization ID (never ID alone).
  // - Include creator, assignee, comments, and activity history.
  // - Apply the same customer visibility rule as listing.
  async getIssue(
    organizationId: string,
    issueId: string,
    userId: string,
    role: MembershipRole,
  ) {
    // 1. Confirm membership.
    await this.getRequesterMembership(organizationId, userId);

    // 2. Build where with both id and organizationId for tenant isolation.
    // findFirst (not findUnique) is used because there is no composite unique
    // constraint on (id, organizationId); findFirst accepts any where fields.
    const where: Record<string, unknown> = {
      id: issueId,
      organizationId,
    };

    // Customer may only retrieve issues they created.
    if (role === MembershipRole.CUSTOMER) {
      where.createdById = userId;
    }

    // 3. findFirst returns null when no matching issue exists in this org,
    //    which prevents leaking whether an issue exists in another org.
    const issue = await this.prisma.issue.findFirst({
      where,
      include: {
        createdBy: { select: userBasicSelect },
        assignedTo: { select: userBasicSelect },
        // Include comments with their author details.
        comments: {
          include: {
            user: { select: userBasicSelect },
          },
          orderBy: { createdAt: 'asc' },
        },
        // Include activity history (audit trail).
        activities: {
          include: {
            user: { select: userBasicSelect },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!issue) {
      throw new NotFoundException('Issue not found');
    }

    return issue;
  }

  // UPDATE issue details (PATCH /organizations/:organizationId/issues/:issueId)
  // - Only OWNER, ADMIN, SUPPORT_AGENT can update (checked by roles guard;
  //   role is double-checked here for defense in depth).
  // - Check that the issue belongs to the organization.
  // - Update title and/or description. updatedAt updates automatically via Prisma.
  async updateIssue(
    organizationId: string,
    issueId: string,
    requesterId: string,
    role: MembershipRole,
    dto: UpdateIssueDto,
  ) {
    // 1. Role check: only agent-level roles may edit issue details.
    if (!AGENT_ROLES.includes(role)) {
      throw new ForbiddenException(
        'Only OWNER, ADMIN, or SUPPORT_AGENT can update issue details',
      );
    }

    // 2. Confirm membership.
    await this.getRequesterMembership(organizationId, requesterId);

    // 3. Verify the issue exists and belongs to this organization.
    const existing = await this.prisma.issue.findUnique({
      where: { id: issueId, organizationId },
    });

    if (!existing) {
      throw new NotFoundException('Issue not found');
    }

    // 4. Update only the fields provided. Prisma's @updatedAt handles updatedAt automatically.
    const data: Record<string, unknown> = {};
    if (dto.title !== undefined) {
      data.title = dto.title;
    }
    if (dto.description !== undefined) {
      data.description = dto.description;
    }

    return this.prisma.issue.update({
      where: { id: issueId },
      data,
      include: {
        createdBy: { select: userBasicSelect },
        assignedTo: { select: userBasicSelect },
      },
    });
  }

  // ASSIGN issue (PATCH /organizations/:organizationId/issues/:issueId/assign)
  // 1. Only OWNER and ADMIN can assign to another user.
  // 2. SUPPORT_AGENT can assign to themselves (self-assignment).
  // 3. Verify the issue belongs to the organization.
  // 4. Verify the assigned user belongs to the same organization.
  // 5. The assigned user must have OWNER, ADMIN, or SUPPORT_AGENT membership.
  // 6. Record an ASSIGNED activity.
  async assignIssue(
    organizationId: string,
    issueId: string,
    requesterId: string,
    role: MembershipRole,
    dto: AssignIssueDto,
  ) {
    // 1. Permission: OWNER/ADMIN can assign anyone; SUPPORT_AGENT only themselves.
    const canAssignToOthers = CAN_ASSIGN_TO_OTHERS.includes(role);
    const isSelfAssign = dto.assignedToId === requesterId;

    if (!canAssignToOthers && !isSelfAssign) {
      throw new ForbiddenException(
        'Only OWNER or ADMIN can assign issues to other users',
      );
    }

    // 2. Confirm membership.
    await this.getRequesterMembership(organizationId, requesterId);

    // 3. Verify the issue belongs to this organization.
    const existing = await this.prisma.issue.findUnique({
      where: { id: issueId, organizationId },
    });

    if (!existing) {
      throw new NotFoundException('Issue not found');
    }

    // 4. Verify the target user is a member of this organization.
    const targetMembership = await this.prisma.membership.findFirst({
      where: { userId: dto.assignedToId, orgId: organizationId },
    });

    if (!targetMembership) {
      throw new ForbiddenException(
        'The assigned user is not a member of this organization',
      );
    }

    // 5. The assigned user must be an agent-level role.
    if (!AGENT_ROLES.includes(targetMembership.role)) {
      throw new ForbiddenException(
        'The assigned user must be OWNER, ADMIN, or SUPPORT_AGENT',
      );
    }

    // 6. Update assignee and record the change in one transaction.
    const issue = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.issue.update({
        where: { id: issueId },
        data: { assignedToId: dto.assignedToId },
        include: {
          createdBy: { select: userBasicSelect },
          assignedTo: { select: userBasicSelect },
        },
      });

      await tx.issueActivity.create({
        data: {
          issueId: updated.id,
          userId: requesterId,
          action: 'ASSIGNED',
          oldValue: existing.assignedToId ?? null,
          newValue: dto.assignedToId,
        },
      });

      return updated;
    });

    return {
      message: 'Issue assigned successfully',
      issue,
    };
  }

  // UPDATE issue status (PATCH /organizations/:organizationId/issues/:issueId/status)
  // - OWNER, ADMIN, SUPPORT_AGENT can update status.
  // - Verify organization membership and issue ownership by org.
  // - Retrieve existing issue to capture the old status.
  // - Update status and record STATUS_CHANGED activity with old/new values.
  async updateIssueStatus(
    organizationId: string,
    issueId: string,
    requesterId: string,
    role: MembershipRole,
    dto: UpdateIssueStatusDto,
  ) {
    // 1. Role check.
    if (!AGENT_ROLES.includes(role)) {
      throw new ForbiddenException(
        'Only OWNER, ADMIN, or SUPPORT_AGENT can change issue status',
      );
    }

    // 2. Confirm membership.
    await this.getRequesterMembership(organizationId, requesterId);

    // 3. Retrieve existing issue in this org (captures old status).
    const existing = await this.prisma.issue.findUnique({
      where: { id: issueId, organizationId },
    });

    if (!existing) {
      throw new NotFoundException('Issue not found');
    }

    // 4. Update status and record activity together.
    const issue = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.issue.update({
        where: { id: issueId },
        data: { status: dto.status },
        include: {
          createdBy: { select: userBasicSelect },
          assignedTo: { select: userBasicSelect },
        },
      });

      await tx.issueActivity.create({
        data: {
          issueId: updated.id,
          userId: requesterId,
          action: 'STATUS_CHANGED',
          oldValue: existing.status,
          newValue: dto.status,
        },
      });

      return updated;
    });

    return {
      message: 'Issue status updated successfully',
      issue,
    };
  }

  // UPDATE issue priority (PATCH /organizations/:organizationId/issues/:issueId/priority)
  // - OWNER, ADMIN, SUPPORT_AGENT can update priority.
  // - Accept LOW, MEDIUM, HIGH, URGENT (validated by DTO enum).
  // - Check organization isolation and record old/new priority.
  async updateIssuePriority(
    organizationId: string,
    issueId: string,
    requesterId: string,
    role: MembershipRole,
    dto: UpdateIssuePriorityDto,
  ) {
    // 1. Role check.
    if (!AGENT_ROLES.includes(role)) {
      throw new ForbiddenException(
        'Only OWNER, ADMIN, or SUPPORT_AGENT can change issue priority',
      );
    }

    // 2. Confirm membership.
    await this.getRequesterMembership(organizationId, requesterId);

    // 3. Retrieve existing issue in this org (captures old priority).
    const existing = await this.prisma.issue.findUnique({
      where: { id: issueId, organizationId },
    });

    if (!existing) {
      throw new NotFoundException('Issue not found');
    }

    // 4. Update priority and record activity together.
    const issue = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.issue.update({
        where: { id: issueId },
        data: { priority: dto.priority },
        include: {
          createdBy: { select: userBasicSelect },
          assignedTo: { select: userBasicSelect },
        },
      });

      await tx.issueActivity.create({
        data: {
          issueId: updated.id,
          userId: requesterId,
          action: 'PRIORITY_CHANGED',
          oldValue: existing.priority,
          newValue: dto.priority,
        },
      });

      return updated;
    });

    return {
      message: 'Issue priority updated successfully',
      issue,
    };
  }

  // ADD COMMENT (POST /organizations/:organizationId/issues/:issueId/comments)
  // - All organization members can comment on issues they are allowed to view.
  // - Verify issue ownership by organization.
  // - Get userId from the JWT (trusted context).
  // - Customer can only comment on issues they created.
  // - Create an IssueComment record and return it with author details.
  async addComment(
    organizationId: string,
    issueId: string,
    userId: string,
    role: MembershipRole,
    dto: CreateCommentDto,
  ) {
    // 1. Confirm membership.
    await this.getRequesterMembership(organizationId, userId);

    // 2. Verify the issue exists and belongs to this organization.
    const existing = await this.prisma.issue.findUnique({
      where: { id: issueId, organizationId },
    });

    if (!existing) {
      throw new NotFoundException('Issue not found');
    }

    // 3. Customer visibility rule: a CUSTOMER may only comment on their own issues.
    if (role === MembershipRole.CUSTOMER && existing.createdById !== userId) {
      throw new ForbiddenException(
        'You can only comment on issues you created',
      );
    }

    // 4. Create the comment. The userId comes from the JWT (trusted), not the body.
    const comment = await this.prisma.issueComment.create({
      data: {
        content: dto.content,
        issueId,
        userId,
      },
      include: {
        user: { select: userBasicSelect },
      },
    });

    return {
      message: 'Comment added successfully',
      comment,
    };
  }
}
