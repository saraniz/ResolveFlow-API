import { IsNotEmpty, IsString } from 'class-validator';

// DTO for creating a comment on an issue.
// content is the comment text provided by the authenticated member.
export class CreateCommentDto {
  // Required comment content, must be a non-empty string.
  @IsString()
  @IsNotEmpty()
  content!: string;
}
