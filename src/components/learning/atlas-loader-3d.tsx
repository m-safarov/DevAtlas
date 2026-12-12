'use client';

import { SpatialMark } from '@/components/ui/spatial-mark';
import { ATLAS_LOADER_DIMENSIONS, AtlasLoaderMark, type AtlasLoaderSize } from './atlas-loader-mark';

export function AtlasLoader3D({
  size = 'md',
  className,
}: {
  size?: AtlasLoaderSize;
  className?: string;
}) {
  return (
    <SpatialMark size={ATLAS_LOADER_DIMENSIONS[size]} className={className}>
      <AtlasLoaderMark size={size} />
    </SpatialMark>
  );
}
