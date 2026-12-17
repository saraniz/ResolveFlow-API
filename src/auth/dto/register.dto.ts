import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength,} from 'class-validator';

// dto for incoming register requests
export class RegisterDto{

    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    fullName: string;

    @IsEmail()
    @MaxLength(150)
    email: string;

    @IsString()
    @MinLength(12)
    @MaxLength(128)
    password: string;
}