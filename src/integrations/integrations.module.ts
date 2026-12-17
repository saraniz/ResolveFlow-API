import { Module } from '@nestjs/common';

import { IntegrationsController } from './integrations.controller.js';
import { IntegrationsService } from './integrations.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';

// @Module wires together the integrations controller and service.
// PrismaModule is imported because the service injects PrismaService.
@Module({
  imports: [PrismaModule],
  controllers: [IntegrationsController],
  providers: [IntegrationsService],
})
export class IntegrationsModule {}
