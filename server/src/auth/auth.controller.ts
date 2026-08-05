import { Body, Controller, Get, Post, Req, UnauthorizedException, UseGuards } from '@nestjs/common';

import { AuthService } from './auth.service';
import { AuthedRequest, RolesGuard } from './roles.guard';
import { PublicUser } from './user';

interface LoginDto {
  username?: string;
  password?: string;
}

interface RefreshDto {
  refreshToken?: string;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  /** POST /api/auth/login — exchange credentials for tokens. */
  @Post('login')
  login(@Body() body: LoginDto) {
    if (!body.username || !body.password) {
      throw new UnauthorizedException('Username and password are required.');
    }
    return this.auth.login(body.username, body.password);
  }

  /** POST /api/auth/refresh — mint a fresh access token from a refresh token. */
  @Post('refresh')
  refresh(@Body() body: RefreshDto) {
    if (!body.refreshToken) {
      throw new UnauthorizedException('Refresh token is required.');
    }
    return this.auth.refresh(body.refreshToken);
  }

  /** POST /api/auth/logout — revoke a refresh token. */
  @Post('logout')
  logout(@Body() body: RefreshDto): { ok: true } {
    if (body.refreshToken) {
      this.auth.logout(body.refreshToken);
    }
    return { ok: true };
  }

  /** GET /api/auth/me — the current user, proving the access token is valid. */
  @Get('me')
  @UseGuards(RolesGuard)
  me(@Req() req: AuthedRequest): PublicUser {
    // RolesGuard has already attached the user; the non-null is safe here.
    return req.user as PublicUser;
  }
}
