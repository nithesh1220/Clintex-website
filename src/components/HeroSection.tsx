import { useEffect, useRef } from 'react';
import {
  ArrowRight,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { HERO_METRICS } from '../data/studioData';
import type { CameraMode } from '../three/architectureScene';

interface HeroSectionProps {
  cameraMode: CameraMode;
  scenePaused: boolean;
  onCameraModeChange: (mode: CameraMode) => void;
  onTogglePause: () => void;
  onRotate3D: (deltaAzimuth: number, deltaPolar: number) => void;
  onZoom3D: (deltaDistance: number) => void;
  onClick3D: (ndcX: number, ndcY: number) => void;
  onReset3D: () => void;
  onEnterInspect3D: () => void;
}

const CAMERA_PRESETS: { id: CameraMode; label: string }[] = [
  { id: 'orbit', label: 'Orbit' },
  { id: 'architecture', label: 'Elevation' },
  { id: 'blueprint', label: 'Low Angle' },
];

export function HeroSection({
  cameraMode,
  scenePaused,
  onCameraModeChange,
  onTogglePause,
  onRotate3D,
  onZoom3D,
  onClick3D,
  onReset3D,
  onEnterInspect3D,
}: HeroSectionProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const callbacksRef = useRef({ onRotate3D, onZoom3D, onClick3D });
  callbacksRef.current = { onRotate3D, onZoom3D, onClick3D };

  // Bind mouse drag, click-to-spin, mousewheel zoom, and 1-finger drag / 2-finger pinch zoom directly on the Hero 3D stage
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    let dragging = false;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastY = 0;
    let totalTravel = 0;
    let lastPinchDist = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      lastX = e.clientX;
      lastY = e.clientY;
      totalTravel = 0;
      try {
        stage.setPointerCapture?.(e.pointerId);
      } catch {
        // Synthetic or non-capturable pointer events do not require capture
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      totalTravel += Math.hypot(dx, dy);
      callbacksRef.current.onRotate3D(-dx * 0.0095, -dy * 0.007);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      try {
        if (stage.hasPointerCapture?.(e.pointerId)) {
          stage.releasePointerCapture?.(e.pointerId);
        }
      } catch {
        // Ignore already-released pointer captures
      }
      if (totalTravel < 6) {
        const ndcX = (startX / Math.max(1, window.innerWidth)) * 2 - 1;
        const ndcY = -((startY / Math.max(1, window.innerHeight)) * 2 - 1);
        callbacksRef.current.onClick3D(ndcX, ndcY);
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY) * 0.012, 1.25);
      callbacksRef.current.onZoom3D(delta);
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        dragging = false;
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        lastPinchDist = Math.hypot(dx, dy);
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        e.preventDefault();
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        if (lastPinchDist > 0) {
          callbacksRef.current.onZoom3D((lastPinchDist - dist) * 0.032);
        }
        lastPinchDist = dist;
      }
    };

    stage.addEventListener('pointerdown', onPointerDown);
    stage.addEventListener('pointermove', onPointerMove);
    stage.addEventListener('pointerup', onPointerUp);
    stage.addEventListener('pointercancel', onPointerUp);
    stage.addEventListener('wheel', onWheel, { passive: false });
    stage.addEventListener('touchstart', onTouchStart, { passive: true });
    stage.addEventListener('touchmove', onTouchMove, { passive: false });

    return () => {
      stage.removeEventListener('pointerdown', onPointerDown);
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerup', onPointerUp);
      stage.removeEventListener('pointercancel', onPointerUp);
      stage.removeEventListener('wheel', onWheel);
      stage.removeEventListener('touchstart', onTouchStart);
      stage.removeEventListener('touchmove', onTouchMove);
    };
  }, []);

  return (
    <section
      id="top"
      className="relative z-10 pt-14 pb-20 sm:pt-20 sm:pb-24 lg:pt-24 lg:pb-28"
    >
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        {/* Main Hero Split: left editorial statement, right interactive 360° 3D viewport stage */}
        <div className="grid grid-cols-1 lg:grid-cols-12 lg:items-stretch gap-10 lg:gap-8 min-h-[450px] lg:min-h-[500px]">
          <div className="lg:col-span-6 flex flex-col justify-center max-w-2xl">
            <p className="text-xs sm:text-sm font-medium text-[#A4AEBC] tracking-wide mb-5">
              <span>Full-Stack Engineering Studio</span>
              <span aria-hidden="true" className="mx-2 text-white/30">
                ·
              </span>
              <span>Salem, Tamil Nadu, India</span>
            </p>

            <h1 className="font-display text-[clamp(2.35rem,4.4vw,3.75rem)] font-semibold leading-[1.06] tracking-[-0.025em] text-[#F4F5F7]">
              Full-stack software engineered for scale and longevity.
            </h1>

            <p className="mt-6 max-w-xl text-base sm:text-lg leading-relaxed text-[#BCC4D0]">
              We architect, build, and ship production web platforms, UPI-ready commerce
              engines, and cloud infrastructure for Indian and global teams at fair,
              transparent pricing.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-5">
              <a
                href="#quote"
                className="inline-flex min-h-11 items-center gap-2 rounded-md bg-[#E5A03D] px-6 py-3 text-sm font-semibold text-[#090B0E] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#EEB156] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A03D]"
              >
                <span>Configure Project Quote</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>

              <a
                href="#portfolio"
                className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-[#D6DCE5] whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#F4F5F7] hover:underline hover:underline-offset-8 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E5A03D]"
              >
                Explore Selected Work
              </a>
            </div>
          </div>

          {/* Right column: unobstructed interactive 360° touch/mouse drag & zoom stage over live 3D sculpture */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-4">
            <div
              ref={stageRef}
              data-testid="scene-3d-stage"
              role="application"
              tabIndex={0}
              aria-label="Interactive 3D architecture model. Click or drag to rotate 360 degrees, scroll or pinch to zoom in and out."
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  onRotate3D(0.28, 0);
                } else if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  onRotate3D(-0.28, 0);
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  onRotate3D(0, -0.18);
                } else if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  onRotate3D(0, 0.18);
                } else if (e.key === '+' || e.key === '=') {
                  e.preventDefault();
                  onZoom3D(-1.1);
                } else if (e.key === '-' || e.key === '_') {
                  e.preventDefault();
                  onZoom3D(1.1);
                }
              }}
              className="relative flex-1 min-h-[260px] lg:min-h-[380px] rounded-xl cursor-grab active:cursor-grabbing touch-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A03D]"
            >
              <p className="pointer-events-none absolute top-2 right-1 text-[11px] font-mono text-[#9AA4B4]/85">
                Drag / Click 3D model to rotate 360° · Scroll / Pinch to zoom
              </p>
            </div>

            {/* Compact interactive 3D camera, zoom, and full-view controls */}
            <div className="flex justify-start lg:justify-end">
              <div
                role="group"
                aria-label="3D background view controls"
                className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-white/12 bg-[#0E1117]/92 p-1.5"
              >
                {CAMERA_PRESETS.map((preset) => {
                  const active = cameraMode === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onCameraModeChange(preset.id)}
                      className={`min-h-9 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#E5A03D] ${
                        active
                          ? 'bg-[#222936] text-[#F4F5F7]'
                          : 'text-[#9AA4B4] hover:text-[#F4F5F7]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}

                <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-white/12" />

                <button
                  type="button"
                  aria-label="Zoom in 3D view"
                  onClick={() => onZoom3D(-1.35)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[#D2D8E1] transition-colors hover:bg-white/8 hover:text-[#F4F5F7] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#E5A03D]"
                >
                  <ZoomIn className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Zoom out 3D view"
                  onClick={() => onZoom3D(1.35)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[#D2D8E1] transition-colors hover:bg-white/8 hover:text-[#F4F5F7] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#E5A03D]"
                >
                  <ZoomOut className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Reset 3D camera view"
                  onClick={onReset3D}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[#D2D8E1] transition-colors hover:bg-white/8 hover:text-[#F4F5F7] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#E5A03D]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-white/12" />

                <button
                  type="button"
                  aria-label={scenePaused ? 'Resume 3D motion' : 'Pause 3D motion'}
                  aria-pressed={scenePaused}
                  onClick={onTogglePause}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#D2D8E1] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-white/5 hover:text-[#F4F5F7] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#E5A03D]"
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

                <button
                  type="button"
                  aria-label="Open full screen 360 degree 3D inspect mode"
                  onClick={onEnterInspect3D}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-md bg-[#E5A03D]/15 px-2.5 py-1.5 text-xs font-medium text-[#E5A03D] whitespace-nowrap shrink-0 transition-colors hover:bg-[#E5A03D]/25 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#E5A03D]"
                >
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>360° View</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-column quantitative proof strip below hero split */}
        <div className="mt-16 border-t border-white/10 pt-8">
          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {HERO_METRICS.map((metric) => (
              <div key={metric.label} className="space-y-1.5">
                <dt className="text-xs font-medium text-[#9AA4B4]">{metric.label}</dt>
                <dd className="font-mono tabular-nums text-2xl sm:text-3xl font-medium tracking-tight text-[#F4F5F7]">
                  {metric.value}
                </dd>
                <p className="text-xs leading-relaxed text-[#848E9E]">{metric.context}</p>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
