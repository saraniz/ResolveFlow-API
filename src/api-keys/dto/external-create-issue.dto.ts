import {
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  IsEmail,
  IsEnum,
} from 'class-validator';
import { IssuePriority } from '@prisma/client';

// DTO for creating an issue through the external integration endpoint.
// The client provides title, description, priority, and reporter details.
// organizationId is intentionally NOT included — it is identified from the API key.
// createdById is intentionally NOT included — it is the API key creator (set server-side).
export class ExternalCreateIssueDto {
  // Required issue title, max 200 characters.
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  // Required issue description.
  @IsString()
  @IsNotEmpty()
  description!: string;

  // Optional priority. If omitted, the Issue model's @default(MEDIUM) applies.
  @IsOptional()
  @IsEnum(IssuePriority)
  priority?: IssuePriority;

  // Optional name of the person reporting the issue (for external integrations).
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  reporterName?: string;

  // Optional email of the person reporting the issue (for external integrations).
  @IsOptional()
  @IsEmail()
  reporterEmail?: string;
}
