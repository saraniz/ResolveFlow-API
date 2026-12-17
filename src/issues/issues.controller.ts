import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import {
  OrganizationMembershipGuard,
} from '../common/guards/organization-membership.guard.js';
import {
  OrganizationRolesGuard,
} from '../common/guards/organization-roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { IssuesService } from './issues.service.js';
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

// Extend Express Request so TypeScript knows about req.user and req.membership.
// Passport attaches the authenticated user to req.user (set by JwtAuthGuard).
// OrganizationMembershipGuard attaches req.membership (with role) and req.organization.
interface IssueRequest extends Request {
  user: { id: string };
  membership?: {
    id: string;
    userId: string;
    orgId: string;
    role: MembershipRole;
  };
}

// All issue routes are nested under an organization:
//   /api/v1/organizations/:organizationId/issues
// The :organizationId param comes from the URL, never the body, which
// enforces tenant isolation at the route level.
@Controller('organizations/:organizationId/issues')
export class IssuesController {
  constructor(
    private readonly issuesService: IssuesService,
  ) {}

  // Helper to read the authenticated user's id from the verified JWT.
  // This is the trusted source of who is making the request.
  private getUserId(req: IssueRequest): string {
    return req.user.id;
  }

  // POST /organizations/:organizationId/issues — create a new issue.
  // Guards: JWT (auth) + membership (tenant). All members may create issues.
  @Post()
  @UseGuards(JwtAuthGuard, OrganizationMembershipGuard)
  async createIssue(
    @Req() req: IssueRequest,
    @Param('organizationId') organizationId: string,
    @Body() dto: CreateIssueDto,
  ) {
    const userId = this.getUserId(req);

    return this.issuesService.createIssue(userId, organizationId, dto);
  }

  // GET /organizations/:organizationId/issues — list issues for an organization.
  // Query params: ?status=OPEN&priority=HIGH (optional filters).
  // Guards: JWT + membership. CUSTOMER sees only their own issues (service filter).
  @Get()
  @UseGuards(JwtAuthGuard, OrganizationMembershipGuard)
  async listIssues(
    @Req() req: IssueRequest,
    @Param('organizationId') organizationId: string,
    @Query('status') status?: IssueStatus,
    @Query('priority') priority?: IssuePriority,
  ) {
    const userId = this.getUserId(req);
    const role = req.membership?.role as MembershipRole;

    return this.issuesService.listIssues(
      organizationId,
      userId,
      role,
      status,
      priority,
    );
  }

  // GET /organizations/:organizationId/issues/:issueId — get one issue with details.
  // Guards: JWT + membership. Service filters by id + organizationId for tenant safety.
  @Get(':issueId')
  @UseGuards(JwtAuthGuard, OrganizationMembershipGuard)
  async getIssue(
    @Req() req: IssueRequest,
    @Param('organizationId') organizationId: string,
    @Param('issueId') issueId: string,
  ) {
    const userId = this.getUserId(req);
    const role = req.membership?.role as MembershipRole;

    return this.issuesService.getIssue(
      organizationId,
      issueId,
      userId,
      role,
    );
  }

  // PATCH /organizations/:organizationId/issues/:issueId — update title/description.
  // Guards: JWT + membership + roles. Only OWNER/ADMIN/SUPPORT_AGENT may edit.
  @Patch(':issueId')
  @UseGuards(
    JwtAuthGuard,
    OrganizationMembershipGuard,
    OrganizationRolesGuard,
  )
  @Roles(MembershipRole.OWNER, MembershipRole.ADMIN, MembershipRole.SUPPORT_AGENT)
  async updateIssue(
    @Req() req: IssueRequest,
    @Param('organizationId') organizationId: string,
    @Param('issueId') issueId: string,
    @Body() dto: UpdateIssueDto,
  ) {
    const requesterId = this.getUserId(req);
    const role = req.membership?.role as MembershipRole;

    return this.issuesService.updateIssue(
      organizationId,
      issueId,
      requesterId,
      role,
      dto,
    );
  }

  // PATCH /organizations/:organizationId/issues/:issueId/assign — assign an agent.
  // Guards: JWT + membership + roles. OWNER/ADMIN assign anyone; SUPPORT_AGENT self only
  // (enforced in the service by comparing assignedToId to requesterId).
  @Patch(':issueId/assign')
  @UseGuards(
    JwtAuthGuard,
    OrganizationMembershipGuard,
    OrganizationRolesGuard,
  )
  @Roles(
    MembershipRole.OWNER,
    MembershipRole.ADMIN,
    MembershipRole.SUPPORT_AGENT,
  )
  async assignIssue(
    @Req() req: IssueRequest,
    @Param('organizationId') organizationId: string,
    @Param('issueId') issueId: string,
    @Body() dto: AssignIssueDto,
  ) {
    const requesterId = this.getUserId(req);
    const role = req.membership?.role as MembershipRole;

    return this.issuesService.assignIssue(
      organizationId,
      issueId,
      requesterId,
      role,
      dto,
    );
  }

  // PATCH /organizations/:organizationId/issues/:issueId/status — change status.
  // Guards: JWT + membership + roles. Only OWNER/ADMIN/SUPPORT_AGENT.
  @Patch(':issueId/status')
  @UseGuards(
    JwtAuthGuard,
    OrganizationMembershipGuard,
    OrganizationRolesGuard,
  )
  @Roles(MembershipRole.OWNER, MembershipRole.ADMIN, MembershipRole.SUPPORT_AGENT)
  async updateIssueStatus(
    @Req() req: IssueRequest,
    @Param('organizationId') organizationId: string,
    @Param('issueId') issueId: string,
    @Body() dto: UpdateIssueStatusDto,
  ) {
    const requesterId = this.getUserId(req);
    const role = req.membership?.role as MembershipRole;

    return this.issuesService.updateIssueStatus(
      organizationId,
      issueId,
      requesterId,
      role,
      dto,
    );
  }

  // PATCH /organizations/:organizationId/issues/:issueId/priority — change priority.
  // Guards: JWT + membership + roles. Only OWNER/ADMIN/SUPPORT_AGENT.
  @Patch(':issueId/priority')
  @UseGuards(
    JwtAuthGuard,
    OrganizationMembershipGuard,
    OrganizationRolesGuard,
  )
  @Roles(MembershipRole.OWNER, MembershipRole.ADMIN, MembershipRole.SUPPORT_AGENT)
  async updateIssuePriority(
    @Req() req: IssueRequest,
    @Param('organizationId') organizationId: string,
    @Param('issueId') issueId: string,
    @Body() dto: UpdateIssuePriorityDto,
  ) {
    const requesterId = this.getUserId(req);
    const role = req.membership?.role as MembershipRole;

    return this.issuesService.updateIssuePriority(
      organizationId,
      issueId,
      requesterId,
      role,
      dto,
    );
  }

  // POST /organizations/:organizationId/issues/:issueId/comments — add a comment.
  // Guards: JWT + membership. All members can comment on issues they may view.
  @Post(':issueId/comments')
  @UseGuards(JwtAuthGuard, OrganizationMembershipGuard)
  async addComment(
    @Req() req: IssueRequest,
    @Param('organizationId') organizationId: string,
    @Param('issueId') issueId: string,
    @Body() dto: CreateCommentDto,
  ) {
    const userId = this.getUserId(req);
    const role = req.membership?.role as MembershipRole;

    return this.issuesService.addComment(
      organizationId,
      issueId,
      userId,
      role,
      dto,
    );
  }
}
