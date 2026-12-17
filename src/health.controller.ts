// Controller is the NestJS decorator used to define a controller class.
// Get marks a method as handling HTTP GET requests.
// ServiceUnavailableException is thrown to return a 503 response.
import {
  Controller,
  Get,
  ServiceUnavailableException,
} from '@nestjs/common';

import { PrismaService } from './prisma/prisma.service.js';

// @Controller('health') registers this class under the /health route path.
@Controller('health')
export class HealthController {
  constructor(
    // private readonly prisma injects PrismaService as a read-only dependency.
    private readonly prisma: PrismaService,
  ) {}

  // @Get() maps this method to handle GET /health requests.
  @Get()
  async checkHealth() {
    try {
      // Execute a simple query to test the database connection
      await this.prisma.$queryRaw`SELECT 1`;

      // Return a success response indicating the API and database are healthy.
      return {
        success: true,
        message: 'ResolveFlow API is running',
        database: 'connected',
      };
    } catch (error) {
      // Throw a 503 Service Unavailable if the database connection fails.
      throw new ServiceUnavailableException({
        success: false,
        message: 'Database connection failed',
        database: 'disconnected',
      });
    }
  }
}