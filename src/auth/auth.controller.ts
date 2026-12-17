import {
  Controller, // class decorator marking the class as a NestJS controller
  Post, // method decorator registering an HTTP POST route
  Body, // parameter decorator injecting the parsed request body
} from '@nestjs/common';

import { AuthService } from './auth.service.js'; // service with registration business logic
import { RegisterDto } from './dto/register.dto.js'; // DTO used to validate the registration payload
import { LoginDto } from './dto/login.dto.js';

// @Controller('auth') registers this controller under the base path "/auth"
// all routes defined here are prefixed with /auth
@Controller('auth')
export class AuthController {
  // constructor injection: NestJS injects an instance of AuthService
  constructor(
    private readonly authService: AuthService,
  ) {}

  // @Post('register') registers POST /auth/register; NestJS maps HTTP POST
  // requests to /auth/register to this handler method
  @Post('register')
  // register: handler method; @Body() binds the parsed JSON request body to dto,
  // typed as RegisterDto (validated by class-validator before the handler runs)
  register(@Body() dto: RegisterDto) {
    // delegate to the service and return its result; NestJS serializes the
    // returned object as the JSON HTTP response (200 OK by default)
    return this.authService.register(dto);
  }

  @Post('login')
  login(@Body() dto: LoginDto){
    return this.authService.login(dto);
  }
}
