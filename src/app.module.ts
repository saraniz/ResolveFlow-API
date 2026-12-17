// Module is the NestJS decorator used to define a module class.
import { Module } from '@nestjs/common';
// ConfigModule provides environment variable loading and injection via ConfigService.
import { ConfigModule } from '@nestjs/config';

import { PrismaModule } from './prisma/prisma.module.js';

import { HealthController } from './health.controller.js';
import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';
import { OrganizationModule } from './organizations/organization.module.js';
import { MembershipModule } from './membership/membership.module.js';
import { IssuesModule } from './issues/issues.module.js';
import { ApiKeysModule } from './api-keys/api-keys.module.js';
import { IntegrationsModule } from './integrations/integrations.module.js';

// AppModule is the root module of the NestJS application.
// @Module decorator declares metadata that Nest uses to organize
// the application's structure: controllers, providers, and imported modules.
@Module({
  // imports lists modules whose exported providers are available to this module.
  imports: [
    // ConfigModule loads environment variables from .env and makes them injectable
    // via ConfigService throughout the application.
    ConfigModule.forRoot({
      // isGlobal makes this module's exports available app-wide without re-importing it.
      isGlobal: true,
      // envFilePath specifies which file to load environment variables from.
      envFilePath: '.env',
      // cache keeps loaded config in memory so repeated reads avoid disk I/O.
      cache: true,
      // validate is a custom function that runs after loading env vars.
      // It lets you coerce types, supply defaults, and reject invalid config.
      validate: (config) => {

        // Validate application port
        const port = Number(config.PORT ?? 4000);

        if (!Number.isInteger(port) || port < 1 || port > 65535) {
          throw new Error('PORT must be a valid port number');
        }

        // Validate environment
        const allowedEnvironments = [
          'development',
          'production',
          'test',
        ];

        const nodeEnv = config.NODE_ENV ?? 'development';

        if (!allowedEnvironments.includes(nodeEnv)) {
          throw new Error('Invalid NODE_ENV value');
        }

        // Validate database configuration
        if (!config.DATABASE_URL) {
          throw new Error('DATABASE_URL is required');
        }
        // Return the coerced config with normalized PORT and NODE_ENV values.
        return {
          ...config,
          PORT: port,
          NODE_ENV: nodeEnv,
        };
      },
    }),
    
    PrismaModule,
    
    AuthModule,
    
    UsersModule,

    OrganizationModule,

    MembershipModule,

    IssuesModule,

    ApiKeysModule,

    IntegrationsModule,
  ],

  controllers: [HealthController],
})
export class AppModule {}