import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  hkdfSync,
  randomBytes,
  randomInt,
} from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { Environment } from '../config/environment.js';

const IV_BYTES = 12;
const TAG_BYTES = 16;

/** Everything the server keeps secret: one key for each use, all out of the master secret. */
@Injectable()
export class Secrets {
  readonly passwordPepper: Buffer;
  private readonly codeKey: Buffer;
  private readonly encryptionKey: Buffer;

  constructor(environment: Environment) {
    const derive = (use: string) =>
      Buffer.from(hkdfSync('sha256', environment.masterSecret, '', `hestia ${use}`, 32));
    this.passwordPepper = derive('password pepper');
    this.codeKey = derive('short codes');
    this.encryptionKey = derive('encryption');
  }

  /** A long random token for a cookie, which nobody can guess. */
  newToken(): string {
    return randomBytes(32).toString('base64url');
  }

  /** What the database keeps of a token: useless to whoever steals the table. */
  hashToken(token: string): Buffer {
    return createHash('sha256').update(token).digest();
  }

  newSixDigits(): string {
    return String(randomInt(1_000_000)).padStart(6, '0');
  }

  /** Short codes could be guessed from a plain hash; this one also needs the server's key. */
  hashCode(owner: string, code: string): Buffer {
    return createHmac('sha256', this.codeKey).update(`${owner}:${code}`).digest();
  }

  /** The owner is sealed in, so a value moved to someone else's row does not open. */
  encrypt(plain: Buffer | string, owner: string): Buffer {
    const iv = randomBytes(IV_BYTES);
    const cipher = createCipheriv('aes-256-gcm', this.encryptionKey, iv).setAAD(Buffer.from(owner));
    const sealed = Buffer.concat([cipher.update(plain), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), sealed]);
  }

  decrypt(sealed: Buffer, owner: string): Buffer {
    const tagEnd = IV_BYTES + TAG_BYTES;
    const decipher = createDecipheriv(
      'aes-256-gcm',
      this.encryptionKey,
      sealed.subarray(0, IV_BYTES),
      { authTagLength: TAG_BYTES },
    )
      .setAAD(Buffer.from(owner))
      .setAuthTag(sealed.subarray(IV_BYTES, tagEnd));
    return Buffer.concat([decipher.update(sealed.subarray(tagEnd)), decipher.final()]);
  }
}
