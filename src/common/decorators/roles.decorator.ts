import { SetMetadata, createParamDecorator, ExecutionContext } from '@nestjs/common';
import { MembershipRole } from '@prisma/client';

// Roles is a custom decorator that marks a route handler with the organization
// roles allowed to access it. Example usage:
//
//   @Roles('OWNER', 'ADMIN')
//   @UseGuards(JwtAuthGuard, OrganizationMembershipGuard, OrganizationRolesGuard)
//   @Patch('organizations/:organizationId/members/:membershipId')
//
// SetMetadata stores the roles under the 'roles' key so a guard can read them
// later with Reflector.
export const Roles = (...roles: MembershipRole[]) => SetMetadata('roles', roles);

// CurrentUser is a custom parameter decorator that extracts the authenticated
// user object from the request. Use it instead of @Req() when you only need
// the user:
//
//   me(@CurrentUser() user: { id: string }) { ... }
export const CurrentUser = createParamDecorator(
    (_data: unknown, ctx: ExecutionContext) => {
        const request = ctx.switchToHttp().getRequest();
        return request.user;
    },
);
