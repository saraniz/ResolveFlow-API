import { IsEnum, IsNotEmpty } from 'class-validator';
import { IssuePriority } from '@prisma/client';

// DTO for updating an issue's priority.
// priority is required and must be a valid IssuePriority enum value.
export class UpdateIssuePriorityDto {
  // Required priority, must be one of LOW, MEDIUM, HIGH, URGENT.
  @IsEnum(IssuePriority)
  @IsNotEmpty()
  priority!: IssuePriority;
}
