import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';
import { JwtStrategy } from './strategies/jwt.strategy.js';
import { PrismaModule } from '../prisma/prisma.module.js';

// @Module marks this class as a NestJS module. Nest reads its metadata to
// register controllers, providers, and imports, and to wire up dependency
// injection between modules. The class body is empty because Nest only uses
// the decorator metadata.
@Module({
    // imports: other modules this module depends on, plus globally configured
    // NestJS packages.
    imports: [
        // PassportModule registers Passport authentication infrastructure.
        // defaultStrategy: 'jwt' tells Nest to use the 'jwt' strategy (the one
        // JwtStrategy registers) by default when a guard does not specify one.
        PassportModule.register({
            defaultStrategy: 'jwt',
        }),

        // JwtModule.registerAsync configures the JWT module asynchronously so
        // the signing secret can be read from config at runtime instead of
        // being hard-coded.
        JwtModule.registerAsync({
            // imports: modules whose providers should be injected into the
            // factory. ConfigModule must be imported so ConfigService is
            // available.
            imports: [ConfigModule],

            // inject: list of providers passed as arguments to useFactory.
            // ConfigService is injected here so the factory can read env vars.
            inject: [ConfigService],

            // useFactory: factory function that returns the JwtModule options
            // object. It receives the injected providers as arguments.
            useFactory: (configService: ConfigService) => ({
                // secret: signing key used to sign and verify JWTs. It is read
                // from the JWT_SECRET environment variable; getOrThrow throws
                // if the variable is missing, failing fast instead of using an
                // undefined secret.
                secret: configService.getOrThrow<string>('JWT_SECRET'),

                // signOptions: options applied when signing tokens.
                signOptions: {
                    // expiresIn: how long an issued token remains valid
                    // (15 minutes here). After this, Passport rejects it.
                    expiresIn: '15m',
                },
            }),
        }),

        // PrismaModule makes PrismaService available so AuthService and
        // JwtStrategy can query the database.
        PrismaModule,
    ],

    // controllers: controllers belonging to this module. Nest instantiates
    // them and routes HTTP requests to their handler methods.
    controllers: [AuthController],

    // providers: providers to instantiate in this module and make injectable
    // here. JwtStrategy is registered as a provider so Passport can use it as
    // the 'jwt' strategy.
    providers: [
        AuthService,
        JwtStrategy,
    ],

    // exports: providers made available to any module that imports
    // AuthModule. Exporting JwtModule lets other modules inject JwtService
    // (e.g. to sign tokens).
    exports: [JwtModule],
})
export class AuthModule {}
