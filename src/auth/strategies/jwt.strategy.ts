// this file Extracts and verifies the token, then identifies the user.
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, ExtractJwt } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service.js';

// Define the structure of the JWT payload.
// This represents the data stored inside the token.
interface JwtPayload {
    sub: string;
    platformRole: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {

    constructor(
        private configService: ConfigService,
        private prisma: PrismaService,
    ) {
        // @Injectable() marks this class as a NestJS provider so Nest's
        // dependency injection system can instantiate it and inject its
        // dependencies (ConfigService and PrismaService) automatically.
        //
        // PassportStrategy(Strategy) is a NestJS helper that wraps the raw
        // passport-jwt `Strategy` class into a NestJS-injectable strategy.
        // Calling `super(...)` with configuration options tells Passport how
        // to extract, verify, and validate incoming JWTs.
        super({
            // ExtractJwt.fromAuthHeaderAsBearerToken() tells Passport to read
            // the JWT from the `Authorization: Bearer <token>` header on each
            // incoming request.
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),

            // ignoreExpiration: false means Passport will reject tokens whose
            // `exp` claim has passed, so expired tokens are never accepted.
            ignoreExpiration: false,

            // secretOrKey is the shared secret used to verify the token's
            // cryptographic signature. getOrThrow<string> reads JWT_SECRET from
            // config and throws if it is missing, failing fast instead of
            // silently accepting forged tokens.
            secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
        });
    }

    // validate() runs after Passport successfully verifies
    // the JWT signature and expiration.
    async validate(payload: JwtPayload) {

        // Extract the user ID from the JWT subject claim.
        const userId = payload.sub;

        // Find the user in the database.
        const user = await this.prisma.user.findUnique({
            where: {
                id: userId,
            },
            select: {
                id: true,
                fullName: true,
                email: true,
                platformRole: true,
                isActive: true,
            },
        });

        // Reject the request if the user no longer exists
        // or the account has been deactivated.
        if (!user || !user.isActive) {
            throw new UnauthorizedException(
                'User account is unavailable',
            );
        }

        // Return the authenticated user's information.
        // Passport automatically attaches this to request.user.
        return {
            id: user.id,
            fullName: user.fullName,
            email: user.email,
            platformRole: user.platformRole,
        };
    }
}
