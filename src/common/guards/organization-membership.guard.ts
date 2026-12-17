import {
    Injectable,
    CanActivate,
    ExecutionContext,
    ForbiddenException,
    NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../../prisma/prisma.service.js';

// Extend Express Request so TypeScript knows about the membership we attach.
import { Request } from 'express';

interface MembershipRequest extends Request {
    user: { id: string };
    membership?: {
        id: string;
        userId: string;
        orgId: string;
        role: string;
    };
    organization?: {
        id: string;
        orgName: string;
        slug: string;
        description: string | null;
    };
}

// OrganizationMembershipGuard checks that the authenticated user belongs to
// the organization identified by the :organizationId route param.
// It runs after JwtAuthGuard, so req.user is already populated.
// If the organization does not exist, or the user has no Membership record
// for it, access is denied. On success it attaches the membership and the
// organization to the request so downstream guards/handlers can use them.
@Injectable()
export class OrganizationMembershipGuard implements CanActivate {
    constructor(
        private readonly prisma: PrismaService,
        private readonly reflector: Reflector,
    ) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest<MembershipRequest>();
        const userId = request.user.id;

        // The organization id comes from the route parameter, never from the
        // request body. This prevents a user from guessing another org's id
        // and gaining access.
        const organizationId = request.params.organizationId as string;

        if (!organizationId) {
            throw new ForbiddenException('Organization ID is required');
        }

        // Check that the organization exists.
        const organization = await this.prisma.organization.findUnique({
            where: { id: organizationId },
        });

        if (!organization) {
            throw new NotFoundException('Organization not found');
        }

        // Check that the authenticated user has a Membership record in this
        // organization. If not, they are not a member and must be denied.
        const membership = await this.prisma.membership.findFirst({
            where: { userId, orgId: organizationId },
        });

        if (!membership) {
            throw new ForbiddenException(
                'You are not a member of this organization',
            );
        }

        // Attach the membership and organization to the request so the role
        // guard and the controller can read them without re-querying.
        request.membership = membership;
        request.organization = organization;

        return true;
    }
}
