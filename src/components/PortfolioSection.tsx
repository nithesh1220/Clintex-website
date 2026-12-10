import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import {
  PORTFOLIO_CASE_STUDIES,
  type CaseStudy,
  type PortfolioCategory,
} from '../data/studioData';

interface PortfolioSectionProps {
  onSelectCaseStudy: (study: CaseStudy) => void;
}

const FILTER_OPTIONS: { id: PortfolioCategory; label: string }[] = [
  { id: 'all', label: 'All Work' },
  { id: 'fintech', label: 'FinTech & Data' },
  { id: 'saas', label: 'SaaS Platforms' },
  { id: 'infrastructure', label: 'Infrastructure' },
];

function CaseStudyCard({
  study,
  onSelect,
}: {
  study: CaseStudy;
  onSelect: (study: CaseStudy) => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#10141B]/95 transition-colors duration-150 hover:border-white/22">
      {/* 4:3 visual media frame with measured contrast scrim */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#151A23]">
        {!imgFailed ? (
          <img
            src={study.imageUrl}
            alt={study.imageAlt}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 ease-out hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-[radial-gradient(circle_at_35%_35%,rgba(229,160,61,0.16),transparent_60%)] p-6 text-center">
            <p className="font-display text-lg font-medium text-[#E2E7EF]">
              {study.title}
            </p>
            <p className="mt-1 text-xs text-[#9AA4B4]">{study.sector}</p>
          </div>
        )}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#090B0E]/90 via-[#090B0E]/45 to-transparent"
        />
        <div className="absolute inset-x-0 bottom-0 px-6 pb-4">
          <p className="font-mono tabular-nums text-sm font-medium text-[#F4F5F7]">
            <span>{study.headlineMetric}</span>
            <span aria-hidden="true" className="mx-2 text-white/40">
              ·
            </span>
            <span className="text-[#E5A03D]">{study.secondaryMetric}</span>
          </p>
        </div>
      </div>

      {/* Card body */}
      <div className="flex flex-1 flex-col justify-between p-6">
        <div>
          <p className="text-xs text-[#8C96A6]">
            <span>{study.client}</span>
            <span aria-hidden="true" className="mx-2 text-white/30">
              ·
            </span>
            <span>{study.sector}</span>
            <span aria-hidden="true" className="mx-2 text-white/30">
              ·
            </span>
            <span className="font-mono tabular-nums">{study.year}</span>
          </p>

          <h3 className="mt-2 font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#F4F5F7]">
            {study.title}
          </h3>

          <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-[#B2BAC7]">
            {study.summary}
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/8 pt-4">
          <p className="font-mono text-xs text-[#8893A4]">
            {study.stack.join(' · ')}
          </p>

          <button
            type="button"
            onClick={() => onSelect(study)}
            aria-label={`Read case study for ${study.title}`}
            className="inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold text-[#F4F5F7] whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#E5A03D] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E5A03D]"
          >
            <span>Read Case Study</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}

export function PortfolioSection({ onSelectCaseStudy }: PortfolioSectionProps) {
  const [activeCategory, setActiveCategory] = useState<PortfolioCategory>('all');

  const visibleStudies =
    activeCategory === 'all'
      ? PORTFOLIO_CASE_STUDIES
      : PORTFOLIO_CASE_STUDIES.filter((study) => study.category === activeCategory);

  return (
    <section
      id="portfolio"
      className="relative z-10 scroll-mt-16 border-t border-white/10 bg-[#090B0E]/92 md:bg-[#090B0E]/86 py-20 sm:py-24"
    >
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#E5A03D] mb-3">Selected Work</p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F5F7]">
              Production systems measured by operational impact.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div
              role="group"
              aria-label="Filter portfolio by category"
              className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-[#10141B] p-1"
            >
              {FILTER_OPTIONS.map((option) => {
                const active = activeCategory === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setActiveCategory(option.id)}
                    className={`min-h-9 rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#E5A03D] ${
                      active
                        ? 'bg-[#222936] text-[#F4F5F7]'
                        : 'text-[#9AA4B4] hover:text-[#F4F5F7]'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            <span
              data-testid="portfolio-count"
              className="font-mono tabular-nums text-xs text-[#8C96A6] whitespace-nowrap"
            >
              {visibleStudies.length}{' '}
              {visibleStudies.length === 1 ? 'project' : 'projects'}
            </span>
          </div>
        </div>

        <div
          data-testid="portfolio-grid"
          className="mt-12 grid grid-cols-1 lg:grid-cols-2 gap-8"
        >
          {visibleStudies.map((study) => (
            <CaseStudyCard
              key={study.id}
              study={study}
              onSelect={onSelectCaseStudy}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
