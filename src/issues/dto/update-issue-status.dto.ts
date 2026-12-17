import { IsEnum, IsNotEmpty } from 'class-validator';
import { IssueStatus } from '@prisma/client';

// DTO for updating an issue's status.
// status is required and must be a valid IssueStatus enum value.
export class UpdateIssueStatusDto {
  // Required status, must be one of the IssueStatus enum values.
  @IsEnum(IssueStatus)
  @IsNotEmpty()
  status!: IssueStatus;
}
