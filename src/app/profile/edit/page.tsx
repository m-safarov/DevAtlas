import { ProfileEditor } from '@/components/account/profile-editor';
import { PROFILE_COPY } from '@/components/account/profile-copy';
import { getRequestLocale } from '@/lib/request-locale';

export async function generateMetadata() {
  return { title: PROFILE_COPY[await getRequestLocale()].edit };
}

export default function EditProfilePage() {
  return <ProfileEditor />;
}
