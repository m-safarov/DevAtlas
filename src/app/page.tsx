import { Landing } from '@/app/landing';
import { publicMetadata } from '@/app/public-metadata';
export const dynamic = 'force-static';
export const metadata = publicMetadata('en', '/');
export default function Page() {
  return <Landing locale="en" />;
}
