import { cookies } from 'next/headers';
import { SettingsScreen } from '@/features/settings/settings-screen';
import { titled } from '@/i18n/titled';
import { readTheme, THEME_COOKIE } from '@/lib/theme';

export const generateMetadata = titled('settings');

export default async function SettingsPage() {
  const theme = readTheme((await cookies()).get(THEME_COOKIE)?.value);
  return <SettingsScreen theme={theme} />;
}
