import Link from 'next/link';
import Image from 'next/image';
import { BRAND_NAME } from '@/lib/brand';

export function Brand({
  variant = 'app',
  onNavigate,
}: {
  variant?: 'app' | 'public' | 'auth' | 'rail';
  onNavigate?: () => void;
}) {
  const className = {
    app: 'brand',
    rail: 'rail-brand',
    public: 'public-brand',
    auth: 'auth-brand',
  }[variant];
  const workspace = variant === 'app' || variant === 'rail';
  return (
    <Link
      href={workspace ? '/courses' : '/'}
      onNavigate={onNavigate}
      transitionTypes={workspace ? ['nav-fade'] : undefined}
      className={`${className} atlas-wordmark`}
      aria-label={BRAND_NAME}
    >
      <Image className="brand-icon" src="/icon.svg" width={39} height={39} alt="" unoptimized />
      <span>{BRAND_NAME}</span>
    </Link>
  );
}
