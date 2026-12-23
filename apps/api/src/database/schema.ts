import type { Direction, Locale, PaymentKind, SeriesKind } from '@hestia/contracts';
import type { ColumnType, Generated, JSONColumnType } from 'kysely';

type Instant = ColumnType<Date, Date | undefined, Date>;

export type TicketPurpose =
  | 'sign-up'
  | 'sign-in-email'
  | 'sign-in-authenticator'
  | 'password-reset'
  | 'change-email'
  | 'passkey-sign-in'
  | 'passkey-registration';

/** The tables as the migrations leave them. */
export interface Schema {
  users: {
    id: Generated<string>;
    name: string;
    email: string;
    locale: Locale;
    password_hash: string;
    terms_accepted_at: Instant;
    authenticator_secret: Buffer | null;
    authenticator_last_step: number | null;
    pending_authenticator_secret: Buffer | null;
    created_at: Instant;
  };
  recovery_codes: { user_id: string; code_hash: Buffer };
  passkeys: {
    id: Generated<string>;
    user_id: string;
    credential_id: string;
    public_key: Buffer;
    counter: number;
    transports: string[];
    name: string;
    created_at: Instant;
    last_used_at: Date | null;
  };
  sessions: {
    id: Generated<string>;
    user_id: string;
    token_hash: Buffer;
    device: string;
    /** The trusted browser it was opened in. */
    device_token_hash: Buffer | null;
    created_at: Instant;
    last_seen_at: Instant;
    confirmed_at: Instant;
    expires_at: Date;
  };
  known_devices: { user_id: string; token_hash: Buffer; last_seen_at: Instant };
  tickets: {
    id: Generated<string>;
    purpose: TicketPurpose;
    user_id: string | null;
    code_hash: Buffer | null;
    attempts: Generated<number>;
    payload: JSONColumnType<Record<string, string>>;
    expires_at: Date;
  };
  rate_limits: { key: string; window_start: Date; hits: number };
  imports: { home_id: string; id: string; imported: number };
  homes: {
    id: string;
    opening_balance: number;
    currency: Generated<string>;
    onboarded_at: Date | null;
  };
  home_members: { home_id: string; user_id: string };
  categories: {
    id: Generated<string>;
    home_id: string;
    direction: Direction;
    name: string;
    icon: string;
    color: string;
    archived: Generated<boolean>;
  };
  payment_methods: {
    id: Generated<string>;
    home_id: string;
    kind: PaymentKind;
    name: string;
    color: string;
    closing_day: number | null;
    due_day: number | null;
    archived: Generated<boolean>;
  };
  series: {
    id: Generated<string>;
    home_id: string;
    kind: SeriesKind;
    direction: Direction;
    description: string;
    amount: number;
    variable: boolean;
    category_id: string | null;
    payment_method_id: string | null;
    note: string;
    start_month: string;
    end_month: string | null;
    first_date: string | null;
    installment_count: number | null;
    next_occurrence: number;
  };
  entries: {
    id: Generated<string>;
    home_id: string;
    direction: Direction;
    description: string;
    amount: number;
    month: string;
    date: string | null;
    category_id: string | null;
    payment_method_id: string | null;
    note: Generated<string>;
    paid: Generated<boolean>;
    estimated: Generated<boolean>;
    series_id: string | null;
    occurrence: number | null;
  };
}
