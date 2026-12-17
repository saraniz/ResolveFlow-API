import { IsNotEmpty, IsString } from 'class-validator';

// DTO for assigning an issue to a support agent.
// assignedToId is the user id of the agent (a UUID string).
export class AssignIssueDto {
  // Required assignedToId, must be a non-empty string (the assignee's user id / UUID).
  @IsString()
  @IsNotEmpty()
  assignedToId!: string;
}
