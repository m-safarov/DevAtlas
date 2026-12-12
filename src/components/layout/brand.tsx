import Link from 'next/link';
import Image from 'next/image';
import { BRAND_NAME } from '@/lib/brand';

export function Brand({ variant = 'app' }: { variant?: 'app' | 'public' | 'auth' }) {
  const className =
    variant === 'app' ? 'brand' : variant === 'public' ? 'public-brand' : 'auth-brand';
  return (
    <Link
      href={variant === 'app' ? '/courses' : '/'}
      transitionTypes={variant === 'app' ? ['nav-fade'] : undefined}
      className={className}
      aria-label={BRAND_NAME}
    >
      <Image className="brand-icon" src="/icon.svg" width={39} height={39} alt="" unoptimized />
      <span>
        Dev<span className="brand-light">Atlas</span>
      </span>
    </Link>
  );
}
