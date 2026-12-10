import { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Check } from 'lucide-react';
import {
  CLIENT_TESTIMONIALS,
  CONSUMER_PROJECT_PRESETS,
  PORTFOLIO_CASE_STUDIES,
  type CaseStudy,
  type ConsumerProjectPreset,
} from '../data/studioData';
import {
  calculateCustomQuote,
  FEATURE_MODULES,
  formatCurrency,
  type ComplexityTierId,
  type FeatureModuleId,
  type ProjectTypeId,
} from '../utils/quoteEngine';

export interface ConsumerRequirementSelection {
  presetLabel: string;
  projectType: ProjectTypeId;
  complexity: ComplexityTierId;
  modules: FeatureModuleId[];
  requirementsText: string;
}

interface TestimonialsSectionProps {
  onInspectCaseStudy: (study: CaseStudy) => void;
  onApplyConsumerRequirements: (selection: ConsumerRequirementSelection) => void;
}

export function TestimonialsSection({
  onInspectCaseStudy,
  onApplyConsumerRequirements,
}: TestimonialsSectionProps) {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    CONSUMER_PROJECT_PRESETS[0].id,
  );
  const [selectedModules, setSelectedModules] = useState<FeatureModuleId[]>(
    CONSUMER_PROJECT_PRESETS[0].defaultModules,
  );
  const [customNote, setCustomNote] = useState('');

  const activePreset: ConsumerProjectPreset =
    CONSUMER_PROJECT_PRESETS.find((p) => p.id === selectedPresetId) ??
    CONSUMER_PROJECT_PRESETS[0];

  const handleSelectPreset = (preset: ConsumerProjectPreset) => {
    setSelectedPresetId(preset.id);
    setSelectedModules([...preset.defaultModules]);
  };

  const toggleEssentialModule = (id: FeatureModuleId) => {
    setSelectedModules((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const quickEstimate = useMemo(
    () =>
      calculateCustomQuote({
        projectType: activePreset.projectType,
        complexity: activePreset.complexity,
        modules: selectedModules,
        timeline: 'standard',
        support: 'handover',
      }),
    [activePreset, selectedModules],
  );

  const handleApplyToQuote = () => {
    const selectedModuleLabels = FEATURE_MODULES.filter((m) =>
      selectedModules.includes(m.id),
    ).map((m) => m.label);

    const summaryLines = [
      `Selected Project Need: ${activePreset.label}`,
      selectedModuleLabels.length > 0
        ? `Must-Have Features: ${selectedModuleLabels.join(', ')}`
        : 'Must-Have Features: Core essentials only (minimal scope)',
      customNote.trim()
        ? `Customer Notes: ${customNote.trim()}`
        : activePreset.sampleBrief,
    ];

    onApplyConsumerRequirements({
      presetLabel: activePreset.label,
      projectType: activePreset.projectType,
      complexity: activePreset.complexity,
      modules: [...selectedModules],
      requirementsText: summaryLines.join('\n'),
    });
  };

  return (
    <section
      id="testimonials"
      className="relative z-10 scroll-mt-16 border-t border-white/10 bg-[#090B0E]/92 md:bg-[#090B0E]/84 py-20 sm:py-24"
    >
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#E5A03D] mb-3">
            Client Testimonials &amp; Consumer Requirements
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F5F7]">
            Verified by Indian engineering and business leaders.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[#A4AEBC]">
            Every client engagement is judged on reliability after launch and honest pricing.
            Read what founders and ops leaders report, then pick only the essentials your
            own project needs below.
          </p>
        </div>

        {/* Client Testimonials Grid */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
          {CLIENT_TESTIMONIALS.map((item) => {
            const linkedStudy = PORTFOLIO_CASE_STUDIES.find(
              (s) => s.id === item.caseStudyId,
            );
            return (
              <figure
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#10141B]/95 p-6 sm:p-7"
              >
                <div>
                  <p className="font-mono tabular-nums text-xs text-[#E5A03D]">
                    {item.measuredOutcome}
                  </p>
                  <blockquote className="mt-4 text-[15px] sm:text-base leading-relaxed text-[#DDE3EC]">
                    &ldquo;{item.quote}&rdquo;
                  </blockquote>
                </div>

                <figcaption className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-white/8 pt-4">
                  <div>
                    <p className="text-sm font-semibold text-[#F4F5F7]">{item.author}</p>
                    <p className="mt-0.5 text-xs text-[#9AA4B4]">
                      <span>{item.role}</span>
                      <span aria-hidden="true" className="mx-1.5 text-white/30">
                        ·
                      </span>
                      <span>{item.organization}</span>
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-[#7D8798]">
                      {item.engagement}
                    </p>
                  </div>

                  {linkedStudy && (
                    <button
                      type="button"
                      onClick={() => onInspectCaseStudy(linkedStudy)}
                      aria-label={`View case study for ${linkedStudy.title}`}
                      className="inline-flex min-h-10 items-center gap-1 text-xs font-medium text-[#B8C1CE] whitespace-nowrap shrink-0 transition-colors hover:text-[#E5A03D] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E5A03D]"
                    >
                      <span>View Project</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </figcaption>
              </figure>
            );
          })}
        </div>

        {/* Consumer Requirements Quick Selector (Ask clients what project & minimal features they actually need) */}
        <div
          data-testid="consumer-requirements-picker"
          className="mt-12 rounded-xl border border-white/12 bg-[#10141B]/95 p-6 sm:p-8"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-white/10 pb-6">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-[#E5A03D]">
                Consumer Requirements Selector
              </p>
              <h3 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-[#F4F5F7]">
                Tell us what kind of project you need—pay only for what matters.
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#A4AEBC]">
                Choose your project type and keep only the features that are enough for your
                launch. We will load your exact minimal scope straight into the live quote
                calculator.
              </p>
            </div>
            <div className="shrink-0 text-left lg:text-right">
              <p className="text-xs text-[#8C96A6]">Estimated Essentials Range</p>
              <p
                data-testid="consumer-quick-estimate"
                className="mt-0.5 font-mono tabular-nums text-xl font-medium text-[#E5A03D]"
              >
                {formatCurrency(quickEstimate.minEstimate)} –{' '}
                {formatCurrency(quickEstimate.maxEstimate)}
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Step A: Pick consumer project type */}
            <div className="lg:col-span-6">
              <p className="text-xs font-semibold text-[#D2D8E1] mb-3">
                1. What type of software project do you want?
              </p>
              <div className="space-y-2.5">
                {CONSUMER_PROJECT_PRESETS.map((preset) => {
                  const selected = preset.id === activePreset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => handleSelectPreset(preset)}
                      className={`flex w-full flex-col items-start rounded-lg border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A03D] ${
                        selected
                          ? 'border-[#E5A03D] bg-[#E5A03D]/10 text-[#F4F5F7]'
                          : 'border-white/10 bg-[#141922] text-[#C8D0DC] hover:border-white/22'
                      }`}
                    >
                      <span className="text-sm font-semibold text-[#F4F5F7]">
                        {preset.label}
                      </span>
                      <span className="mt-0.5 text-xs leading-relaxed text-[#9AA4B4]">
                        {preset.summary}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step B: Pick only the must-have essentials */}
            <div className="lg:col-span-6 flex flex-col justify-between gap-5">
              <div>
                <p className="text-xs font-semibold text-[#D2D8E1] mb-3">
                  2. Keep only the features enough for your launch:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {FEATURE_MODULES.slice(0, 6).map((mod) => {
                    const checked = selectedModules.includes(mod.id);
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        aria-pressed={checked}
                        onClick={() => toggleEssentialModule(mod.id)}
                        className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A03D] ${
                          checked
                            ? 'border-[#E5A03D]/80 bg-[#E5A03D]/10 text-[#F4F5F7]'
                            : 'border-white/10 bg-[#141922] text-[#A4AEBC] hover:border-white/22'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            checked
                              ? 'border-[#E5A03D] bg-[#E5A03D] text-[#090B0E]'
                              : 'border-white/25 bg-transparent'
                          }`}
                        >
                          {checked && <Check className="h-3 w-3" />}
                        </span>
                        <span className="flex-1">
                          <span className="block text-xs font-medium text-[#F4F5F7]">
                            {mod.label}
                          </span>
                          <span className="font-mono tabular-nums text-[11px] text-[#E5A03D]">
                            +{formatCurrency(mod.cost)}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4">
                  <label
                    htmlFor="consumer-quick-note"
                    className="block text-xs font-medium text-[#C3CBD6] mb-1.5"
                  >
                    3. Specific requirement or note (optional)
                  </label>
                  <input
                    id="consumer-quick-note"
                    type="text"
                    value={customNote}
                    onChange={(e) => setCustomNote(e.target.value)}
                    placeholder="e.g., Just need product catalog, UPI payment, and WhatsApp order alert"
                    className="w-full min-h-11 rounded-md border border-white/15 bg-[#0C0F14] px-3.5 py-2.5 text-sm text-[#F4F5F7] placeholder:text-[#667082] focus:border-[#E5A03D] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
                <p className="text-xs text-[#8C96A6]">
                  {selectedModules.length === 0
                    ? 'Core essentials only — zero unnecessary extras'
                    : `${selectedModules.length} essential ${selectedModules.length === 1 ? 'module' : 'modules'} selected`}
                </p>
                <button
                  type="button"
                  onClick={handleApplyToQuote}
                  className="inline-flex min-h-11 items-center gap-2 rounded-md bg-[#E5A03D] px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#090B0E] whitespace-nowrap shrink-0 transition-colors hover:bg-[#EEB156] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A03D]"
                >
                  <span>Apply My Requirements to Quote</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
