import { InfoPage } from '@/components/settings/InfoPage';

// Terms of use.
export default function TermsScreen() {
  return <InfoPage page="terms" sections={['use', 'medical', 'religious', 'ai', 'consultation', 'yours', 'asIs', 'law', 'contact', 'changes']} />;
}
