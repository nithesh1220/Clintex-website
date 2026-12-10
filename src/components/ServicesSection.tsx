import { ArrowUpRight } from 'lucide-react';
import { STUDIO_SERVICES, type StudioService } from '../data/studioData';

interface ServicesSectionProps {
  onSelectServiceForQuote: (service: StudioService) => void;
}

export function ServicesSection({ onSelectServiceForQuote }: ServicesSectionProps) {
  return (
    <section
      id="services"
      className="relative z-10 scroll-mt-16 border-t border-white/10 bg-[#090B0E]/92 md:bg-[#090B0E]/84 py-20 sm:py-24"
    >
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#E5A03D] mb-3">Core Capabilities</p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F5F7]">
            End-to-end engineering from data schema to interface.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[#A4AEBC]">
            Every engagement pairs senior backend architects and product engineers into a
            single delivery squad—eliminating handoff gaps between infrastructure, APIs,
            and frontend execution.
          </p>
        </div>

        {/* Asymmetric bento grid: Row 1 (2+1), Row 2 (1+2), Row 3 (3 full-width horizontal anchor) */}
        <div className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {STUDIO_SERVICES.map((service, idx) => {
            const isFullWidth = idx === STUDIO_SERVICES.length - 1;
            const isWide = service.span === 'wide';

            if (isFullWidth) {
              return (
                <article
                  key={service.id}
                  className="lg:col-span-3 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 rounded-xl border border-white/10 bg-[#10141B]/95 p-6 sm:p-7 transition-colors duration-150 hover:border-white/20"
                >
                  <div className="lg:col-span-5 flex flex-col justify-between">
                    <div>
                      <h3 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#F4F5F7]">
                        <span className="font-mono text-sm font-normal text-[#E5A03D] mr-2.5 tabular-nums">
                          {service.index}.
                        </span>
                        {service.title}
                      </h3>
                      <p className="mt-3.5 text-sm sm:text-[15px] leading-relaxed text-[#B2BAC7]">
                        {service.summary}
                      </p>
                    </div>
                    <p className="mt-6 font-mono text-xs text-[#8893A4]">
                      {service.stack.join(' · ')}
                    </p>
                  </div>

                  <div className="lg:col-span-7 flex flex-col justify-between border-t border-white/8 pt-5 lg:border-t-0 lg:border-l lg:border-white/8 lg:pt-0 lg:pl-8">
                    <ul className="space-y-2.5 text-sm text-[#95A0B0]">
                      {service.deliverables.map((item) => (
                        <li key={item} className="leading-snug">
                          <span aria-hidden="true" className="mr-2 text-[#E5A03D]">
                            —
                          </span>
                          {item}
                        </li>
                      ))}
                    </ul>

                    <div className="mt-6 flex items-center justify-end border-t border-white/8 pt-4">
                      <button
                        type="button"
                        onClick={() => onSelectServiceForQuote(service)}
                        aria-label={`Include ${service.title} in quote`}
                        className="inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold text-[#E5A03D] whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#F4BE6A] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E5A03D]"
                      >
                        <span>Include in Quote</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            }

            return (
              <article
                key={service.id}
                className={`flex flex-col justify-between rounded-xl border border-white/10 bg-[#10141B]/95 p-6 sm:p-7 transition-colors duration-150 hover:border-white/20 ${
                  isWide ? 'lg:col-span-2' : 'lg:col-span-1'
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#F4F5F7]">
                      <span className="font-mono text-sm font-normal text-[#E5A03D] mr-2.5 tabular-nums">
                        {service.index}.
                      </span>
                      {service.title}
                    </h3>
                  </div>

                  <p className="mt-3.5 text-sm sm:text-[15px] leading-relaxed text-[#B2BAC7]">
                    {service.summary}
                  </p>

                  <ul className="mt-5 space-y-2 border-t border-white/8 pt-4 text-sm text-[#95A0B0]">
                    {service.deliverables.map((item) => (
                      <li key={item} className="leading-snug">
                        <span aria-hidden="true" className="mr-2 text-[#E5A03D]">
                          —
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/8 pt-4">
                  <p className="font-mono text-xs text-[#8893A4]">
                    {service.stack.join(' · ')}
                  </p>

                  <button
                    type="button"
                    onClick={() => onSelectServiceForQuote(service)}
                    aria-label={`Include ${service.title} in quote`}
                    className="inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold text-[#E5A03D] whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#F4BE6A] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E5A03D]"
                  >
                    <span>Include in Quote</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
