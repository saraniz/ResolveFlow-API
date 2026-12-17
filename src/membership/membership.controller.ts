import {
    Controller,
    Get,
    Post,
    Patch,
    Delete,
    Body,
    UseGuards,
    Req,
    Param,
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
import { MembershipService } from './membership.service.js';
import { AddMemberDto } from './dto/add-member.dto.js';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto.js';
import { MembershipRole } from '@prisma/client';

// Extend Express Request so TypeScript knows about req.user, req.params and
// req.membership. Passport attaches the authenticated user to req.user.
interface MembershipRequest extends Request {
    user: { id: string };
    membership?: {
        id: string;
        userId: string;
        orgId: string;
        role: MembershipRole;
    };
}

// @Controller('organizations/:organizationId/members') registers all routes
// under the nested members path for a specific organization.
@Controller('organizations/:organizationId/members')
export class MembershipController {
    constructor(
        private readonly membershipService: MembershipService,
    ) {}

    // GET /organizations/:organizationId/members — list organization members.
    // The requester must belong to the organization (membership guard).
    @Get()
    @UseGuards(
        JwtAuthGuard,
        OrganizationMembershipGuard,
    )
    async listMembers(@Req() req: MembershipRequest) {
        const organizationId = req.params.organizationId as string;
        const requesterId = req.user.id;

        return this.membershipService.listMembers(
            organizationId,
            requesterId,
        );
    }

    // POST /organizations/:organizationId/members — add an existing user.
    // Only OWNER or ADMIN can add members (roles guard).
    @Post()
    @UseGuards(
        JwtAuthGuard,
        OrganizationMembershipGuard,
        OrganizationRolesGuard,
    )
    @Roles(MembershipRole.OWNER, MembershipRole.ADMIN)
    async addMember(
        @Req() req: MembershipRequest,
        @Body() dto: AddMemberDto,
    ) {
        const organizationId = req.params.organizationId as string;
        const requesterId = req.user.id;

        return this.membershipService.addMember(
            organizationId,
            requesterId,
            dto,
        );
    }

    // PATCH /organizations/:organizationId/members/:membershipId — update role.
    // Only OWNER (or limited ADMIN) can update roles.
    @Patch(':membershipId')
    @UseGuards(
        JwtAuthGuard,
        OrganizationMembershipGuard,
        OrganizationRolesGuard,
    )
    @Roles(MembershipRole.OWNER, MembershipRole.ADMIN)
    async updateMemberRole(
        @Req() req: MembershipRequest,
        @Param('membershipId') membershipId: string,
        @Body() dto: UpdateMemberRoleDto,
    ) {
        const organizationId = req.params.organizationId as string;
        const requesterId = req.user.id;

        return this.membershipService.updateMemberRole(
            organizationId,
            membershipId,
            requesterId,
            dto,
        );
    }

    // DELETE /organizations/:organizationId/members/:membershipId — remove member.
    // Only OWNER or ADMIN can remove others; users can leave themselves.
    // isSelfRemoval is true when the requester is removing their own
    // membership (checked inside the service by comparing ids).
    @Delete(':membershipId')
    @UseGuards(
        JwtAuthGuard,
        OrganizationMembershipGuard,
    )
    async removeMember(@Req() req: MembershipRequest) {
        const organizationId = req.params.organizationId as string;
        const membershipId = req.params.membershipId as string;
        const requesterId = req.user.id;

        return this.membershipService.removeMember(
            organizationId,
            membershipId,
            requesterId,
        );
    }
}
