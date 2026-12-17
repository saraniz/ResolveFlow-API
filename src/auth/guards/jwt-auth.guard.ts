
import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

// Injectable() marks this class as a NestJS provider so Nest's dependency
// injection system can instantiate it and inject it into controllers.
// AuthGuard('jwt') is a NestJS factory that wraps Passport's authentication
// middleware. The string 'jwt' must match the strategy name registered by
// JwtStrategy (the default name used by passport-jwt), so Nest knows which
// Passport strategy to run when this guard is applied to a route.
// Extending AuthGuard('jwt') creates a reusable NestJS guard that Passport
// runs on each request; if the JWT strategy's validate() succeeds, the
// authenticated user is attached to request.user, otherwise a 401 is thrown.

// AuthGuard('jwt') tells NestJS to use the Passport strategy
// registered with the name 'jwt'.
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
