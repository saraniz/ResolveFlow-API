// Global makes the module's providers available app-wide without importing it.
// Module is the NestJS decorator used to define a module class.
import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

// @Global() makes PrismaService injectable from any module without explicit imports.
// @Module declares this class as a NestJS module with PrismaService as a provider.
@Global()
@Module({
  // providers registers PrismaService so NestJS can instantiate and inject it.
  providers: [PrismaService],
  // exports makes PrismaService available to other modules that import PrismaModule.
  exports: [PrismaService],
})
export class PrismaModule {}