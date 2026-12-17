import { IsString, IsNotEmpty } from 'class-validator';
import { MembershipRole } from '@prisma/client';

// DTO for updating a member's role within an organization.
export class UpdateMemberRoleDto {

    // Required new role. PLATFORM_ADMIN is not a valid MembershipRole here.
    @IsString()
    @IsNotEmpty()
    role: MembershipRole;

}
