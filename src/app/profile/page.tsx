import { ProfileOverview } from '@/components/account/profile-overview';
import { titleMetadata } from '@/lib/page-titles';

export function generateMetadata() {
  return titleMetadata('profile');
}

export default function ProfilePage() {
  return <ProfileOverview />;
}
