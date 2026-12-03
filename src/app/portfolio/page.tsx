import type { Metadata } from 'next';
import { PortfolioScreen } from '@/components/portfolio/portfolio-screen';

export const metadata: Metadata = {
  title: 'DevAtlas · Portfolio & CV',
};

export default function PortfolioPage() {
  return <PortfolioScreen />;
}
