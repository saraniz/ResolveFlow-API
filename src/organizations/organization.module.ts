import { Module } from '@nestjs/common';
import { OrganizationService } from './organization.service.js';
import { OrganizationController } from './organization.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';

// @Module marks this class as a NestJS module. It wires together the
// organization service and controller and makes PrismaService available.
@Module({
    imports: [PrismaModule],
    controllers: [OrganizationController],
    providers: [OrganizationService],
    // Export the service so the membership module can use it if needed.
    exports: [OrganizationService],
})
export class OrganizationModule {}
