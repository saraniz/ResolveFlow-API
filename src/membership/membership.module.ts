import { Module } from '@nestjs/common';
import { MembershipService } from './membership.service.js';
import { MembershipController } from './membership.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';

// @Module marks this class as a NestJS module. It wires together the
// membership service and controller and makes PrismaService available.
@Module({
    imports: [PrismaModule],
    controllers: [MembershipController],
    providers: [MembershipService],
    // Export the service so other modules can reuse membership logic.
    exports: [MembershipService],
})
export class MembershipModule {}
