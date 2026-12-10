/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { AboutSection } from './components/AboutSection';
import { CaseStudyModal } from './components/CaseStudyModal';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { PortfolioSection } from './components/PortfolioSection';
import { QuoteSection } from './components/QuoteSection';
import {
  SceneBackdrop,
  type SceneBackdropController,
} from './components/SceneBackdrop';
import { ServicesSection } from './components/ServicesSection';
import {
  TestimonialsSection,
  type ConsumerRequirementSelection,
} from './components/TestimonialsSection';
import type { CaseStudy, StudioService } from './data/studioData';
import type { CameraMode } from './three/architectureScene';
import { DEFAULT_QUOTE_CONFIG, type QuoteConfig } from './utils/quoteEngine';

const INSPECT_PRESETS: { id: CameraMode; label: string }[] = [
  { id: 'orbit', label: 'Orbit' },
  { id: 'architecture', label: 'Elevation' },
  { id: 'blueprint', label: 'Low Angle' },
];

export default function App() {
  const sceneRef = useRef<SceneBackdropController | null>(null);
  const [cameraMode, setCameraMode] = useState<CameraMode>('orbit');
  const [scenePaused, setScenePaused] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [inspectMode, setInspectMode] = useState(false);
  const [activeCaseStudy, setActiveCaseStudy] = useState<CaseStudy | null>(null);
  const [quoteConfig, setQuoteConfig] = useState<QuoteConfig>(DEFAULT_QUOTE_CONFIG);
  const [presetNotice, setPresetNotice] = useState<string | null>(null);
  const [draftRequirements, setDraftRequirements] = useState<string | null>(null);

  useEffect(() => {
    if (activeCaseStudy || inspectMode) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [activeCaseStudy, inspectMode]);

  const scrollToQuote = () => {
    const el = document.getElementById('quote');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectServiceForQuote = (service: StudioService) => {
    setQuoteConfig((prev) => ({
      ...prev,
      projectType: service.presetProjectType,
      modules: Array.from(new Set([...prev.modules, ...service.presetModules])),
    }));
    setPresetNotice(`Added "${service.title}" architecture and modules to your quote.`);
    scrollToQuote();
  };

  const handleConfigureSimilarCaseStudy = (study: CaseStudy) => {
    setQuoteConfig((prev) => ({
      ...prev,
      projectType: study.presetProjectType,
      complexity: study.presetComplexity,
      modules: [...study.presetModules],
    }));
    setPresetNotice(
      `Pre-configured scope based on "${study.title}" (${study.sector}).`,
    );
    setActiveCaseStudy(null);
    window.setTimeout(scrollToQuote, 60);
  };

  const handleApplyConsumerRequirements = (selection: ConsumerRequirementSelection) => {
    setQuoteConfig((prev) => ({
      ...prev,
      projectType: selection.projectType,
      complexity: selection.complexity,
      modules: [...selection.modules],
    }));
    setDraftRequirements(selection.requirementsText);
    setPresetNotice(
      `Loaded your "${selection.presetLabel}" requirements into the live quote calculator.`,
    );
    scrollToQuote();
  };

  const handleConsumeDraftRequirements = useCallback(() => {
    setDraftRequirements(null);
  }, []);

  const handleExitInspect = useCallback(() => {
    setInspectMode(false);
  }, []);

  return (
    <div className="relative min-h-screen bg-[#090B0E] text-[#F4F5F7]">
      <SceneBackdrop
        ref={sceneRef}
        cameraMode={cameraMode}
        paused={scenePaused}
        inspectMode={inspectMode}
        onExitInspect={handleExitInspect}
      />

      {/* Full-viewport 360° 3D Inspect Mode bottom dock (zero central occlusion) */}
      {inspectMode && (
        <div className="pointer-events-none fixed inset-0 z-50 flex flex-col justify-between p-4 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="pointer-events-auto rounded-lg border border-white/12 bg-[#0E1117]/92 px-4 py-2.5">
              <p className="font-display text-sm font-semibold text-[#F4F5F7]">
                Interactive 360° Architecture View
              </p>
              <p className="mt-0.5 text-xs text-[#9AA4B4]">
                Drag or click anywhere to rotate 360° · Scroll or pinch to zoom in/out
              </p>
            </div>

            <button
              type="button"
              onClick={handleExitInspect}
              aria-label="Exit full screen 3D view"
              className="pointer-events-auto inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-white/15 bg-[#0E1117]/95 px-4 py-2 text-xs font-semibold text-[#F4F5F7] hover:bg-[#1A202B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A03D]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span>Exit 360° View</span>
            </button>
          </div>

          <div className="flex justify-center">
            <div
              role="group"
              aria-label="Full screen 3D controls"
              className="pointer-events-auto inline-flex flex-wrap items-center gap-1 rounded-xl border border-white/14 bg-[#0E1117]/94 p-1.5"
            >
              {INSPECT_PRESETS.map((preset) => {
                const active = cameraMode === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCameraMode(preset.id)}
                    className={`min-h-9 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-[#222936] text-[#F4F5F7]'
                        : 'text-[#9AA4B4] hover:text-[#F4F5F7]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}

              <span aria-hidden="true" className="mx-1 h-4 w-px bg-white/15" />

              <button
                type="button"
                aria-label="Zoom in 3D view"
                onClick={() => sceneRef.current?.zoomBy(-1.4)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[#F4F5F7] hover:bg-white/10"
              >
                <ZoomIn className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Zoom out 3D view"
                onClick={() => sceneRef.current?.zoomBy(1.4)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[#F4F5F7] hover:bg-white/10"
              >
                <ZoomOut className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Reset 3D view"
                onClick={() => sceneRef.current?.resetView()}
                className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[#F4F5F7] hover:bg-white/10"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <span aria-hidden="true" className="mx-1 h-4 w-px bg-white/15" />

              <button
                type="button"
                onClick={() => setScenePaused((prev) => !prev)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-[#D2D8E1] hover:bg-white/10"
              >
                {scenePaused ? (
                  <>
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Resume</span>
                  </>
                ) : (
                  <>
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <div
        className={`relative z-10 flex min-h-screen flex-col transition-opacity duration-200 ${
          inspectMode ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        <Header />

        <main className="flex-1">
          <HeroSection
            cameraMode={cameraMode}
            scenePaused={scenePaused}
            onCameraModeChange={setCameraMode}
            onTogglePause={() => setScenePaused((prev) => !prev)}
            onRotate3D={(dAz, dPol) => sceneRef.current?.rotateBy(dAz, dPol)}
            onZoom3D={(dDist) => sceneRef.current?.zoomBy(dDist)}
            onClick3D={(x, y) => sceneRef.current?.nudgeOnClick(x, y)}
            onReset3D={() => sceneRef.current?.resetView()}
            onEnterInspect3D={() => setInspectMode(true)}
          />
          <ServicesSection onSelectServiceForQuote={handleSelectServiceForQuote} />
          <PortfolioSection onSelectCaseStudy={setActiveCaseStudy} />
          <TestimonialsSection
            onInspectCaseStudy={setActiveCaseStudy}
            onApplyConsumerRequirements={handleApplyConsumerRequirements}
          />
          <QuoteSection
            config={quoteConfig}
            presetNotice={presetNotice}
            draftRequirements={draftRequirements}
            onConfigChange={setQuoteConfig}
            onResetPreset={() => setPresetNotice(null)}
            onConsumeDraftRequirements={handleConsumeDraftRequirements}
          />
          <AboutSection />
        </main>

        <Footer />
      </div>

      <CaseStudyModal
        study={activeCaseStudy}
        onClose={() => setActiveCaseStudy(null)}
        onConfigureSimilar={handleConfigureSimilarCaseStudy}
      />
    </div>
  );
}
