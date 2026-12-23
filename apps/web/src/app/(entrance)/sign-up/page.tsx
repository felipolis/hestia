import { SignUpFlow } from '@/features/entrance/sign-up';
import { titled } from '@/i18n/titled';

export const generateMetadata = titled('signUp');

export default function SignUpPage() {
  return <SignUpFlow />;
}
