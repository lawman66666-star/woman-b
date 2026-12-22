import { InfoPage } from '@/components/settings/InfoPage';

// Privacy policy: what the app keeps, where, and what leaves the phone.
export default function PolicyScreen() {
  return <InfoPage page="policy" sections={['stored', 'leaves', 'noTracking', 'reminders', 'files', 'delete', 'teens', 'server', 'consultation', 'contact', 'changes']} />;
}
