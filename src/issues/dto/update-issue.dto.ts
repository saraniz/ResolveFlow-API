import {
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

// DTO for updating an issue's title and/or description.
// All fields are optional so a PATCH can update just one field.
// Customers are NOT allowed to update issue details after submission
// (enforced by the roles guard on the controller).
export class UpdateIssueDto {
  // Optional title, must be a non-empty string up to 200 chars when provided.
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title?: string;

  // Optional description, must be a non-empty string when provided.
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  description?: string;
}
