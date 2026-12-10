import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createProceduralTextures } from './proceduralTextures';

export type CameraMode = 'orbit' | 'architecture' | 'blueprint';

export interface SceneControlState {
  cameraMode: CameraMode;
  paused: boolean;
  inspectMode: boolean;
  scrollProgress: number;
  pointerX: number;
  pointerY: number;
}

export interface CameraOrbitMetrics {
  azimuthDeg: number;
  polarDeg: number;
  distance: number;
  zoomPercent: number;
}

export interface ArchitectureSceneHandle {
  updateState: (next: Partial<SceneControlState>) => void;
  rotateBy: (deltaAzimuth: number, deltaPolar: number) => void;
  zoomBy: (deltaDistance: number) => void;
  nudgeOnClick: (ndcX: number, ndcY: number) => void;
  resetView: () => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

// Pre-allocated scratch math helpers (zero GC inside animation loop)
const _dummyMatrix = new THREE.Matrix4();
const _dummyPos = new THREE.Vector3();
const _dummyQuat = new THREE.Quaternion();
const _dummyScale = new THREE.Vector3();
const _dummyEuler = new THREE.Euler();
const _camTargetPos = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _currentLookAt = new THREE.Vector3(2.4, 0.2, -2.0);
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();

const MIN_DISTANCE = 5.4;
const MAX_DISTANCE = 19.5;
const MIN_POLAR = 0.34;
const MAX_POLAR = 1.88;

const PRESET_SPHERICAL: Record<
  CameraMode,
  { azimuth: number; polar: number; distance: number }
> = {
  orbit: { azimuth: -0.22, polar: 1.38, distance: 12.6 },
  architecture: { azimuth: 0.38, polar: 1.06, distance: 12.2 },
  blueprint: { azimuth: -0.58, polar: 1.66, distance: 11.4 },
};

export function detectSoftwareWebGLFromContext(
  gl: WebGLRenderingContext | WebGL2RenderingContext | null,
): boolean {
  if (!gl) return true;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = String(
      gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '',
    );
    if (/SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr)) {
      return true;
    }
    const vendorStr = String(
      gl.getParameter(ext ? ext.UNMASKED_VENDOR_WEBGL : gl.VENDOR) ?? '',
    );
    if (/SwiftShader|Mesa|Software/i.test(vendorStr)) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function createChamferedOctagonShape(radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const sides = 8;
  for (let i = 0; i < sides; i++) {
    const angle = (i / sides) * Math.PI * 2 + Math.PI / 8;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, radius * 0.36, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  return shape;
}

function createRibShape(height: number, depth: number): THREE.Shape {
  const shape = new THREE.Shape();
  const halfH = height / 2;
  shape.moveTo(0, -halfH);
  shape.lineTo(depth, -halfH + 0.25);
  shape.lineTo(depth, halfH - 0.25);
  shape.lineTo(0, halfH);
  shape.lineTo(-0.08, halfH - 0.15);
  shape.lineTo(-0.08, -halfH + 0.15);
  shape.closePath();
  return shape;
}

export function createArchitectureScene(
  container: HTMLElement,
  initialState: SceneControlState,
  onStatusChange?: (status: 'ready' | 'lost' | 'unsupported') => void,
  onMetricsChange?: (metrics: CameraOrbitMetrics) => void,
): ArchitectureSceneHandle | null {
  const state: SceneControlState = { ...initialState };
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const width = Math.max(container.clientWidth, window.innerWidth || 1440);
  const height = Math.max(container.clientHeight, window.innerHeight || 900);

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
  } catch {
    onStatusChange?.('unsupported');
    return null;
  }

  const isSoftwareGl = detectSoftwareWebGLFromContext(renderer.getContext());

  const scene = new THREE.Scene();
  const bgColor = new THREE.Color('#090B0E');
  scene.background = bgColor;
  scene.fog = new THREE.FogExp2('#090B0E', 0.032);

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 140);

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.appendChild(renderer.domElement);

  // Studio environment reflections on every device
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envRoom = new RoomEnvironment();
  const envTarget = pmremGenerator.fromScene(envRoom, 0.04);
  scene.environment = envTarget.texture;
  envRoom.dispose();
  pmremGenerator.dispose();

  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
  const textures = createProceduralTextures(maxAnisotropy);

  // 3-point warm/cool lighting rig
  const keyLight = new THREE.DirectionalLight('#FFE4C4', 2.45);
  keyLight.position.set(9, 13, 8);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 36;
  keyLight.shadow.camera.left = -12;
  keyLight.shadow.camera.right = 12;
  keyLight.shadow.camera.top = 12;
  keyLight.shadow.camera.bottom = -12;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const hemiLight = new THREE.HemisphereLight('#8DB6DC', '#141923', 1.08);
  scene.add(hemiLight);

  const rimLight = new THREE.DirectionalLight('#9AC2E8', 1.3);
  rimLight.position.set(-10, 6, -9);
  scene.add(rimLight);

  const ASSEMBLY_ORIGIN = new THREE.Vector3(4.1, 0.35, -2.1);

  const coreAccentLight = new THREE.PointLight('#E5A03D', 2.6, 18, 2);
  coreAccentLight.position.set(ASSEMBLY_ORIGIN.x, ASSEMBLY_ORIGIN.y + 0.1, ASSEMBLY_ORIGIN.z + 0.3);
  scene.add(coreAccentLight);

  // Shared PBR Materials
  const graphiteChassisMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#19202B',
      roughness: 0.62,
      metalness: 0.48,
      bumpMap: textures.brushedBumpMap,
      bumpScale: 0.015,
    }),
  );

  const brushedTitaniumMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#637389',
      roughness: 0.24,
      metalness: 0.92,
      anisotropy: 0.78,
      bumpMap: textures.brushedBumpMap,
      bumpScale: 0.008,
    }),
  );

  const anodizedAmberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#DF9432',
      roughness: 0.24,
      metalness: 0.94,
      emissive: '#5C3408',
      emissiveIntensity: 0.38,
    }),
  );

  const opticalGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#B9CDE2',
      roughness: 0.14,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.12,
      ior: 1.52,
      thickness: 0.8,
      transmission: isSoftwareGl ? 0 : 0.82,
      transparent: isSoftwareGl,
      opacity: isSoftwareGl ? 0.28 : 1.0,
      depthWrite: !isSoftwareGl,
    }),
  );

  const darkSlatePillarMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#171C25',
      roughness: 0.68,
      metalness: 0.32,
      bumpMap: textures.brushedBumpMap,
      bumpScale: 0.012,
    }),
  );

  // Grounded Architectural Floor Plane + Contact Shadow
  const FLOOR_Y = -3.6;
  const floorGeo = trackGeo(new THREE.CircleGeometry(48, 64));
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      map: textures.floorGridMap,
      roughness: 0.84,
      metalness: 0.15,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    }),
  );
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = FLOOR_Y;
  floorMesh.receiveShadow = !isSoftwareGl;
  scene.add(floorMesh);

  const shadowDiscGeo = trackGeo(new THREE.CircleGeometry(4.5, 48));
  const shadowDiscMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    }),
  );
  const contactShadow = new THREE.Mesh(shadowDiscGeo, shadowDiscMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(ASSEMBLY_ORIGIN.x, FLOOR_Y + 0.025, ASSEMBLY_ORIGIN.z);
  scene.add(contactShadow);

  // Composite Hero Subject: Modular Full-Stack Architectural Assembly
  const heroAssembly = new THREE.Group();
  heroAssembly.position.copy(ASSEMBLY_ORIGIN);
  scene.add(heroAssembly);

  const tierGroups: THREE.Group[] = [];
  const tierRadii = [2.45, 2.05, 1.62];
  const tierBaseY = [-1.45, 0.0, 1.38];

  tierRadii.forEach((radius, idx) => {
    const tier = new THREE.Group();
    tier.position.y = tierBaseY[idx];

    const deckGeo = trackGeo(
      new THREE.ExtrudeGeometry(createChamferedOctagonShape(radius), {
        depth: 0.24,
        bevelEnabled: true,
        bevelThickness: 0.055,
        bevelSize: 0.05,
        bevelSegments: 2,
      }),
    );
    deckGeo.center();
    const deckMesh = new THREE.Mesh(deckGeo, graphiteChassisMat);
    deckMesh.rotation.x = Math.PI / 2;
    deckMesh.castShadow = !isSoftwareGl;
    deckMesh.receiveShadow = !isSoftwareGl;
    tier.add(deckMesh);

    const collarGeo = trackGeo(
      new THREE.TorusGeometry(radius * 0.44, 0.036, 14, 48),
    );
    const collarMesh = new THREE.Mesh(collarGeo, anodizedAmberMat);
    collarMesh.rotation.x = Math.PI / 2;
    collarMesh.position.y = 0.16;
    tier.add(collarMesh);

    const bracketGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.14, 0.18));
    for (let b = 0; b < 4; b++) {
      const angle = (b / 4) * Math.PI * 2 + idx * (Math.PI / 4);
      const bracket = new THREE.Mesh(bracketGeo, brushedTitaniumMat);
      bracket.position.set(
        Math.cos(angle) * (radius - 0.04),
        0.04,
        Math.sin(angle) * (radius - 0.04),
      );
      bracket.rotation.y = -angle;
      tier.add(bracket);
    }

    heroAssembly.add(tier);
    tierGroups.push(tier);
  });

  const ribGeo = trackGeo(
    new THREE.ExtrudeGeometry(createRibShape(3.65, 0.24), {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 1,
    }),
  );
  ribGeo.center();

  const spineGroup = new THREE.Group();
  for (let r = 0; r < 4; r++) {
    const angle = (r / 4) * Math.PI * 2 + Math.PI / 8;
    const rib = new THREE.Mesh(ribGeo, brushedTitaniumMat);
    rib.position.set(Math.cos(angle) * 2.48, 0, Math.sin(angle) * 2.48);
    rib.rotation.y = -angle;
    rib.castShadow = !isSoftwareGl;
    spineGroup.add(rib);
  }
  heroAssembly.add(spineGroup);

  const baffleGeo = trackGeo(new THREE.CylinderGeometry(2.3, 2.3, 0.045, 32));
  const lowerBaffle = new THREE.Mesh(baffleGeo, opticalGlassMat);
  lowerBaffle.position.y = -0.72;
  lowerBaffle.renderOrder = 2;
  heroAssembly.add(lowerBaffle);

  const upperBaffle = new THREE.Mesh(baffleGeo, opticalGlassMat);
  upperBaffle.scale.set(0.84, 1, 0.84);
  upperBaffle.position.y = 0.7;
  upperBaffle.renderOrder = 3;
  heroAssembly.add(upperBaffle);

  const spindlePoints = [
    new THREE.Vector2(0.08, -1.9),
    new THREE.Vector2(0.28, -1.75),
    new THREE.Vector2(0.18, -1.1),
    new THREE.Vector2(0.42, -0.35),
    new THREE.Vector2(0.46, 0.0),
    new THREE.Vector2(0.42, 0.35),
    new THREE.Vector2(0.18, 1.1),
    new THREE.Vector2(0.28, 1.75),
    new THREE.Vector2(0.08, 1.9),
  ];
  const spindleGeo = trackGeo(new THREE.LatheGeometry(spindlePoints, 28));
  const spindleMesh = new THREE.Mesh(spindleGeo, brushedTitaniumMat);
  heroAssembly.add(spindleMesh);

  const crownGeo = trackGeo(new THREE.TorusGeometry(2.85, 0.022, 12, 72));
  const crownRing = new THREE.Mesh(crownGeo, anodizedAmberMat);
  crownRing.rotation.x = Math.PI / 2 + 0.24;
  crownRing.rotation.y = -0.18;
  heroAssembly.add(crownRing);

  const outerRailGeo = trackGeo(new THREE.TorusGeometry(3.55, 0.018, 10, 84));
  const outerRail = new THREE.Mesh(outerRailGeo, brushedTitaniumMat);
  outerRail.rotation.x = Math.PI / 2 - 0.16;
  outerRail.rotation.z = 0.22;
  heroAssembly.add(outerRail);

  const conduitCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.2, -1.45, 0.4),
    new THREE.Vector3(2.95, -0.65, 1.15),
    new THREE.Vector3(2.65, 0.55, 0.75),
    new THREE.Vector3(1.55, 1.4, 0.25),
  ]);
  const conduitGeo = trackGeo(new THREE.TubeGeometry(conduitCurve, 36, 0.032, 10, false));
  const conduitMesh = new THREE.Mesh(conduitGeo, anodizedAmberMat);
  heroAssembly.add(conduitMesh);

  const conduitMeshMirror = new THREE.Mesh(conduitGeo, brushedTitaniumMat);
  conduitMeshMirror.rotation.y = Math.PI;
  heroAssembly.add(conduitMeshMirror);

  // Invisible proxy bounding sphere for fast click raycasting
  const clickProxyGeo = trackGeo(new THREE.SphereGeometry(3.5, 14, 10));
  const clickProxyMat = trackMat(new THREE.MeshBasicMaterial({ visible: false }));
  const clickProxyMesh = new THREE.Mesh(clickProxyGeo, clickProxyMat);
  heroAssembly.add(clickProxyMesh);

  // Architectural Amphitheater Monolith Pillars (InstancedMesh)
  const PILLAR_COUNT = 42;
  const pillarGeo = trackGeo(new THREE.BoxGeometry(0.46, 1, 1.15));
  pillarGeo.translate(0, 0.5, 0);

  const pillarsMesh = new THREE.InstancedMesh(
    pillarGeo,
    darkSlatePillarMat,
    PILLAR_COUNT,
  );
  const tintColor = new THREE.Color();

  for (let i = 0; i < PILLAR_COUNT; i++) {
    const ring = i < 22 ? 0 : 1;
    const idxInRing = ring === 0 ? i : i - 22;
    const countInRing = ring === 0 ? 22 : 20;
    const angle = (idxInRing / countInRing) * Math.PI * 2 + ring * 0.15;
    const radius = ring === 0 ? 11.2 : 17.8;

    const x = Math.cos(angle) * radius + ASSEMBLY_ORIGIN.x - 1.2;
    const z = Math.sin(angle) * radius + ASSEMBLY_ORIGIN.z - 0.5;
    const heightScale =
      (ring === 0 ? 2.4 : 4.2) * (0.85 + ((i * 37) % 30) / 100);

    _dummyPos.set(x, FLOOR_Y, z);
    _dummyEuler.set(0, -angle + Math.PI / 2, 0);
    _dummyQuat.setFromEuler(_dummyEuler);
    _dummyScale.set(
      0.88 + ((i * 19) % 24) / 100,
      heightScale,
      0.9 + ((i * 13) % 20) / 100,
    );
    _dummyMatrix.compose(_dummyPos, _dummyQuat, _dummyScale);
    pillarsMesh.setMatrixAt(i, _dummyMatrix);

    const shade = 0.86 + ((i * 23) % 26) / 100;
    tintColor.setRGB(shade * 0.92, shade * 0.96, shade * 1.04);
    pillarsMesh.setColorAt(i, tintColor);
  }
  pillarsMesh.instanceMatrix.needsUpdate = true;
  if (pillarsMesh.instanceColor) pillarsMesh.instanceColor.needsUpdate = true;
  pillarsMesh.computeBoundingSphere();
  scene.add(pillarsMesh);

  // Calibrated Orbital Node Beacons (InstancedMesh)
  const NODE_COUNT = 56;
  const nodeGeo = trackGeo(new THREE.OctahedronGeometry(0.075, 0));
  const nodeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#F2B560',
      roughness: 0.25,
      metalness: 0.85,
      emissive: '#B86E14',
      emissiveIntensity: 0.55,
    }),
  );
  const nodesMesh = new THREE.InstancedMesh(nodeGeo, nodeMat, NODE_COUNT);
  nodesMesh.frustumCulled = false;
  scene.add(nodesMesh);

  const nodeOrbits = Array.from({ length: NODE_COUNT }, (_, idx) => ({
    radius: 3.1 + (idx % 5) * 0.72,
    speed: (idx % 2 === 0 ? 1 : -1) * (0.08 + (idx % 5) * 0.025),
    phase: (idx / NODE_COUNT) * Math.PI * 2,
    yOffset: -1.1 + ((idx * 17) % 28) * 0.11,
    scale: 0.52 + (idx % 3) * 0.18,
  }));

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  // Interactive 360° spherical orbit + zoom state
  const initPreset = PRESET_SPHERICAL[state.cameraMode];
  let targetAzimuth = initPreset.azimuth;
  let currentAzimuth = initPreset.azimuth;
  let targetPolar = initPreset.polar;
  let currentPolar = initPreset.polar;
  let targetDistance = initPreset.distance;
  let currentDistance = initPreset.distance;
  let userControlled = false;
  let clickPulse = 0;

  let frameId = 0;
  let disposed = false;
  let elapsed = 0;
  let lastTimestamp = performance.now();
  let renderBusy = false;
  let renderDirty = false;
  let lastMetricsReport = 0;

  const emitMetrics = (force = false) => {
    if (!onMetricsChange) return;
    const now = performance.now();
    if (!force && now - lastMetricsReport < 120) return;
    lastMetricsReport = now;
    const normAz = (((targetAzimuth * 180) / Math.PI) % 360 + 360) % 360;
    const zoomNorm = (MAX_DISTANCE - targetDistance) / (MAX_DISTANCE - MIN_DISTANCE);
    onMetricsChange({
      azimuthDeg: Math.round(normAz),
      polarDeg: Math.round((targetPolar * 180) / Math.PI),
      distance: Number(targetDistance.toFixed(2)),
      zoomPercent: Math.round(50 + zoomNorm * 150),
    });
  };

  const applyPreset = (mode: CameraMode) => {
    const preset = PRESET_SPHERICAL[mode];
    targetAzimuth = preset.azimuth;
    targetPolar = preset.polar;
    targetDistance = preset.distance;
    userControlled = false;
    emitMetrics(true);
  };

  const hasPendingTransition = () => {
    return (
      Math.abs(targetAzimuth - currentAzimuth) > 0.002 ||
      Math.abs(targetPolar - currentPolar) > 0.002 ||
      Math.abs(targetDistance - currentDistance) > 0.01 ||
      clickPulse > 0.005
    );
  };

  const updateSceneTransforms = (dt: number) => {
    const safeDt = Math.min(Math.max(dt, 0.004), 0.05);
    if (!state.paused) {
      elapsed += safeDt;
    }

    clickPulse = THREE.MathUtils.damp(clickPulse, 0, 5.5, safeDt);

    const scroll = state.inspectMode ? 0 : THREE.MathUtils.clamp(state.scrollProgress, 0, 1);

    // Exploded layer breathing + scroll separation + click pulse
    const spread = 1 + scroll * 0.25 + clickPulse * 0.24 + Math.sin(elapsed * 0.7) * 0.025;
    tierGroups.forEach((tier, idx) => {
      const targetY = tierBaseY[idx] * spread;
      tier.position.y = THREE.MathUtils.damp(tier.position.y, targetY, 5.5, safeDt);
      const dir = idx % 2 === 0 ? 1 : -1;
      tier.rotation.y =
        elapsed * (0.12 + idx * 0.035) * dir +
        scroll * 0.45 * dir +
        clickPulse * 0.35 * dir;
    });

    spineGroup.rotation.y = -elapsed * 0.07 + scroll * 0.3;
    spindleMesh.rotation.y = elapsed * 0.42 + clickPulse * 1.4;
    crownRing.rotation.z = elapsed * 0.14;
    outerRail.rotation.z = -elapsed * 0.09 + 0.22;
    coreAccentLight.intensity = 2.6 + clickPulse * 2.2;

    // Update orbital beacons (zero GC)
    for (let i = 0; i < NODE_COUNT; i++) {
      const o = nodeOrbits[i];
      const angle = o.phase + elapsed * o.speed;
      _dummyPos.set(
        ASSEMBLY_ORIGIN.x + Math.cos(angle) * o.radius,
        ASSEMBLY_ORIGIN.y + o.yOffset + Math.sin(elapsed * 0.9 + o.phase) * 0.18,
        ASSEMBLY_ORIGIN.z + Math.sin(angle) * o.radius,
      );
      _dummyEuler.set(elapsed * 0.6 + o.phase, angle, 0);
      _dummyQuat.setFromEuler(_dummyEuler);
      _dummyScale.setScalar(o.scale);
      _dummyMatrix.compose(_dummyPos, _dummyQuat, _dummyScale);
      nodesMesh.setMatrixAt(i, _dummyMatrix);
    }
    nodesMesh.instanceMatrix.needsUpdate = true;

    // Smooth spherical 360° orbit + zoom damping
    const dampLambda = isSoftwareGl ? 13 : 7.5;
    currentAzimuth = THREE.MathUtils.damp(currentAzimuth, targetAzimuth, dampLambda, safeDt);
    currentPolar = THREE.MathUtils.damp(currentPolar, targetPolar, dampLambda, safeDt);
    currentDistance = THREE.MathUtils.damp(currentDistance, targetDistance, dampLambda, safeDt);

    // Subtle ambient drift ONLY when user has not taken manual control
    const ambientAzimuth =
      !userControlled && !state.paused && state.cameraMode === 'orbit'
        ? Math.sin(elapsed * 0.18) * 0.18 + scroll * 0.55
        : !userControlled
          ? scroll * 0.42
          : 0;

    const parallaxAz = userControlled || state.inspectMode ? 0 : state.pointerX * 0.06;
    const parallaxPol = userControlled || state.inspectMode ? 0 : -state.pointerY * 0.035;

    const effectiveAzimuth = currentAzimuth + ambientAzimuth + parallaxAz;
    const effectivePolar = THREE.MathUtils.clamp(
      currentPolar + parallaxPol - scroll * 0.12,
      MIN_POLAR,
      MAX_POLAR,
    );
    const effectiveDistance = THREE.MathUtils.clamp(
      currentDistance - (userControlled ? 0 : scroll * 0.9),
      MIN_DISTANCE,
      MAX_DISTANCE,
    );

    // Orbit smoothly around the modular assembly
    const sinPhi = Math.sin(effectivePolar);
    _camTargetPos.set(
      ASSEMBLY_ORIGIN.x + effectiveDistance * sinPhi * Math.sin(effectiveAzimuth),
      ASSEMBLY_ORIGIN.y + effectiveDistance * Math.cos(effectivePolar),
      ASSEMBLY_ORIGIN.z + effectiveDistance * sinPhi * Math.cos(effectiveAzimuth),
    );

    // In normal desktop Hero view keep the model framed gracefully on the right;
    // when inspecting 360° or zoomed in closely, center directly on the model.
    const centerBias = state.inspectMode || userControlled ? 0 : 1.75;
    _camLookTarget.set(
      ASSEMBLY_ORIGIN.x - centerBias,
      ASSEMBLY_ORIGIN.y - scroll * 0.25,
      ASSEMBLY_ORIGIN.z,
    );

    camera.position.copy(_camTargetPos);
    _currentLookAt.x = THREE.MathUtils.damp(_currentLookAt.x, _camLookTarget.x, dampLambda, safeDt);
    _currentLookAt.y = THREE.MathUtils.damp(_currentLookAt.y, _camLookTarget.y, dampLambda, safeDt);
    _currentLookAt.z = THREE.MathUtils.damp(_currentLookAt.z, _camLookTarget.z, dampLambda, safeDt);
    camera.lookAt(_currentLookAt);
  };

  function afterDraw(cb: () => void) {
    if (disposed) return;
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (gl && !gl.isContextLost() && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed || gl.isContextLost()) {
          if (!gl.isContextLost()) gl.deleteSync(sync);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    } else {
      frameId = window.setTimeout(cb, 80);
    }
  }

  function requestSingleRender() {
    if (disposed) return;
    if (renderBusy) {
      renderDirty = true;
      return;
    }
    renderBusy = true;
    frameId = requestAnimationFrame(() => {
      if (disposed) return;
      renderDirty = false;
      updateSceneTransforms(0.036);
      renderer.render(scene, camera);
      const done = () => {
        renderBusy = false;
        if (!disposed && state.paused && (renderDirty || hasPendingTransition())) {
          requestSingleRender();
        }
      };
      if (isSoftwareGl) afterDraw(done);
      else done();
    });
  }

  function tick() {
    if (disposed || state.paused) return;
    const now = performance.now();
    const dt = (now - lastTimestamp) / 1000;
    lastTimestamp = now;

    updateSceneTransforms(dt);
    renderer.render(scene, camera);

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }

  const handleContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(frameId);
    window.clearTimeout(frameId);
    onStatusChange?.('lost');
  };
  const handleContextRestored = () => {
    onStatusChange?.('ready');
    lastTimestamp = performance.now();
    if (state.paused) requestSingleRender();
    else tick();
  };

  renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);
  renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored, false);

  // Initial draw
  updateSceneTransforms(0.016);
  renderer.render(scene, camera);
  onStatusChange?.('ready');
  emitMetrics(true);

  if (!state.paused) {
    lastTimestamp = performance.now();
    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);
  }

  return {
    updateState(next) {
      const wasPaused = state.paused;
      const modeChanged = next.cameraMode !== undefined && next.cameraMode !== state.cameraMode;
      const inspectChanged =
        next.inspectMode !== undefined && next.inspectMode !== state.inspectMode;

      Object.assign(state, next);

      if (modeChanged && next.cameraMode) {
        applyPreset(next.cameraMode);
      }

      if (inspectChanged) {
        if (state.inspectMode) {
          targetDistance = THREE.MathUtils.clamp(targetDistance, MIN_DISTANCE, 11.5);
        }
        emitMetrics(true);
      }

      if (wasPaused && !state.paused) {
        lastTimestamp = performance.now();
        tick();
      } else if (state.paused) {
        requestSingleRender();
      }
    },
    rotateBy(deltaAzimuth, deltaPolar) {
      if (disposed) return;
      userControlled = true;
      targetAzimuth += deltaAzimuth;
      targetPolar = THREE.MathUtils.clamp(targetPolar + deltaPolar, MIN_POLAR, MAX_POLAR);
      emitMetrics();
      if (state.paused) requestSingleRender();
    },
    zoomBy(deltaDistance) {
      if (disposed) return;
      userControlled = true;
      targetDistance = THREE.MathUtils.clamp(
        targetDistance + deltaDistance,
        MIN_DISTANCE,
        MAX_DISTANCE,
      );
      emitMetrics(true);
      if (state.paused) requestSingleRender();
    },
    nudgeOnClick(ndcX, ndcY) {
      if (disposed) return;
      _ndc.set(ndcX, ndcY);
      _raycaster.setFromCamera(_ndc, camera);
      const hit = _raycaster.intersectObject(clickProxyMesh, false).length > 0;
      userControlled = true;
      // Rotate smoothly on every click/tap (stronger kinetic pulse when hitting the sculpture directly)
      targetAzimuth += hit ? 0.62 : 0.42;
      clickPulse = hit ? 1.0 : 0.65;
      emitMetrics(true);
      if (state.paused) requestSingleRender();
    },
    resetView() {
      if (disposed) return;
      applyPreset(state.cameraMode);
      if (state.paused) requestSingleRender();
    },
    resize(nextWidth, nextHeight) {
      if (disposed || nextWidth <= 0 || nextHeight <= 0) return;
      camera.aspect = nextWidth / nextHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(nextWidth, nextHeight);
      if (state.paused) requestSingleRender();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
