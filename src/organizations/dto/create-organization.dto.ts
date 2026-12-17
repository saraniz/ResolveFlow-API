import { IsString, IsNotEmpty, MaxLength, IsOptional } from 'class-validator';

// DTO for creating a new organization.
// The client provides name, slug, and optional description. The client must
// NOT provide the owner user ID or role — those are set server-side from the
// authenticated JWT.
export class CreateOrganizationDto {

    // Required organization name, maximum 150 characters.
    @IsString()
    @IsNotEmpty()
    @MaxLength(150)
    name: string;

    // Required URL-friendly slug, maximum 100 characters. The backend validates
    // it is unique and may normalize it.
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    slug: string;

    // Optional description, maximum 500 characters.
    @IsOptional()
    @IsString()
    @MaxLength(500)
    description?: string;

}
