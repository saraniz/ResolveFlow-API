// ArgumentsHost provides access to the execution context (HTTP request/response).
// Catch marks this class as an exception filter for specific exception types.
// ExceptionFilter is the interface that all exception filters must implement.
// HttpException is the base class for HTTP-related exceptions.
// HttpStatus provides standard HTTP status code constants.
// Logger is NestJS's built-in logging service.
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';

import { Request, Response } from 'express';

// @Catch() with no arguments catches all exception types, making this a global filter.
// AllExceptionsFilter implements ExceptionFilter to handle unhandled exceptions app-wide.
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  // Logger instance used to log unexpected (non-HTTP) exceptions.
  private readonly logger = new Logger(AllExceptionsFilter.name);

  // catch is the required method from ExceptionFilter; it processes the exception and host context.
  catch(exception: unknown, host: ArgumentsHost) {
    // switchToHttp extracts the HTTP-specific context (request and response objects).
    const context = host.switchToHttp();

    const response = context.getResponse<Response>();
    const request = context.getRequest<Request>();

    // Default to a 500 Internal Server Error with a generic message.
    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Internal server error';

    // If the exception is an HttpException, extract its status code and message.
    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();

      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (
        typeof exceptionResponse === 'object' &&
        exceptionResponse !== null &&
        'message' in exceptionResponse
      ) {
        const responseMessage = exceptionResponse.message;

        if (
          typeof responseMessage === 'string' ||
          Array.isArray(responseMessage)
        ) {
          message = responseMessage as string | string[];
        }
      }
    } else {
      // Log unexpected exceptions (not HttpException) for debugging.
      this.logger.error(
        exception instanceof Error
          ? exception.stack
          : String(exception),
      );
    }

    // Send a standardized JSON error response to the client.
    response.status(statusCode).json({
      success: false,
      statusCode,
      message,
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }
}
