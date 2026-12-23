import { ImportScreen } from '@/features/import/import-screen';
import { titled } from '@/i18n/titled';

export const generateMetadata = titled('import');

export default function ImportPage() {
  return <ImportScreen />;
}
