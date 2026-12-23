import type { Letters } from './letters.js';

export const en: Letters = {
  codes: {
    'sign-up': {
      subject: 'is your Hestia code',
      title: 'Let’s light the fire',
      body: 'Type this code to confirm your e-mail and create your account.',
    },
    'sign-in': {
      subject: 'is your sign-in code',
      title: 'Is that you at the door?',
      body: 'Someone typed your password on a new device. If it was you, use this code to sign in. If not, change your password: it is no longer a secret.',
    },
    'password-reset': {
      subject: 'is the code for your new password',
      title: 'Let’s make a new password',
      body: 'Type this code to choose a new password. If you didn’t ask for it, you can ignore this e-mail.',
    },
    'change-email': {
      subject: 'is the code for your new e-mail',
      title: 'Confirm the new address',
      body: 'Type this code in Hestia to use this e-mail on your account.',
    },
  },
  codeLasts: 'Valid for 10 minutes.',
  codeIsSecret: 'Never share this code with anyone.',
  alreadyRegistered: {
    subject: 'You already have a Hestia account',
    title: 'You already live here',
    body: 'Someone tried to create an account with this e-mail, but it already has one. Sign in as usual or, if you forgot your password, ask for a new one.',
  },
  noAccount: {
    subject: 'There is no account with this e-mail',
    title: 'We couldn’t find your account',
    body: 'Someone asked for a new password for this e-mail, but it has no Hestia account. Maybe you use another address.',
  },
  notices: {
    'new-device': {
      subject: 'New sign-in to your account',
      title: 'A new device on your account',
      body: 'If it was you, all is well.',
    },
    'password-changed': {
      subject: 'Your password was changed',
      title: 'New password',
      body: 'Your password was changed and the other devices were signed out.',
    },
    'password-reset': {
      subject: 'Your password was reset',
      title: 'New password',
      body: 'Your password was reset by e-mail. Every device was signed out and your passkeys were removed: create new ones in the settings.',
    },
    'second-factor-tries': {
      subject: 'Someone is trying to get into your account',
      title: 'Your password may have leaked',
      body: 'Someone typed your correct password and several authenticator codes. Nobody got in because of it.',
    },
    'email-changed': {
      subject: 'The e-mail of your account changed',
      title: 'Your account has a new e-mail',
      body: 'From now on the account uses another address, and this one no longer signs in.',
    },
    'authenticator-on': {
      subject: 'Two-step verification is on',
      title: 'Your account is safer now',
      body: 'The authenticator app is now part of signing in. Keep your recovery codes somewhere safe.',
    },
    'authenticator-off': {
      subject: 'Two-step verification is off',
      title: 'The authenticator was turned off',
      body: 'Your account is back to asking only for the password, plus a code by e-mail on new devices.',
    },
    'recovery-code-used': {
      subject: 'A recovery code was used',
      title: 'Someone used a recovery code',
      body: 'That code no longer works. If you lost your authenticator, set up another one in the settings.',
    },
    'recovery-codes-renewed': {
      subject: 'Your recovery codes changed',
      title: 'New codes',
      body: 'The old recovery codes no longer work.',
    },
    'passkey-added': {
      subject: 'A passkey was added to your account',
      title: 'New passkey',
      body: 'It can now open your account, with no password.',
    },
    'passkey-removed': {
      subject: 'A passkey was removed from your account',
      title: 'Passkey removed',
      body: 'It no longer opens your account.',
    },
    'account-deleted': {
      subject: 'Your account was deleted',
      title: 'So long',
      body: 'Your account and everything in it were deleted. Thank you for stopping by.',
    },
  },
  device: (name) => `Device: ${name}.`,
  resetPassword:
    'If it wasn’t you, reset your password now: that signs out every device and removes every passkey.',
  answerUs: 'If it wasn’t you, reply to this e-mail right away.',
};
