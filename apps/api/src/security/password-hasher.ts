import { argon2, randomBytes, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { Injectable } from '@nestjs/common';
import { Secrets } from './secrets.js';

const deriveKey = promisify(argon2);
/** 64 MiB and three passes, above the minimum OWASP asks for (19 MiB and two). */
const COST = { memory: 65_536, passes: 3, parallelism: 1 };
const FORMAT = /^\$argon2id\$v=19\$m=(\d+),t=(\d+),p=(\d+)\$([\w+/]+)\$([\w+/]+)$/;

const encode = (bytes: Buffer) => bytes.toString('base64').replaceAll('=', '');

@Injectable()
export class PasswordHasher {
  /** Checked when the account does not exist, so that the answer takes the same time. */
  private readonly decoy: Promise<string>;

  constructor(private readonly secrets: Secrets) {
    this.decoy = this.hash(randomBytes(32).toString('hex'));
  }

  async hash(password: string): Promise<string> {
    const salt = randomBytes(16);
    const key = await this.derive(password, salt, COST);
    const { memory, passes, parallelism } = COST;
    return `$argon2id$v=19$m=${memory},t=${passes},p=${parallelism}$${encode(salt)}$${encode(key)}`;
  }

  async verify(password: string, stored: string | undefined): Promise<boolean> {
    const match = FORMAT.exec(stored ?? (await this.decoy));
    if (!match) throw new Error('Unknown password hash format');
    const [, memory, passes, parallelism, salt = '', expected = ''] = match;
    const key = await this.derive(password, Buffer.from(salt, 'base64'), {
      memory: Number(memory),
      passes: Number(passes),
      parallelism: Number(parallelism),
    });
    return timingSafeEqual(key, Buffer.from(expected, 'base64')) && stored !== undefined;
  }

  private derive(password: string, nonce: Buffer, cost: typeof COST): Promise<Buffer> {
    return deriveKey('argon2id', {
      ...cost,
      // The same password typed on another keyboard must give the same bytes.
      message: password.normalize('NFKC'),
      nonce,
      secret: this.secrets.passwordPepper,
      tagLength: 32,
    });
  }
}
