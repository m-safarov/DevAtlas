import type { Metadata } from 'next';
import { CertificatesScreen } from '@/components/certificates/certificates-screen';

export const metadata: Metadata = {
  title: 'DevAtlas · Certificates',
};

export default function CertificatesPage() {
  return <CertificatesScreen />;
}
