import {
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  IsDateString,
} from 'class-validator';

// DTO for creating a new API key for an organization.
// The client provides a human-readable name and an optional expiration date.
// organizationId comes from the route parameter (trusted), never from the body.
// createdById comes from the authenticated JWT user (trusted), never from the body.
export class CreateApiKeyDto {
  // Required name identifying the integration, max 100 characters.
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  // Optional ISO 8601 date string for when the key should expire.
  // If omitted, the key never expires.
  @IsOptional()
  @IsDateString()
  expiresAt?: string;
}
