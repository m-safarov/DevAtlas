'use client';

import dynamic from 'next/dynamic';

// The flat workstation can render with the page; the WebGL stage still loads when visible.
export const LazyHeroScene = dynamic(() => import('./hero-scene').then((m) => m.HeroScene), {
  loading: () => <div className="h-[360px] w-full sm:h-[420px] lg:h-[540px]" aria-hidden="true" />,
});
