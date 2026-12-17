import {
    Controller,
    Post,
    Get,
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
import { OrganizationService } from './organization.service.js';
import { CreateOrganizationDto } from './dto/create-organization.dto.js';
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

// @Controller('organizations') registers all routes under /organizations.
@Controller('organizations')
export class OrganizationController {
    constructor(
        private readonly organizationService: OrganizationService,
    ) {}

    // POST /organizations — create a new organization.
    // Protected: only authenticated users can create organizations.
    @Post()
    @UseGuards(JwtAuthGuard)
    async create(
        @Req() req: MembershipRequest,
        @Body() dto: CreateOrganizationDto,
    ) {
        // The creator's id comes from the verified JWT, never from the body.
        const userId = req.user.id;

        return this.organizationService.createOrganization(dto, userId);
    }

    // GET /organizations — list organizations the authenticated user belongs to.
    @Get()
    @UseGuards(JwtAuthGuard)
    async list(@Req() req: MembershipRequest) {
        const userId = req.user.id;
        return this.organizationService.listOrganizations(userId);
    }

    // GET /organizations/:organizationId — get one organization.
    // Protected and tenant-isolated: the user must be a member of the org.
    @Get(':organizationId')
    @UseGuards(
        JwtAuthGuard,
        OrganizationMembershipGuard,
    )
    async getOne(@Req() req: MembershipRequest) {
        const organizationId = req.params.organizationId as string;
        const userId = req.user.id;

        return this.organizationService.getOrganization(
            organizationId,
            userId,
        );
    }
}
