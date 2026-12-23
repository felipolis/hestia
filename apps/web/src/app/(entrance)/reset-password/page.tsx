import { PasswordResetFlow } from '@/features/entrance/password-reset';
import { titled } from '@/i18n/titled';

export const generateMetadata = titled('resetPassword');

export default function PasswordResetPage() {
  return <PasswordResetFlow />;
}
