import { useEffect, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import type { CaseStudy } from '../data/studioData';

interface CaseStudyModalProps {
  study: CaseStudy | null;
  onClose: () => void;
  onConfigureSimilar: (study: CaseStudy) => void;
}

export function CaseStudyModal({
  study,
  onClose,
  onConfigureSimilar,
}: CaseStudyModalProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [study?.id]);

  useEffect(() => {
    if (!study) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [study, onClose]);

  if (!study) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-study-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-4 sm:p-6 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative my-auto w-full max-w-3xl rounded-xl border border-white/15 bg-[#10141B] text-[#F4F5F7] overflow-hidden">
        {/* Header bar */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-5">
          <div>
            <p className="text-xs text-[#9AA4B4]">
              <span>{study.client}</span>
              <span aria-hidden="true" className="mx-2 text-white/30">
                ·
              </span>
              <span>{study.sector}</span>
              <span aria-hidden="true" className="mx-2 text-white/30">
                ·
              </span>
              <span className="font-mono tabular-nums">{study.duration}</span>
              <span aria-hidden="true" className="mx-2 text-white/30">
                ·
              </span>
              <span className="font-mono tabular-nums">{study.year}</span>
            </p>
            <h3
              id="case-study-modal-title"
              className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-[#F4F5F7]"
            >
              {study.title}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close case study details"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-white/12 bg-[#161B24] text-[#D2D8E1] transition-colors hover:bg-white/10 hover:text-[#F4F5F7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A03D]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="max-h-[75vh] overflow-y-auto px-6 py-6 space-y-6">
          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg border border-white/10 bg-[#151A23]">
            {!imgFailed ? (
              <img
                src={study.imageUrl}
                alt={study.imageAlt}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_30%_30%,rgba(229,160,61,0.16),transparent_60%)] p-6 text-center">
                <p className="font-display text-lg text-[#D2D8E1]">{study.title}</p>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#090B0E]/90 via-[#090B0E]/50 to-transparent px-5 py-4">
              <p className="font-mono tabular-nums text-sm sm:text-base font-medium text-[#F4F5F7]">
                <span>{study.headlineMetric}</span>
                <span aria-hidden="true" className="mx-2.5 text-white/40">
                  ·
                </span>
                <span className="text-[#E5A03D]">{study.secondaryMetric}</span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="text-sm font-semibold text-[#F4F5F7]">Engineering Challenge</h4>
              <p className="mt-2 text-sm leading-relaxed text-[#B2BAC7]">{study.challenge}</p>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[#F4F5F7]">System Architecture</h4>
              <p className="mt-2 text-sm leading-relaxed text-[#B2BAC7]">
                {study.architecture}
              </p>
            </div>
          </div>

          <div className="border-t border-white/10 pt-5">
            <h4 className="text-sm font-semibold text-[#F4F5F7]">Verified Production Outcomes</h4>
            <ul className="mt-3 space-y-2 text-sm text-[#C3CBD6]">
              {study.outcomes.map((outcome) => (
                <li key={outcome} className="leading-relaxed">
                  <span aria-hidden="true" className="mr-2 text-[#E5A03D]">
                    —
                  </span>
                  {outcome}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
            <p className="font-mono text-xs text-[#8C96A6]">
              Stack: {study.stack.join(' · ')}
            </p>
            <button
              type="button"
              onClick={() => onConfigureSimilar(study)}
              className="inline-flex min-h-11 items-center gap-2 rounded-md bg-[#E5A03D] px-5 py-2.5 text-sm font-semibold text-[#090B0E] whitespace-nowrap shrink-0 transition-colors hover:bg-[#EEB156] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A03D]"
            >
              <span>Configure Similar Project</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
