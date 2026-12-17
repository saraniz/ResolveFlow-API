import {
    Controller,
    Get,
    Patch,
    UseGuards,
    Req,
    Body,
} from '@nestjs/common';

import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { UsersService } from './users.service.js';
import { UpdateProfileDto } from './dto/update.dto.js';

// Extend the Express Request type so TypeScript knows that req.user exists.
// Passport's JwtStrategy.validate() returns the user object and Nest attaches
// it to request.user. Without this interface, TypeScript would error because
// the base Express Request type does not have a user property.
interface AuthenticatedRequest extends Request {
    user: {
        id: string;
    };
}

// @Controller('users') marks this class as a NestJS controller and registers
// the base route path '/users' for all handler methods inside it.
@Controller('users')
export class UsersController {
    // NestJS dependency injection instantiates UsersService and injects it
    // here. readonly means the property cannot be reassigned after setup.
    constructor(private readonly usersService: UsersService) {}

    // @Get('me') maps HTTP GET requests to /users/me to this method.
    // @UseGuards(JwtAuthGuard) protects this route: Nest runs JwtAuthGuard
    // before the handler. The guard uses Passport's jwt strategy to verify the
    // Bearer token. If verification fails, Nest returns 401 and the handler
    // never runs. If it passes, the authenticated user is attached to req.user.
    @Get('me')
    @UseGuards(JwtAuthGuard)
    async me(@Req() req: AuthenticatedRequest) {

        // @Req() injects the incoming Express request object. Because we typed
        // it as AuthenticatedRequest, req.user is available and contains the
        // user id returned by JwtStrategy.validate().
        const userId = req.user.id;

        // Pass the authenticated user's id to the service so it can look up
        // and return that user's profile data.
        return this.usersService.me(userId);
    }

    // @Patch('me') maps HTTP PATCH requests to /users/me to this method.
    // @UseGuards(JwtAuthGuard) ensures only authenticated users can update
    // their own profile.
    // @Body() binds the validated request body to dto, typed as
    // UpdateProfileDto. The global ValidationPipe strips unknown fields so a
    // client cannot send platformRole, isActive, id, or passwordHash.
    @Patch('me')
    @UseGuards(JwtAuthGuard)
    async updateProfile(@Req() req: AuthenticatedRequest, @Body() dto: UpdateProfileDto) {

        // The user id always comes from the verified JWT (req.user.id), never
        // from the request body. This guarantees a user can only update their
        // own profile, not someone else's.
        const userId = req.user.id;

        // Delegate to the service. The service only updates fields present in
        // the DTO (currently just fullName), ignoring anything else the client
        // may have sent.
        return this.usersService.updateProfile(userId, dto);
    }
}
