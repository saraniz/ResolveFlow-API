import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength,} from 'class-validator';

// dto for incoming register requests
export class LoginDto{

    @IsEmail()
    @MaxLength(150)
    email: string;

    @IsString()
    @MinLength(12)
    @MaxLength(128)
    password: string;
}