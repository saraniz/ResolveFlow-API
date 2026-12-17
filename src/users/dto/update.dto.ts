import { IsOptional, IsString, MaxLength, IsEmail } from 'class-validator';

// DTO for updating the authenticated user's own profile.
// Only fullName is supported for now. Email changes can be added later
// once email verification is implemented.
// class-validator decorators are checked by the global ValidationPipe before
// the controller handler runs.
export class UpdateProfileDto {

    // Optional: the new display name. Max 100 characters to match the DB column.
    @IsOptional()
    @IsString()
    @MaxLength(100)
    fullName?: string;

    // Optional: kept out of scope for now (email verification not implemented).
    // Leaving it commented so the client cannot change email through this endpoint.
    // @IsOptional()
    // @IsEmail()
    // @MaxLength(255)
    // email?: string;

}
