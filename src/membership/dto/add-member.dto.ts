import { IsString, IsNotEmpty, IsEmail } from 'class-validator';
import { MembershipRole } from '@prisma/client';

// DTO for adding an existing user to an organization.
// The client provides the target user's email and a role. PLATFORM_ADMIN is
// not a MembershipRole and is not allowed here.
export class AddMemberDto {

    // Required email of the existing user to add.
    @IsEmail()
    email: string;

    // Required role to assign. PLATFORM_ADMIN is excluded by policy.
    @IsString()
    @IsNotEmpty()
    role: MembershipRole;

}
