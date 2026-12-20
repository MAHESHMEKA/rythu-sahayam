import { Link } from 'react-router-dom';
import { ArrowRight, Sprout } from 'lucide-react';
import { Card, StatusBadge } from '../components/ui';

export interface PlaceholderPageProps {
  title: string;
  routePath: string;
  description: string;
  owner: 'frontend-farmer' | 'frontend-admin' | 'foundation';
}

export default function PlaceholderPage({
  title,
  routePath,
  description,
  owner,
}: PlaceholderPageProps) {
  return (
    <section className="rs-container py-12 sm:py-16">
      <Card padding="lg" className="max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-4">
          <span className="h-10 w-10 rounded-[10px] bg-[#EEFBF3] text-[#0E4D24] flex items-center justify-center">
            <Sprout className="h-5 w-5" aria-hidden="true" />
          </span>
          <StatusBadge tone="info">Route Ready: {routePath}</StatusBadge>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold text-[#161E18]">
          {title}
        </h1>
        <p className="mt-3 text-base text-[#434E46] leading-relaxed">
          {description}
        </p>

        <div className="mt-6 pt-5 border-t border-[#EFEAE0] flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-medium text-[#59645C]">
            Module Owner: {owner}
          </span>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/"
              className="min-h-[44px] px-4 rounded-[10px] border border-[#CFC8B8] text-sm font-semibold text-[#161E18] inline-flex items-center hover:bg-[#F5F1E8]"
            >
              Home
            </Link>
            <Link
              to="/schemes"
              className="min-h-[44px] px-4 rounded-[10px] bg-[#0E4D24] text-sm font-semibold text-white inline-flex items-center gap-1.5 hover:bg-[#092E16]"
            >
              <span>Explore Schemes</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </Card>
    </section>
  );
}
