import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { IssuePriority } from '@prisma/client';

// DTO for creating a new issue.
// The client provides title, description, and optional priority.
// organizationId and createdById are intentionally NOT in this DTO:
// they come from trusted request context (route param and JWT user),
// never from the client, so a user cannot fake ownership or org.
export class CreateIssueDto {
  // Required issue title, must be a non-empty string up to 200 chars.
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title!: string;

  // Required issue description, must be a non-empty string.
  @IsString()
  @IsNotEmpty()
  description!: string;

  // Optional priority. If omitted, Prisma's @default(MEDIUM) applies on the issue model.
  @IsOptional()
  @IsEnum(IssuePriority)
  priority?: IssuePriority;
}
