import { AccountRedirect } from '@/components/account/account-redirect';
import { titleMetadata } from '@/lib/page-titles';

export function generateMetadata() {
  return titleMetadata('signIn');
}

export default function LoginPage() {
  return <AccountRedirect label="openingLessons" />;
}
