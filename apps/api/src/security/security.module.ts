import { Global, Module } from '@nestjs/common';
import { PasswordHasher } from './password-hasher.js';
import { RateLimiter } from './rate-limiter.js';
import { Secrets } from './secrets.js';

@Global()
@Module({
  providers: [Secrets, PasswordHasher, RateLimiter],
  exports: [Secrets, PasswordHasher, RateLimiter],
})
export class SecurityModule {}
