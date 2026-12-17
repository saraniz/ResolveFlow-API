// Injectable marks the class as a provider that NestJS can inject.
// OnModuleInit / OnModuleDestroy are lifecycle interfaces for startup/shutdown hooks.
import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';

import { PrismaClient } from '@prisma/client';

// PrismaService wraps the PrismaClient and integrates it with NestJS's
// module lifecycle, connecting on init and disconnecting on destroy.
@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  // Called when the NestJS module is initialized
  async onModuleInit() {
    await this.$connect();
    console.log('Connected to Neon PostgreSQL');
  }

  // Called when the NestJS application shuts down
  async onModuleDestroy() {
    await this.$disconnect();
    console.log('Disconnected from PostgreSQL');
  }
}