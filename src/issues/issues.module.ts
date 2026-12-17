import { Module } from '@nestjs/common';
import { IssuesController } from './issues.controller.js';
import { IssuesService } from './issues.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';

// @Module wires together the issues controller and service and makes
// PrismaService available for dependency injection.
// PrismaModule is imported because the service injects PrismaService.
// PrismaModule is @Global() so it could be omitted here, but importing it
// explicitly makes the dependency clear.
@Module({
  imports: [PrismaModule],
  controllers: [IssuesController],
  providers: [IssuesService],
})
export class IssuesModule {}
