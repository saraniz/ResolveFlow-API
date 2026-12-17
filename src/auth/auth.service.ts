import { ConflictException, Injectable } from '@nestjs/common'; // ConflictException: HTTP 409; Injectable: DI decorator
import { JwtService } from '@nestjs/jwt'; // service to sign and verify JWTs
import { PrismaService } from '../prisma/prisma.service.js'; // wraps Prisma Client for DB access
import { RegisterDto } from './dto/register.dto.js'; // validated shape of registration request body
import * as argon2 from 'argon2'; // password hashing library (async API)
import { PlatformRole } from '@prisma/client'; // Prisma-generated enum for user roles
import { LoginDto } from './dto/login.dto.js';

// @Injectable marks this class as a NestJS injectable provider so Nest can inject its dependencies
@Injectable()
export class AuthService {

    // constructor injection: NestJS injects PrismaService and JwtService as private readonly properties
    constructor(
        private readonly prisma: PrismaService,
        private readonly jwtService: JwtService,
    ) {}

    // register: handles user registration business logic; accepts a validated RegisterDto
    async register(dto: RegisterDto){

        // findUnique: Prisma query returning one record or null, filtered by email
        const existingUser = await this.prisma.user.findUnique({
            where: {
                email: dto.email,
            },
        })

        // if an account with that email already exists, throw HTTP 409 Conflict
        if (existingUser){
            throw new ConflictException('Email already registered!')
        }

        // argon2.hash: asynchronously hashes the plaintext password
        const passwordHash = await argon2.hash(dto.password)

        // create: Prisma query inserting a new user record
        const user = await this.prisma.user.create({
            data: {
                fullName: dto.fullName,
                email: dto.email,
                passwordHash: passwordHash
            },
        })

        // signAsync: asynchronously signs a JWT payload (subject = user id, role)
        // NestJS auto-injects the secret/options configured in AuthModule
        const accessToken = await this.jwtService.signAsync({
            sub: user.id,
            PlatformRole: user.platformRole,
        })

        // return user info with a success message
        return{ message: 'Registration Successfull', accessToken, user: {id: user.id, fullName: user.fullName, email: user.email, platformRole: user.platformRole},}
    }

    // login 
    async login(dto: LoginDto){

        const user = await this.prisma.user.findUnique({
            where: {
                email: dto.email,
            },
        })

        if (!user){
            throw new ConflictException('User not found!')
        }

        // argon2.verify()	Checks whether a plain-text password matches a stored password hash
        const matchPassword = await argon2.verify(user.passwordHash,dto.password)

        if (!matchPassword) {
        throw new ConflictException('Invalid email or password');
        }

        const accessToken = await this.jwtService.signAsync({
            sub: user.id,
            PlatformRole: user.platformRole,
        })

        // return user info with a success message
        return{ message: 'Login Successfull', accessToken, user: {id: user.id, fullName: user.fullName, email: user.email, platformRole: user.platformRole},}

    }
}
