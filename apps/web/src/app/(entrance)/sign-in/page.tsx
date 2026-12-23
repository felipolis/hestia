import { SignInFlow } from '@/features/entrance/sign-in';
import { titled } from '@/i18n/titled';

export const generateMetadata = titled('signIn');

export default function SignInPage() {
  return <SignInFlow />;
}
