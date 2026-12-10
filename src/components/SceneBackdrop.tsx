import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  createArchitectureScene,
  type ArchitectureSceneHandle,
  type CameraMode,
  type CameraOrbitMetrics,
} from '../three/architectureScene';

export interface SceneBackdropController {
  rotateBy: (deltaAzimuth: number, deltaPolar: number) => void;
  zoomBy: (deltaDistance: number) => void;
  nudgeOnClick: (ndcX: number, ndcY: number) => void;
  resetView: () => void;
}

interface SceneBackdropProps {
  cameraMode: CameraMode;
  paused: boolean;
  inspectMode: boolean;
  onExitInspect: () => void;
}

export const SceneBackdrop = forwardRef<SceneBackdropController, SceneBackdropProps>(
  function SceneBackdrop({ cameraMode, paused, inspectMode, onExitInspect }, ref) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const rootRef = useRef<HTMLDivElement | null>(null);
    const handleRef = useRef<ArchitectureSceneHandle | null>(null);
    const stateRef = useRef({ cameraMode, paused, inspectMode });
    const [webglStatus, setWebglStatus] = useState<'loading' | 'ready' | 'lost' | 'unsupported'>('loading');

    stateRef.current = { cameraMode, paused, inspectMode };

    useImperativeHandle(
      ref,
      () => ({
        rotateBy(deltaAzimuth, deltaPolar) {
          handleRef.current?.rotateBy(deltaAzimuth, deltaPolar);
        },
        zoomBy(deltaDistance) {
          handleRef.current?.zoomBy(deltaDistance);
        },
        nudgeOnClick(ndcX, ndcY) {
          handleRef.current?.nudgeOnClick(ndcX, ndcY);
        },
        resetView() {
          handleRef.current?.resetView();
        },
      }),
      [],
    );

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const updateMetricsAttributes = (metrics: CameraOrbitMetrics) => {
        const el = rootRef.current;
        if (!el) return;
        el.dataset.orbitAzimuth = String(metrics.azimuthDeg);
        el.dataset.orbitPolar = String(metrics.polarDeg);
        el.dataset.orbitDistance = String(metrics.distance);
        el.dataset.orbitZoom = String(metrics.zoomPercent);
      };

      const sceneHandle = createArchitectureScene(
        container,
        {
          cameraMode: stateRef.current.cameraMode,
          paused: stateRef.current.paused,
          inspectMode: stateRef.current.inspectMode,
          scrollProgress: 0,
          pointerX: 0,
          pointerY: 0,
        },
        (status) => setWebglStatus(status),
        updateMetricsAttributes,
      );
      handleRef.current = sceneHandle;

      const handleResize = () => {
        sceneHandle?.resize(window.innerWidth, window.innerHeight);
      };

      const handleScroll = () => {
        const maxScroll = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight,
        );
        const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
        sceneHandle?.updateState({ scrollProgress: progress });
      };

      const handlePointerMove = (e: PointerEvent) => {
        const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
        const ny = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
        sceneHandle?.updateState({ pointerX: nx, pointerY: ny });
      };

      window.addEventListener('resize', handleResize, { passive: true });
      window.addEventListener('scroll', handleScroll, { passive: true });
      window.addEventListener('pointermove', handlePointerMove, { passive: true });
      handleScroll();

      return () => {
        window.removeEventListener('resize', handleResize);
        window.removeEventListener('scroll', handleScroll);
        window.removeEventListener('pointermove', handlePointerMove);
        sceneHandle?.dispose();
        handleRef.current = null;
      };
    }, []);

    useEffect(() => {
      handleRef.current?.updateState({ cameraMode, paused, inspectMode });
    }, [cameraMode, paused, inspectMode]);

    // Full-screen interactive mouse + touch orbit & pinch-zoom when Inspect Mode is active
    useEffect(() => {
      if (!inspectMode) return;
      const surface = rootRef.current;
      if (!surface) return;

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
          surface.setPointerCapture?.(e.pointerId);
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
        handleRef.current?.rotateBy(-dx * 0.0085, -dy * 0.0065);
      };

      const onPointerUp = (e: PointerEvent) => {
        if (!dragging) return;
        dragging = false;
        try {
          if (surface.hasPointerCapture?.(e.pointerId)) {
            surface.releasePointerCapture?.(e.pointerId);
          }
        } catch {
          // Ignore already-released pointer captures
        }
        if (totalTravel < 6) {
          const ndcX = (startX / Math.max(1, window.innerWidth)) * 2 - 1;
          const ndcY = -((startY / Math.max(1, window.innerHeight)) * 2 - 1);
          handleRef.current?.nudgeOnClick(ndcX, ndcY);
        }
      };

      const onWheel = (e: WheelEvent) => {
        e.preventDefault();
        const delta = Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY) * 0.012, 1.3);
        handleRef.current?.zoomBy(delta);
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
            const diff = lastPinchDist - dist;
            handleRef.current?.zoomBy(diff * 0.032);
          }
          lastPinchDist = dist;
        }
      };

      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onExitInspect();
        if (e.key === '+' || e.key === '=') handleRef.current?.zoomBy(-1.1);
        if (e.key === '-' || e.key === '_') handleRef.current?.zoomBy(1.1);
        if (e.key === 'ArrowLeft') handleRef.current?.rotateBy(0.28, 0);
        if (e.key === 'ArrowRight') handleRef.current?.rotateBy(-0.28, 0);
        if (e.key === 'ArrowUp') handleRef.current?.rotateBy(0, -0.18);
        if (e.key === 'ArrowDown') handleRef.current?.rotateBy(0, 0.18);
      };

      surface.addEventListener('pointerdown', onPointerDown);
      surface.addEventListener('pointermove', onPointerMove);
      surface.addEventListener('pointerup', onPointerUp);
      surface.addEventListener('pointercancel', onPointerUp);
      surface.addEventListener('wheel', onWheel, { passive: false });
      surface.addEventListener('touchstart', onTouchStart, { passive: true });
      surface.addEventListener('touchmove', onTouchMove, { passive: false });
      window.addEventListener('keydown', onKeyDown);

      return () => {
        surface.removeEventListener('pointerdown', onPointerDown);
        surface.removeEventListener('pointermove', onPointerMove);
        surface.removeEventListener('pointerup', onPointerUp);
        surface.removeEventListener('pointercancel', onPointerUp);
        surface.removeEventListener('wheel', onWheel);
        surface.removeEventListener('touchstart', onTouchStart);
        surface.removeEventListener('touchmove', onTouchMove);
        window.removeEventListener('keydown', onKeyDown);
      };
    }, [inspectMode, onExitInspect]);

    return (
      <div
        ref={rootRef}
        className={`fixed inset-0 overflow-hidden bg-[#090B0E] ${
          inspectMode
            ? 'z-40 pointer-events-auto cursor-grab active:cursor-grabbing touch-none select-none'
            : 'z-0 pointer-events-none'
        }`}
        data-testid="scene-3d-backdrop"
        data-scene-status={webglStatus}
        data-camera-mode={cameraMode}
        data-scene-paused={String(paused)}
        data-inspect-mode={String(inspectMode)}
      >
        {/* Dedicated empty WebGL mount container */}
        <div ref={mountRef} className="w-full h-full" data-testid="scene-3d-canvas" />

        {/* Graceful non-WebGL architectural gradient fallback */}
        {(webglStatus === 'unsupported' || webglStatus === 'lost') && (
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_72%_38%,rgba(229,160,61,0.14),transparent_46%),radial-gradient(circle_at_25%_75%,rgba(141,182,220,0.10),transparent_52%)]" />
        )}

        {/* Legibility scrim fades away in 360° Inspect Mode so the 3D scene is 100% vivid */}
        {!inspectMode && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(9,11,14,0.82)_0%,rgba(9,11,14,0.44)_46%,rgba(9,11,14,0.12)_100%)]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-[linear-gradient(180deg,rgba(9,11,14,0)_0%,rgba(9,11,14,0.88)_100%)]"
            />
          </>
        )}
      </div>
    );
  },
);
