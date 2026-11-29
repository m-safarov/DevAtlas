import { ProfileOverview } from '@/components/account/profile-overview';
import { ACCOUNT_COPY } from '@/lib/account-copy';
import { getRequestLocale } from '@/lib/request-locale';

export async function generateMetadata() {
  return { title: ACCOUNT_COPY[await getRequestLocale()].profile };
}

export default function ProfilePage() {
  return <ProfileOverview />;
}
