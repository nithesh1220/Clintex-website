import * as THREE from 'three';

export interface ProceduralTextureSet {
  floorGridMap: THREE.CanvasTexture;
  brushedBumpMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Etched architectural coordinate floor grid (sRGB color map)
  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = 512;
  floorCanvas.height = 512;
  const fCtx = floorCanvas.getContext('2d');
  if (fCtx) {
    fCtx.fillStyle = '#0D1016';
    fCtx.fillRect(0, 0, 512, 512);

    // Subtle brushed slate variation
    for (let i = 0; i < 180; i++) {
      const y = (i * 2.85) % 512;
      fCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.014)' : 'rgba(0,0,0,0.04)';
      fCtx.fillRect(0, y, 512, 1);
    }

    // Fine minor subdivisions
    fCtx.strokeStyle = 'rgba(154, 168, 190, 0.075)';
    fCtx.lineWidth = 1;
    for (let step = 0; step <= 512; step += 64) {
      fCtx.beginPath();
      fCtx.moveTo(step + 0.5, 0);
      fCtx.lineTo(step + 0.5, 512);
      fCtx.stroke();

      fCtx.beginPath();
      fCtx.moveTo(0, step + 0.5);
      fCtx.lineTo(512, step + 0.5);
      fCtx.stroke();
    }

    // Major architectural axis lines
    fCtx.strokeStyle = 'rgba(229, 160, 61, 0.14)';
    fCtx.lineWidth = 1.5;
    fCtx.strokeRect(0.75, 0.75, 510.5, 510.5);

    // Corner calibration ticks
    fCtx.fillStyle = 'rgba(229, 160, 61, 0.35)';
    fCtx.fillRect(0, 0, 10, 2);
    fCtx.fillRect(0, 0, 2, 10);
  }

  const floorGridMap = new THREE.CanvasTexture(floorCanvas);
  floorGridMap.colorSpace = THREE.SRGBColorSpace;
  floorGridMap.wrapS = THREE.RepeatWrapping;
  floorGridMap.wrapT = THREE.RepeatWrapping;
  floorGridMap.repeat.set(16, 16);
  floorGridMap.anisotropy = maxAnisotropy;

  // 2. Tileable brushed metal micro-relief grayscale bump map (linear space)
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bCtx = bumpCanvas.getContext('2d');
  if (bCtx) {
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 256, 256);

    for (let y = 0; y < 256; y++) {
      const shade = 112 + Math.floor(Math.sin(y * 1.7) * 14 + Math.cos(y * 0.43) * 10);
      bCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
      bCtx.fillRect(0, y, 256, 1);
    }

    for (let i = 0; i < 420; i++) {
      const x = (i * 53) % 256;
      const y = (i * 29) % 256;
      const w = 18 + (i % 48);
      const val = i % 2 === 0 ? 156 : 96;
      bCtx.fillStyle = `rgba(${val},${val},${val},0.35)`;
      bCtx.fillRect(x, y, w, 1);
    }
  }

  const brushedBumpMap = new THREE.CanvasTexture(bumpCanvas);
  brushedBumpMap.wrapS = THREE.RepeatWrapping;
  brushedBumpMap.wrapT = THREE.RepeatWrapping;
  brushedBumpMap.repeat.set(3, 3);
  brushedBumpMap.anisotropy = maxAnisotropy;

  // 3. Soft radial contact shadow map beneath central architectural stack
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const sCtx = shadowCanvas.getContext('2d');
  if (sCtx) {
    const grad = sCtx.createRadialGradient(128, 128, 12, 128, 128, 124);
    grad.addColorStop(0, 'rgba(3, 4, 7, 0.72)');
    grad.addColorStop(0.55, 'rgba(3, 4, 7, 0.34)');
    grad.addColorStop(1, 'rgba(3, 4, 7, 0)');
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, 256, 256);
  }

  const contactShadowMap = new THREE.CanvasTexture(shadowCanvas);
  contactShadowMap.colorSpace = THREE.SRGBColorSpace;

  return {
    floorGridMap,
    brushedBumpMap,
    contactShadowMap,
    dispose: () => {
      floorGridMap.dispose();
      brushedBumpMap.dispose();
      contactShadowMap.dispose();
    },
  };
}
