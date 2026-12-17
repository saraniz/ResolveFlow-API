import { Module } from '@nestjs/common';

import { ApiKeysController } from './api-keys.controller.js';
import { ApiKeysService } from './api-keys.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';

// @Module wires together the API keys controller and service.
// PrismaModule is imported because the service injects PrismaService.
// PrismaModule is @Global(), so this import is optional but makes the
// dependency explicit for readability.
@Module({
  imports: [PrismaModule],
  controllers: [ApiKeysController],
  providers: [ApiKeysService],
})
export class ApiKeysModule {}
