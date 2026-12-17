// NestFactory is the core class used to bootstrap a NestJS application.
import { NestFactory } from '@nestjs/core';
// AppModule is the root application module that wires together controllers, providers, and modules.
import { AppModule } from './app.module.js';
// ConfigService provides access to environment variables loaded by ConfigModule.
import { ConfigService } from '@nestjs/config';
// ValidationPipe is a built-in pipe for automatic request payload validation and transformation.
import { ValidationPipe } from '@nestjs/common';
// AllExceptionsFilter is a global exception filter that catches all unhandled exceptions.
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';

// bootstrap is the async entry point that initializes and starts the NestJS application.
async function bootstrap() {
  // NestFactory.create instantiates the application using the root module (AppModule),
  // which wires together all controllers, providers, and imported modules.
  const app = await NestFactory.create(AppModule);

  // setGlobalPrefix sets a global route prefix (api/v1) for all registered endpoints.
  app.setGlobalPrefix('api/v1');
  // useGlobalFilters registers the AllExceptionsFilter app-wide so all exceptions are handled consistently.
  app.useGlobalFilters(new AllExceptionsFilter());

  // useGlobalPipes registers a ValidationPipe app-wide to validate and transform incoming request payloads.
  app.useGlobalPipes(
    new ValidationPipe({
      // whitelist strips properties not present in the DTO.
      whitelist: true,
      // forbidNonWhitelisted throws an error if non-whitelisted properties are present.
      forbidNonWhitelisted: true,
      // transform automatically converts payloads to the DTO class type.
      transform: true,
    })
  )

  // app.get retrieves an instance of ConfigService from the DI container
  // to read environment variables (loaded by ConfigModule in app.module.ts).
  const configService = app.get(ConfigService);

  // configService.get reads the PORT environment variable, defaulting to 4000 if unset.
  const port = configService.get<number>('PORT', 4000);

  // app.listen starts the HTTP server on the given port.
  await app.listen(port);

  console.log(`ResolveFlow API running on port ${port}`);
}

// Invoke bootstrap to start the application.
bootstrap();