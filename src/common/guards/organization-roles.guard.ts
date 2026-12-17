import {
    Injectable,
    CanActivate,
    ExecutionContext,
    ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { MembershipRole } from '@prisma/client';
import { Request } from 'express';

interface MembershipRequest extends Request {
    user: { id: string };
    membership?: {
        id: string;
        userId: string;
        orgId: string;
        role: MembershipRole;
    };
}

// OrganizationRolesGuard checks whether the user's Membership role is allowed
// for the requested action. It reads the roles declared by the @Roles()
// decorator (stored as 'roles' metadata) and compares them against the
// membership role attached by OrganizationMembershipGuard.
// If the user's role is not in the allowed list, access is denied with 403.
@Injectable()
export class OrganizationRolesGuard implements CanActivate {
    constructor(private readonly reflector: Reflector) {}

    canActivate(context: ExecutionContext): boolean {
        // Get the roles required for this route from the @Roles() decorator.
        // If no @Roles() decorator is present, allow access.
        const requiredRoles = this.reflector.get<MembershipRole[]>(
            'roles',
            context.getHandler(),
        );

        if (!requiredRoles || requiredRoles.length === 0) {
            return true;
        }

        const request = context.switchToHttp().getRequest<MembershipRequest>();
        const userRole = request.membership?.role;

        if (!userRole) {
            throw new ForbiddenException('No membership role found');
        }

        // Allow access only if the user's role is in the required roles list.
        if (!requiredRoles.includes(userRole)) {
            throw new ForbiddenException(
                `Role ${userRole} is not allowed to perform this action`,
            );
        }

        return true;
    }
}
