import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { soundEngine } from '../game/audio';
import {
  PET_MAP,
  SHIELD_MAP,
} from '../game/catalog';
import {
  computeWeaponStrikeDamage,
  computeZombieCoinDropCount,
  resolveActiveWeapon,
  ZOMBIE_TIERS,
} from '../game/combat';
import {
  getMultiplayerSpawnPoint,
  type ClientWsMessage,
  type MultiplayerMode,
  type MultiplayerSession,
  type RoomSnapshotPayload,
  type ServerWsMessage,
} from '../game/multiplayer';
import { computeSmartZombieStep } from '../game/zombieAi';
import {
  BRIDGE_SPANS,
  computeSecretTeleportTarget,
  getNearestSecretInteractable,
  INITIAL_COLLECTIBLE_NODES,
  ISLAND_PLATES,
  resolveCircleCollisions,
  stepPlayerPhysics,
  TREASURE_CHESTS,
  WORLD_COLLIDERS,
  type CollectibleNodeDef,
  type InteractZone,
  type PlayerSimState,
  type SecretInteractKind,
  type SecretInteractZone,
  type SecretWorldAccess,
  type TreasureChestDef,
} from '../game/physics';
import type {
  CampaignLevelConfig,
  CharacterAppearance,
  GamePhase,
  GameSettings,
  LevelPropTheme,
  PlayerPosition,
  ZombieSizeTier,
} from '../game/types';
import {
  animatePlayerRig,
  createBrazierTorchProp,
  createCottage,
  createHatcheryPavilion,
  createPetMesh,
  createPlayerRig,
  createPlazaFountain,
  createSecretWeaponPickupMesh,
  createShopPavilion,
  createSpikeTrapMesh,
  createTombstoneProp,
  createTreeGroup,
  createZombieRig,
  updatePlayerRigAppearance,
  updatePlayerRigShield,
  updatePlayerRigWeapon,
  type PlayerRig,
  type SpikeTrapRig,
  type ZombieRig,
} from './models';
import { createProceduralTextures } from './textures';

export interface MobileInputState {
  moveX: number;
  moveZ: number;
  jumpQueued: boolean;
  runActive: boolean;
  attackQueued: boolean;
  attackHeld: boolean;
  abilityQueued: boolean;
  blockActive: boolean;
}

export interface BossHudInfo {
  name: string;
  hp: number;
  maxHp: number;
}

export interface MultiplayerHudUpdate {
  peerName: string;
  peerIsVip: boolean;
  peerHp: number;
  peerMaxHp: number;
  peerAlive: boolean;
  peerConnected: boolean;
  mode: MultiplayerMode;
  waveStage: 1 | 2 | 3;
  waveLabel: string;
  zombiesRemaining: number;
  myKills: number;
  peerKills: number;
  rematchReadyUids: string[];
}

export interface MultiplayerEndedInfo {
  outcome: RoomSnapshotPayload['outcome'];
  winnerUid: string | null;
  rematchReadyUids: string[];
  myKills: number;
  peerKills: number;
  peerName: string;
}

export interface BlockverseCanvasProps {
  phase: GamePhase;
  displayName?: string;
  isCreatorVip?: boolean;
  multiplayerSession?: MultiplayerSession | null;
  rematchSignal?: number;
  campaignLevel: CampaignLevelConfig;
  waveTriggerKey: number;
  initialPosition: PlayerPosition;
  appearance: CharacterAppearance;
  equippedPetIds: string[];
  equippedWeaponId: string;
  temporaryWeaponId: string | null;
  equippedShieldId: string;
  playerMaxHp: number;
  petDamageMultiplier: number;
  unlockedIslands: string[];
  openedChests: string[];
  speedMultiplier: number;
  pickupRadiusBonus: number;
  settings: GameSettings;
  mobileInputRef: React.MutableRefObject<MobileInputState>;
  resetSignal: number;
  simulationPaused?: boolean;
  secretUnlockSignal: { kind: SecretInteractKind; nonce: number } | null;
  onTemporaryWeaponChange: (weaponId: string | null) => void;
  onNearbySecretChange: (zone: SecretInteractZone | null) => void;
  onSecretInteractRequest: (kind: SecretInteractKind) => void;
  onCollectNode: (node: CollectibleNodeDef) => void;
  onCollectDroppedCoin: (coinValue: number) => void;
  onSlayZombie: (
    tier: ZombieSizeTier,
    coinCount: number,
    xpReward: number,
    isBoss: boolean,
  ) => void;
  onPlayerHpChange: (hp: number, maxHp: number) => void;
  onAbilityCooldown: (remainingSec: number, totalSec: number) => void;
  onWaveChange: (
    stageIndex: 1 | 2 | 3,
    stageLabel: string,
    zombiesRemaining: number,
    bossInfo: BossHudInfo | null,
  ) => void;
  onWaveCleared: (waveNumber: 1 | 2) => void;
  onLevelVictory: (levelNumber: number, hpRatio: number) => void;
  onLevelDefeat: () => void;
  onMultiplayerHudUpdate?: (info: MultiplayerHudUpdate) => void;
  onMultiplayerEnded?: (result: MultiplayerEndedInfo | null) => void;
  onShieldBlockState: (blocking: boolean) => void;
  onCombatFeedback: (msg: string) => void;
  onOpenChest: (chest: TreasureChestDef) => void;
  onInteractZone: (zone: InteractZone) => void;
  onNearbyZoneChange: (zone: InteractZone | null) => void;
  onPositionCommit: (pos: PlayerPosition, distanceDelta: number, jumped: boolean) => void;
  onFellOut: () => void;
}

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();

export function BlockverseCanvas(props: BlockverseCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  const rigRef = useRef<PlayerRig | null>(null);
  const simStateRef = useRef<PlayerSimState>({
    x: props.initialPosition.x,
    y: props.initialPosition.y,
    z: props.initialPosition.z,
    vy: 0,
    yaw: props.initialPosition.yaw,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
  });
  const EMPTY_SECRET: SecretWorldAccess = {
    hatcheryRoof: false,
    shopRoof: false,
    pinkBorder: false,
    timberRoof: false,
    citadelTop: false,
  };
  const secretAccessRef = useRef<SecretWorldAccess>({ ...EMPTY_SECRET });
  const applySecretUnlockFnRef = useRef<((kind: SecretInteractKind) => void) | null>(null);

  useEffect(() => {
    if (!props.secretUnlockSignal) return;
    applySecretUnlockFnRef.current?.(props.secretUnlockSignal.kind);
  }, [props.secretUnlockSignal]);

  // Sync appearance, active weapon (temporary secret OR equipped), & shield onto 3D player rig
  useEffect(() => {
    if (rigRef.current) {
      updatePlayerRigAppearance(rigRef.current, props.appearance);
    }
  }, [props.appearance]);

  useEffect(() => {
    if (rigRef.current) {
      updatePlayerRigWeapon(
        rigRef.current,
        props.temporaryWeaponId ?? props.equippedWeaponId,
      );
    }
  }, [props.equippedWeaponId, props.temporaryWeaponId]);

  useEffect(() => {
    if (rigRef.current) {
      updatePlayerRigShield(rigRef.current, props.equippedShieldId);
    }
  }, [props.equippedShieldId]);

  // Reset player position when progress reset
  useEffect(() => {
    if (props.resetSignal === 0) return;
    secretAccessRef.current = { ...EMPTY_SECRET };
    simStateRef.current = {
      x: 0,
      y: 0,
      z: 10,
      vy: 0,
      yaw: Math.PI,
      grounded: true,
      coyoteTimer: 0.1,
      jumpBufferTimer: 0,
    };
  }, [props.resetSignal]);

  // Ref for rebuilding equipped pets
  const petSyncFnRef = useRef<((petIds: string[]) => void) | null>(null);
  useEffect(() => {
    petSyncFnRef.current?.(props.equippedPetIds);
  }, [props.equippedPetIds]);

  // Ref for syncing unlocked islands & chest visual states
  const worldStateSyncFnRef = useRef<
    ((unlocked: string[], opened: string[]) => void) | null
  >(null);
  useEffect(() => {
    worldStateSyncFnRef.current?.(props.unlockedIslands, props.openedChests);
  }, [props.unlockedIslands, props.openedChests]);

  // Ref for applying per-level atmosphere & horror theme
  const applyLevelThemeFnRef = useRef<((cfg: CampaignLevelConfig) => void) | null>(null);
  useEffect(() => {
    applyLevelThemeFnRef.current?.(props.campaignLevel);
  }, [props.campaignLevel]);

  // Ref for triggering fresh campaign level wave start
  const startCampaignWaveFnRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    startCampaignWaveFnRef.current?.();
  }, [
    props.waveTriggerKey,
    props.campaignLevel.levelNumber,
    props.multiplayerSession?.roomId,
    props.multiplayerSession?.mode,
  ]);

  // Ref for syncing WebSocket multiplayer room connection
  const syncMultiplayerFnRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    syncMultiplayerFnRef.current?.();
  }, [
    props.phase,
    props.multiplayerSession?.roomId,
    props.multiplayerSession?.mode,
    props.multiplayerSession?.myUid,
  ]);

  // Ref for triggering WebSocket rematch vote
  const sendRematchFnRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (!props.rematchSignal) return;
    sendRematchFnRef.current?.();
  }, [props.rematchSignal]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.setAttribute('data-testid', 'blockverse-canvas');
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialCfg = propsRef.current.campaignLevel;
    const skyColor = new THREE.Color(initialCfg.skyHex);
    const fog = new THREE.FogExp2(initialCfg.fogHex, initialCfg.fogDensity);
    scene.background = skyColor;
    scene.fog = fog;

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.56;
    pmrem.dispose();

    const w0 = container.clientWidth || window.innerWidth;
    const h0 = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(58, w0 / h0, 0.2, 420);

    // GPU-only subtle UnrealBloom + ACES OutputPass (skipped cleanly on SwiftShader)
    let composer: EffectComposer | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      composer.addPass(
        new UnrealBloomPass(new THREE.Vector2(w0, h0), 0.26, 0.42, 0.86),
      );
      composer.addPass(new OutputPass());
    }

    // Horror Moon + Eerie Colored Torch/Crystal Accent + Hero Follow Lighting
    const hemiLight = new THREE.HemisphereLight(
      initialCfg.hemiSkyHex,
      initialCfg.hemiGroundHex,
      0.84,
    );
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(initialCfg.keyLightHex, 1.55);
    sunLight.position.set(36, 58, 30);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(isSoftwareGl ? 512 : 2048, isSoftwareGl ? 512 : 2048);
    sunLight.shadow.camera.near = 6;
    sunLight.shadow.camera.far = 165;
    const d = 38;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.00045;
    sunLight.shadow.normalBias = 0.025;
    scene.add(sunLight);
    scene.add(sunLight.target);

    const accentLight = new THREE.PointLight(initialCfg.accentLightHex, 42, 72, 1.3);
    accentLight.position.set(0, 8.0, -2);
    scene.add(accentLight);

    const heroLight = new THREE.PointLight(0x38bdf8, 8.5, 16, 1.65);
    heroLight.position.set(0, 3.2, 10);
    scene.add(heroLight);

    // 3-Point Opposite Rim Light for crisp silhouette separation in dark arena
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.92);
    rimLight.position.set(-42, 24, -44);
    scene.add(rimLight);

    const textures = createProceduralTextures(
      renderer.capabilities.getMaxAnisotropy(),
    );

    const terrainColliders: THREE.Object3D[] = [];
    const disposableGeometries: THREE.BufferGeometry[] = [];
    const disposableMaterials: THREE.Material[] = [];

    // Procedural Atmospheric Sky-Dome Shader (storm darkness + lightning flashes -> bright radiant clear sky on victory)
    const skyUniforms = {
      uTopColor: { value: new THREE.Color(initialCfg.skyHex).multiplyScalar(0.38) },
      uHorizonColor: { value: new THREE.Color(initialCfg.fogHex).lerp(new THREE.Color(initialCfg.accentLightHex), 0.16) },
      uBottomColor: { value: new THREE.Color(0x02040a) },
      uGlowColor: { value: new THREE.Color(initialCfg.accentLightHex) },
      uTime: { value: 0 },
      uLightning: { value: 0 },
      uClearSky: { value: 0 },
    };
    const skyDomeGeo = new THREE.SphereGeometry(230, 28, 18);
    const skyDomeMat = new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: /* glsl */ `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uBottomColor;
        uniform vec3 uGlowColor;
        uniform float uTime;
        uniform float uLightning;
        uniform float uClearSky;
        varying vec3 vWorldDir;
        void main() {
          float h = clamp(vWorldDir.y, -1.0, 1.0);
          vec3 stormCol = mix(uBottomColor, uHorizonColor * 0.72, smoothstep(-0.35, 0.08, h));
          stormCol = mix(stormCol, uTopColor * 0.68, smoothstep(0.06, 0.72, h));
          float band = exp(-pow((h - 0.14) * 5.2, 2.0));
          float wave = 0.5 + 0.5 * sin(vWorldDir.x * 5.0 + vWorldDir.z * 3.5 + uTime * 0.35);
          stormCol += uGlowColor * (band * 0.11 * (0.65 + 0.35 * wave));
          // Electric lightning sky illumination during storm
          float stormFlashBand = smoothstep(-0.1, 0.85, h);
          stormCol += vec3(0.58, 0.78, 1.0) * (uLightning * 0.72 * stormFlashBand);

          // Bright radiant clear sky when game/level is finished
          vec3 clearHorizon = vec3(0.68, 0.89, 1.0);
          vec3 clearZenith = vec3(0.18, 0.56, 0.94);
          vec3 clearCol = mix(vec3(0.45, 0.72, 0.95), clearHorizon, smoothstep(-0.2, 0.06, h));
          clearCol = mix(clearCol, clearZenith, smoothstep(0.06, 0.75, h));
          float sunGlow = pow(max(0.0, dot(normalize(vWorldDir), normalize(vec3(0.30, 0.32, -0.88)))), 7.0);
          clearCol += vec3(1.0, 0.94, 0.72) * (sunGlow * 0.92);

          vec3 col = mix(stormCol, clearCol, clamp(uClearSky, 0.0, 1.0));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const skyDome = new THREE.Mesh(skyDomeGeo, skyDomeMat);
    scene.add(skyDome);
    disposableGeometries.push(skyDomeGeo);
    disposableMaterials.push(skyDomeMat);

    // 3D Sky Lightning Bolt System + Storm Flash Light + Victory Sunburst
    const lightningLight = new THREE.PointLight(0xbae6fd, 0, 260, 0.85);
    lightningLight.position.set(0, 56, -42);
    scene.add(lightningLight);

    const lightningMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.96,
      fog: false,
    });
    const lightningSegGeo = new THREE.CylinderGeometry(0.18, 0.24, 1, 6);
    const lightningSegmentsPool = Array.from({ length: 20 }, () => {
      const m = new THREE.Mesh(lightningSegGeo, lightningMat);
      m.visible = false;
      m.frustumCulled = false;
      return m;
    });
    const lightningFlashGlowMat = new THREE.SpriteMaterial({
      map: textures.glowSprite,
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const lightningFlashGlow = new THREE.Sprite(lightningFlashGlowMat);
    lightningFlashGlow.scale.set(36, 26, 1);
    lightningFlashGlow.raycast = () => {};
    const lightningBolt = new THREE.Group();
    lightningBolt.add(...lightningSegmentsPool, lightningFlashGlow);
    lightningBolt.visible = false;
    scene.add(lightningBolt);
    disposableGeometries.push(lightningSegGeo);
    disposableMaterials.push(lightningMat, lightningFlashGlowMat);

    const _boltStart = new THREE.Vector3();
    const _boltEnd = new THREE.Vector3();
    const _boltDir = new THREE.Vector3();
    const _boltUp = new THREE.Vector3(0, 1, 0);

    function placeLightningSeg(
      seg: THREE.Mesh,
      ax: number,
      ay: number,
      az: number,
      bx: number,
      by: number,
      bz: number,
      thickness: number,
    ) {
      _boltStart.set(ax, ay, az);
      _boltEnd.set(bx, by, bz);
      _boltDir.subVectors(_boltEnd, _boltStart);
      const len = _boltDir.length();
      if (len < 0.05) {
        seg.visible = false;
        return;
      }
      seg.position.copy(_boltStart).addScaledVector(_boltDir, 0.5);
      _boltDir.normalize();
      seg.quaternion.setFromUnitVectors(_boltUp, _boltDir);
      seg.scale.set(thickness, len * 1.04, thickness);
      seg.visible = true;
    }

    function rebuildLightningBolt(bx: number, bz: number) {
      let cx = bx;
      let cy = 32;
      let cz = bz;
      let segIdx = 0;
      lightningFlashGlow.position.set(bx, 24, bz);
      for (let i = 0; i < 11 && segIdx < lightningSegmentsPool.length; i++) {
        const nx = cx + (Math.random() - 0.5) * 5.2;
        const ny = cy - 2.75;
        const nz = cz + (Math.random() - 0.5) * 3.5;
        placeLightningSeg(
          lightningSegmentsPool[segIdx++],
          cx,
          cy,
          cz,
          nx,
          ny,
          nz,
          1.3 - i * 0.05,
        );
        if (i >= 2 && i <= 8 && i % 2 === 0 && segIdx < lightningSegmentsPool.length) {
          placeLightningSeg(
            lightningSegmentsPool[segIdx++],
            nx,
            ny,
            nz,
            nx + (Math.random() - 0.5) * 9.5,
            ny - 4.4,
            nz + (Math.random() - 0.5) * 5,
            0.65,
          );
        }
        cx = nx;
        cy = ny;
        cz = nz;
      }
      while (segIdx < lightningSegmentsPool.length) {
        lightningSegmentsPool[segIdx++].visible = false;
      }
      lightningLight.position.set(bx, 28, bz);
    }

    const victorySunMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, fog: false });
    const victorySunMesh = new THREE.Mesh(new THREE.SphereGeometry(7.2, 22, 22), victorySunMat);
    victorySunMesh.position.set(28, 28, -86);
    victorySunMesh.visible = false;
    const victorySunGlowMat = new THREE.SpriteMaterial({
      map: textures.glowSprite,
      color: 0xfde68a,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const victorySunGlow = new THREE.Sprite(victorySunGlowMat);
    victorySunGlow.position.copy(victorySunMesh.position);
    victorySunGlow.scale.set(54, 54, 1);
    victorySunGlow.raycast = () => {};
    victorySunGlow.visible = false;
    scene.add(victorySunMesh, victorySunGlow);
    disposableMaterials.push(victorySunMat, victorySunGlowMat);

    // Glowing Eclipse Moon + Corona Ring + Additive Glow Sprite + Procedural Starfield Dome
    const moonMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, fog: false });
    const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(6.2, 22, 22), moonMat);
    moonMesh.position.set(-58, 62, -96);
    const moonHaloMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      fog: false,
    });
    const moonHalo = new THREE.Mesh(new THREE.RingGeometry(7.0, 10.2, 36), moonHaloMat);
    moonHalo.position.copy(moonMesh.position);
    moonHalo.lookAt(0, 0, 0);
    const moonGlowMat = new THREE.SpriteMaterial({
      map: textures.glowSprite,
      color: initialCfg.accentLightHex,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const moonGlow = new THREE.Sprite(moonGlowMat);
    moonGlow.position.copy(moonMesh.position);
    moonGlow.scale.set(34, 34, 1);
    moonGlow.raycast = () => {};
    scene.add(moonMesh, moonHalo, moonGlow);
    disposableMaterials.push(moonMat, moonHaloMat, moonGlowMat);

    const starCount = 320;
    const starPositions = new Float32Array(starCount * 3);
    for (let s = 0; s < starCount; s++) {
      const theta = s * 2.39996;
      const phi = Math.acos(0.14 + ((s % 41) / 41) * 0.82);
      const r = 152 + (s % 6) * 8;
      starPositions[s * 3] = Math.sin(phi) * Math.cos(theta) * r;
      starPositions[s * 3 + 1] = Math.cos(phi) * r;
      starPositions[s * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xe2e8f0,
      size: 1.5,
      transparent: true,
      opacity: 0.82,
      fog: false,
    });
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    // Elevated Rotating Sky Aether Halo Ring (transforms visually per level)
    const skyCrownMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
    });
    const skyCrownRing = new THREE.Mesh(new THREE.RingGeometry(24, 25.5, 48), skyCrownMat);
    skyCrownRing.rotation.x = Math.PI / 2;
    skyCrownRing.position.set(0, 21, 0);
    scene.add(skyCrownRing);

    // Volumetric Sculpted Storm Cloud Clusters
    const cloudGeo = new THREE.IcosahedronGeometry(5.2, 1);
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x060b16,
      emissiveIntensity: 0.32,
      roughness: 0.92,
      metalness: 0.04,
      flatShading: true,
    });
    const cloudCount = 36;
    const clouds = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudCount);
    clouds.frustumCulled = false;
    for (let i = 0; i < cloudCount; i++) {
      const cluster = Math.floor(i / 3);
      const puff = i % 3;
      const angle = (cluster / 12) * Math.PI * 2 + puff * 0.07;
      const radius = 84 + (cluster % 4) * 24 + (puff - 1) * 4.5;
      _vec3A.set(
        Math.cos(angle) * radius,
        29 + (cluster % 3) * 7 + (puff === 1 ? 1.8 : 0),
        Math.sin(angle) * radius,
      );
      _scale.set(
        (0.9 + (cluster % 3) * 0.35) * (puff === 1 ? 1.15 : 0.85),
        0.44 + (puff === 1 ? 0.14 : 0),
        (0.75 + ((cluster + 1) % 3) * 0.3) * (puff === 1 ? 1.1 : 0.85),
      );
      _quat.setFromEuler(new THREE.Euler(0, angle, 0));
      _mat4.compose(_vec3A, _quat, _scale);
      clouds.setMatrixAt(i, _mat4);
    }
    clouds.instanceMatrix.needsUpdate = true;
    scene.add(clouds);
    disposableGeometries.push(cloudGeo);
    disposableMaterials.push(cloudMat);

    // Floating Islands
    const islandTopMats: THREE.MeshStandardMaterial[] = [];
    for (const plate of ISLAND_PLATES) {
      const group = new THREE.Group();
      const isCitadel = plate.id === 'crystal_citadel';

      const topMat = new THREE.MeshStandardMaterial({
        color: initialCfg.groundTintHex,
        map: isCitadel ? textures.crystalMap : textures.grassMap,
        ...(isCitadel
          ? { bumpMap: textures.metalBump, bumpScale: 0.04 }
          : {
              bumpMap: textures.grassBump,
              bumpScale: 0.12,
              roughnessMap: textures.grassRoughness,
            }),
        roughness: isCitadel ? 0.34 : 0.84,
        metalness: isCitadel ? 0.24 : 0.08,
      });
      islandTopMats.push(topMat);

      const topSlab = new THREE.Mesh(
        new THREE.BoxGeometry(plate.halfWidth * 2, 1.4, plate.halfDepth * 2),
        topMat,
      );
      topSlab.position.set(plate.centerX, -0.7, plate.centerZ);
      topSlab.receiveShadow = true;
      group.add(topSlab);
      terrainColliders.push(topSlab);

      const dirtMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.92,
      });
      const under1 = new THREE.Mesh(
        new THREE.BoxGeometry(
          plate.halfWidth * 1.72,
          5.5,
          plate.halfDepth * 1.72,
        ),
        dirtMat,
      );
      under1.position.set(plate.centerX, -4.1, plate.centerZ);
      const under2 = new THREE.Mesh(
        new THREE.ConeGeometry(plate.halfWidth * 1.05, 11, 4),
        new THREE.MeshStandardMaterial({
          color: 0x0f172a,
          roughness: 0.95,
        }),
      );
      under2.rotation.y = Math.PI / 4;
      under2.rotation.x = Math.PI;
      under2.position.set(plate.centerX, -12.0, plate.centerZ);
      group.add(under1, under2);
      scene.add(group);
    }

    // Plaza Cobblestone Roads + Beveled Stone Curbs
    const roadMat = new THREE.MeshStandardMaterial({
      color: initialCfg.roadTintHex,
      map: textures.roadMap,
      bumpMap: textures.roadBump,
      bumpScale: 0.09,
      roughness: 0.68,
      metalness: 0.08,
    });
    const roadNS = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 58), roadMat);
    roadNS.rotation.x = -Math.PI / 2;
    roadNS.position.set(0, 0.025, 0);
    roadNS.receiveShadow = true;
    const roadEW = new THREE.Mesh(new THREE.PlaneGeometry(58, 7.2), roadMat);
    roadEW.rotation.x = -Math.PI / 2;
    roadEW.position.set(0, 0.03, 0);
    roadEW.receiveShadow = true;
    scene.add(roadNS, roadEW);

    const curbMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      map: textures.wallMap,
      bumpMap: textures.wallBump,
      bumpScale: 0.06,
      roughness: 0.65,
      metalness: 0.14,
    });
    for (const side of [-1, 1]) {
      for (const segZ of [-16.5, 16.5]) {
        const curbNS = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 25), curbMat);
        curbNS.position.set(side * 3.72, 0.08, segZ);
        curbNS.receiveShadow = true;
        scene.add(curbNS);
      }
      for (const segX of [-16.5, 16.5]) {
        const curbEW = new THREE.Mesh(new THREE.BoxGeometry(25, 0.16, 0.38), curbMat);
        curbEW.position.set(segX, 0.08, side * 3.72);
        curbEW.receiveShadow = true;
        scene.add(curbEW);
      }
    }

    // Bridges & Barriers
    const gateMeshes: Record<string, THREE.Group> = {};
    for (const bridge of BRIDGE_SPANS) {
      const w = bridge.maxX - bridge.minX;
      const dLen = bridge.maxZ - bridge.minZ;
      const cx = (bridge.minX + bridge.maxX) / 2;
      const cz = (bridge.minZ + bridge.maxZ) / 2;

      const bridgeMat = new THREE.MeshStandardMaterial({
        color: 0xa8a29e,
        map: textures.woodMap,
        bumpMap: textures.woodBump,
        bumpScale: 0.09,
        roughness: 0.74,
        metalness: 0.08,
      });
      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.45, dLen),
        bridgeMat,
      );
      deck.position.set(cx, bridge.surfaceY - 0.225, cz);
      deck.receiveShadow = true;
      deck.castShadow = true;
      scene.add(deck);

      const railMat = new THREE.MeshStandardMaterial({
        color: 0x44403c,
        map: textures.woodMap,
        bumpMap: textures.woodBump,
        bumpScale: 0.07,
        roughness: 0.78,
      });
      const isNS = dLen > w;
      for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(isNS ? 0.32 : w, 0.92, isNS ? dLen : 0.32),
          railMat,
        );
        rail.position.set(
          isNS ? cx + side * (w / 2 - 0.2) : cx,
          bridge.surfaceY + 0.46,
          isNS ? cz : cz + side * (dLen / 2 - 0.2),
        );
        rail.castShadow = true;
        scene.add(rail);
      }

      const gateGroup = new THREE.Group();
      const pillarMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        map: textures.wallMap,
        bumpMap: textures.wallBump,
        bumpScale: 0.07,
        roughness: 0.52,
        metalness: 0.25,
      });
      const barrierMat = new THREE.MeshStandardMaterial({
        color: 0xf472b6,
        emissive: 0xec4899,
        emissiveIntensity: 0.95,
        transparent: true,
        opacity: 0.58,
      });
      const gateShield = new THREE.Mesh(
        new THREE.BoxGeometry(isNS ? w : 0.32, 3.6, isNS ? 0.32 : dLen),
        barrierMat,
      );
      gateShield.position.y = 1.85;
      gateGroup.add(gateShield);

      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(0.82, 4.4, 0.82),
          pillarMat,
        );
        post.position.set(
          isNS ? side * (w / 2) : 0,
          2.2,
          isNS ? 0 : side * (dLen / 2),
        );
        post.castShadow = true;
        const crystalCap = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.42, 0),
          barrierMat,
        );
        crystalCap.position.set(post.position.x, 4.8, post.position.z);
        gateGroup.add(post, crystalCap);
      }

      gateGroup.position.set(isNS ? 0 : 29.8, 0, isNS ? -29.8 : 0);
      scene.add(gateGroup);
      gateMeshes[bridge.requiredIslandId] = gateGroup;
    }

    // Ornate Stone Balustrades + Glowing Arcane Barrier Rails around Sunbeam Plaza Edges
    const borderStoneMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      map: textures.wallMap,
      bumpMap: textures.wallBump,
      bumpScale: 0.07,
      roughness: 0.62,
      metalness: 0.16,
    });
    const pinkBorderMat = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0xec4899,
      emissiveIntensity: 0.92,
      transparent: true,
      opacity: 0.78,
    });
    const borderSegments: [number, number, number, number][] = [
      [-16.5, -29.7, 25, 0.38],
      [16.5, -29.7, 25, 0.38],
      [0, 29.7, 59, 0.38],
      [-29.7, 0, 0.38, 59],
      [29.7, -16.5, 0.38, 25],
      [29.7, 16.5, 0.38, 25],
    ];
    for (const [bx, bz, bw, bd] of borderSegments) {
      const lowWall = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.56, bd), borderStoneMat);
      lowWall.position.set(bx, 0.28, bz);
      lowWall.castShadow = true;
      lowWall.receiveShadow = true;
      const beam = new THREE.Mesh(
        new THREE.BoxGeometry(bw > 1 ? bw : 0.22, 0.22, bd > 1 ? bd : 0.22),
        pinkBorderMat,
      );
      beam.position.set(bx, 0.88, bz);
      scene.add(lowWall, beam);

      const isHoriz = bw > bd;
      const span = isHoriz ? bw : bd;
      const postCount = Math.max(2, Math.floor(span / 8) + 1);
      for (let pi = 0; pi < postCount; pi++) {
        const offset = -span * 0.5 + (pi / Math.max(1, postCount - 1)) * span;
        const px = isHoriz ? bx + offset : bx;
        const pz = isHoriz ? bz : bz + offset;
        const pillar = new THREE.Mesh(
          new THREE.BoxGeometry(0.62, 1.32, 0.62),
          borderStoneMat,
        );
        pillar.position.set(px, 0.66, pz);
        pillar.castShadow = true;
        const capGem = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.22, 0),
          pinkBorderMat,
        );
        capGem.position.set(px, 1.5, pz);
        scene.add(pillar, capGem);
      }
    }

    // Haunted Buildings & Landmarks (with full procedural PBR maps & lanterns)
    const { group: hatcheryGroup, giantEgg } = createHatcheryPavilion(textures);
    hatcheryGroup.position.set(-14.5, 0, -12.5);
    scene.add(hatcheryGroup);
    terrainColliders.push(hatcheryGroup);

    const { group: shopGroup, coinSign } = createShopPavilion(textures);
    shopGroup.position.set(14.5, 0, -12.5);
    scene.add(shopGroup);
    terrainColliders.push(shopGroup);

    const cottageSW = createCottage(0x6d28d9, textures);
    cottageSW.position.set(-18, 0, 14.5);
    cottageSW.rotation.y = Math.PI;
    scene.add(cottageSW);
    terrainColliders.push(cottageSW);

    const cottageSE = createCottage(0xb91c1c, textures);
    cottageSE.position.set(18, 0, 14.5);
    cottageSE.rotation.y = Math.PI;
    scene.add(cottageSE);
    terrainColliders.push(cottageSE);

    const { group: fountainGroup, starCrystal } = createPlazaFountain(textures);
    fountainGroup.position.set(0, 0, 0);
    scene.add(fountainGroup);

    const timberLodge = createCottage(0x15803d, textures);
    timberLodge.position.set(0, 0, -77.5);
    scene.add(timberLodge);
    terrainColliders.push(timberLodge);

    const citadelShrine = new THREE.Group();
    const shrineBase = new THREE.Mesh(
      new THREE.BoxGeometry(7, 5, 7),
      new THREE.MeshPhysicalMaterial({
        color: 0x334155,
        map: textures.wallMap,
        bumpMap: textures.wallBump,
        bumpScale: 0.08,
        roughness: 0.36,
        metalness: 0.6,
        clearcoat: 0.35,
      }),
    );
    shrineBase.position.y = 2.5;
    shrineBase.castShadow = true;
    shrineBase.receiveShadow = true;
    const shrineSpire = new THREE.Mesh(
      new THREE.OctahedronGeometry(2.4, 0),
      new THREE.MeshPhysicalMaterial({
        color: 0xf43f5e,
        emissive: 0xbe123c,
        emissiveIntensity: 0.85,
        metalness: 0.6,
        roughness: 0.14,
        clearcoat: 0.8,
      }),
    );
    shrineSpire.position.y = 7.6;
    const shrineHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.glowSprite,
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    shrineHalo.position.y = 7.6;
    shrineHalo.scale.set(7.5, 7.5, 1);
    shrineHalo.raycast = () => {};
    citadelShrine.add(shrineBase, shrineSpire, shrineHalo);
    citadelShrine.position.set(76.5, 0, 0);
    scene.add(citadelShrine);
    terrainColliders.push(citadelShrine);

    // Distant Floating Obsidian Monoliths encircling the void
    const monolithGeo = new THREE.ConeGeometry(2.8, 18, 4);
    const monolithMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x1e1b4b,
      emissiveIntensity: 0.42,
      roughness: 0.52,
      metalness: 0.55,
    });
    const monolithCount = 14;
    const monoliths = new THREE.InstancedMesh(monolithGeo, monolithMat, monolithCount);
    monoliths.frustumCulled = false;
    for (let m = 0; m < monolithCount; m++) {
      const ang = (m / monolithCount) * Math.PI * 2 + 0.2;
      const distR = 92 + (m % 3) * 18;
      _vec3A.set(Math.cos(ang) * distR, 4 + (m % 4) * 5, Math.sin(ang) * distR);
      _scale.set(0.8 + (m % 3) * 0.3, 0.85 + (m % 2) * 0.4, 0.8 + (m % 3) * 0.3);
      _quat.setFromEuler(new THREE.Euler(0, ang, Math.PI));
      _mat4.compose(_vec3A, _quat, _scale);
      monoliths.setMatrixAt(m, _mat4);
    }
    monoliths.instanceMatrix.needsUpdate = true;
    scene.add(monoliths);

    // Ambient Floating Aether & Ember Motes
    const MOTE_COUNT = 44;
    const moteGeo = new THREE.OctahedronGeometry(0.15, 0);
    const moteMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.76,
    });
    const motesMesh = new THREE.InstancedMesh(moteGeo, moteMat, MOTE_COUNT);
    motesMesh.frustumCulled = false;
    scene.add(motesMesh);
    const moteSeeds = Array.from({ length: MOTE_COUNT }, (_, idx) => ({
      baseX: Math.cos(idx * 1.7) * (10 + (idx % 6) * 4.5),
      baseY: 1.4 + (idx % 5) * 1.2,
      baseZ: Math.sin(idx * 2.1) * (10 + (idx % 6) * 4.5),
      speed: 0.6 + (idx % 4) * 0.25,
      phase: idx * 0.85,
    }));
    disposableGeometries.push(monolithGeo, moteGeo, starGeo);
    disposableMaterials.push(monolithMat, moteMat, starMat, skyCrownMat);

    // Dead Gnarled Trees & Crystal Monolith Rocks matching WORLD_COLLIDERS
    for (const box of WORLD_COLLIDERS) {
      if (box.kind === 'tree') {
        const isPine = box.id.startsWith('timber_');
        const tree = createTreeGroup(isPine, textures);
        tree.position.set(
          (box.minX + box.maxX) / 2,
          0,
          (box.minZ + box.maxZ) / 2,
        );
        scene.add(tree);
      } else if (box.kind === 'rock') {
        const pillar = new THREE.Mesh(
          new THREE.OctahedronGeometry(1.5, 0),
          new THREE.MeshPhysicalMaterial({
            color: 0x38bdf8,
            emissive: 0x0284c7,
            emissiveIntensity: 0.55,
            roughness: 0.16,
            metalness: 0.35,
            clearcoat: 0.8,
          }),
        );
        pillar.scale.set(0.8, 2.2, 0.8);
        pillar.position.set(
          (box.minX + box.maxX) / 2,
          2.6,
          (box.minZ + box.maxZ) / 2,
        );
        pillar.castShadow = true;
        scene.add(pillar);
      }
    }

    // Per-Level 10 Unique Biome Scenery Groups (rotated uniquely per level number!)
    const themeGroups: Record<LevelPropTheme, THREE.Group> = {
      graveyard: new THREE.Group(),
      swamp: new THREE.Group(),
      ruins: new THREE.Group(),
      crypt: new THREE.Group(),
      citadel: new THREE.Group(),
      desert_tomb: new THREE.Group(),
      fungal_cavern: new THREE.Group(),
      obsidian_forge: new THREE.Group(),
      void_sanctum: new THREE.Group(),
      celestial_spire: new THREE.Group(),
    };
    const perimeterSpots: [number, number][] = [
      [-9, -7],
      [9, -7],
      [-9, 7],
      [9, 7],
      [-23, -4],
      [23, -4],
      [-6, -24],
      [6, -24],
    ];
    const buildCrystalSpireProp = (colorHex: number, emissiveHex: number) => {
      const g = new THREE.Group();
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 0.5, 1.2),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 }),
      );
      base.position.y = 0.25;
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.68, 0),
        new THREE.MeshStandardMaterial({
          color: colorHex,
          emissive: emissiveHex,
          emissiveIntensity: 0.7,
          roughness: 0.18,
          metalness: 0.45,
        }),
      );
      crystal.scale.set(0.85, 2.4, 0.85);
      crystal.position.y = 1.9;
      g.add(base, crystal);
      return g;
    };
    const buildFungalProp = (capHex: number) => {
      const g = new THREE.Group();
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.34, 1.5, 8),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 }),
      );
      stem.position.y = 0.75;
      const cap = new THREE.Mesh(
        new THREE.ConeGeometry(1.05, 0.85, 8),
        new THREE.MeshStandardMaterial({
          color: capHex,
          emissive: capHex,
          emissiveIntensity: 0.55,
          roughness: 0.35,
        }),
      );
      cap.position.y = 1.75;
      g.add(stem, cap);
      return g;
    };

    perimeterSpots.forEach(([px, pz], idx) => {
      const grav = idx % 2 === 0 ? createTombstoneProp(0x22c55e, textures) : createBrazierTorchProp(0xf97316, textures);
      grav.position.set(px, 0, pz);
      grav.rotation.y = idx * 0.6;
      themeGroups.graveyard.add(grav);

      const sw = idx % 2 === 0 ? createTombstoneProp(0xa3e635, textures) : createBrazierTorchProp(0x84cc16, textures);
      sw.position.set(px, 0, pz);
      themeGroups.swamp.add(sw);

      const ru = idx % 2 === 0 ? createBrazierTorchProp(0xef4444, textures) : createTombstoneProp(0xf43f5e, textures);
      ru.position.set(px, 0, pz);
      themeGroups.ruins.add(ru);

      const cr = idx % 2 === 0 ? buildCrystalSpireProp(0x7dd3fc, 0x0ea5e9) : createBrazierTorchProp(0x38bdf8, textures);
      cr.position.set(px, 0, pz);
      themeGroups.crypt.add(cr);

      const ci = idx % 2 === 0 ? createBrazierTorchProp(0xf59e0b, textures) : buildCrystalSpireProp(0xc084fc, 0x9333ea);
      ci.position.set(px, 0, pz);
      themeGroups.citadel.add(ci);

      const de = idx % 2 === 0 ? buildCrystalSpireProp(0xfbbf24, 0xd97706) : createBrazierTorchProp(0xf59e0b, textures);
      de.position.set(px, 0, pz);
      themeGroups.desert_tomb.add(de);

      const fu = idx % 2 === 0 ? buildFungalProp(0xe879f9) : buildFungalProp(0x2dd4bf);
      fu.position.set(px, 0, pz);
      themeGroups.fungal_cavern.add(fu);

      const ob = idx % 2 === 0 ? createBrazierTorchProp(0xef4444, textures) : buildCrystalSpireProp(0xf97316, 0xdc2626);
      ob.position.set(px, 0, pz);
      themeGroups.obsidian_forge.add(ob);

      const vo = idx % 2 === 0 ? buildCrystalSpireProp(0x818cf8, 0x4f46e5) : createBrazierTorchProp(0xf472b6, textures);
      vo.position.set(px, 0, pz);
      themeGroups.void_sanctum.add(vo);

      const ce = idx % 2 === 0 ? buildCrystalSpireProp(0x67e8f9, 0x06b6d4) : createBrazierTorchProp(0xfef08a, textures);
      ce.position.set(px, 0, pz);
      themeGroups.celestial_spire.add(ce);
    });
    Object.values(themeGroups).forEach((g) => scene.add(g));

    // Spider-Spiky Arena Floor Spike Traps (active on Level 2+)
    const SPIKE_COORDS: [number, number][] = [
      [-6.5, -5.5],
      [6.5, -5.5],
      [-6.5, 5.5],
      [6.5, 5.5],
      [-11.5, 0],
      [11.5, 0],
      [0, -11.5],
      [0, 16.5],
      [-16, -2],
      [16, 2],
    ];
    interface RuntimeSpikeTrap {
      rig: SpikeTrapRig;
      x: number;
      z: number;
      phaseOffset: number;
      active: boolean;
      wasSnapped: boolean;
    }
    const spikeTraps: RuntimeSpikeTrap[] = SPIKE_COORDS.map(([sx, sz], idx) => {
      const rig = createSpikeTrapMesh();
      rig.group.position.set(sx, 0, sz);
      rig.group.visible = false;
      scene.add(rig.group);
      return {
        rig,
        x: sx,
        z: sz,
        phaseOffset: idx * 0.55,
        active: false,
        wasSnapped: false,
      };
    });

    const arenaObstacles = WORLD_COLLIDERS.filter(
      (c) =>
        Math.abs(c.minX) < 28 &&
        Math.abs(c.maxX) < 28 &&
        Math.abs(c.minZ) < 28 &&
        Math.abs(c.maxZ) < 28,
    ).map((c) => ({
      x: (c.minX + c.maxX) * 0.5,
      z: (c.minZ + c.maxZ) * 0.5,
      radius: Math.max((c.maxX - c.minX) * 0.5, (c.maxZ - c.minZ) * 0.5),
    }));

    function applyLevelTheme(cfg: CampaignLevelConfig) {
      scene.background = new THREE.Color(cfg.skyHex).multiplyScalar(0.65);
      fog.color.setHex(cfg.fogHex).multiplyScalar(0.75);
      fog.density = cfg.fogDensity * 1.15;
      skyUniforms.uTopColor.value.setHex(cfg.skyHex).multiplyScalar(0.42);
      skyUniforms.uHorizonColor.value
        .setHex(cfg.fogHex)
        .lerp(new THREE.Color(cfg.accentLightHex), 0.16);
      skyUniforms.uGlowColor.value.setHex(cfg.accentLightHex);
      moonGlowMat.color.setHex(cfg.accentLightHex);
      hemiLight.color.setHex(cfg.hemiSkyHex);
      hemiLight.groundColor.setHex(cfg.hemiGroundHex);
      sunLight.color.setHex(cfg.keyLightHex);
      accentLight.color.setHex(cfg.accentLightHex);
      rimLight.color.setHex(cfg.accentLightHex);
      moteMat.color.setHex(cfg.accentLightHex);
      moonHaloMat.color.setHex(cfg.accentLightHex);
      moonMat.color.setHex(cfg.keyLightHex);
      skyCrownMat.color.setHex(cfg.accentLightHex);
      starMat.color.setHex(cfg.keyLightHex);
      roadMat.color.setHex(cfg.roadTintHex);
      for (const m of islandTopMats) {
        m.color.setHex(cfg.groundTintHex);
      }
      const levelAngle = ((cfg.levelNumber - 1) % 4) * (Math.PI * 0.5);
      for (const [key, grp] of Object.entries(themeGroups)) {
        grp.visible = key === cfg.propTheme;
        if (grp.visible) {
          grp.rotation.y = levelAngle;
        }
      }
      spikeTraps.forEach((trap, idx) => {
        trap.active = cfg.hasSpikes && idx < cfg.spikeCount;
        trap.rig.group.visible = trap.active;
      });
    }
    applyLevelThemeFnRef.current = applyLevelTheme;
    applyLevelTheme(initialCfg);

    // Collectibles & Chests
    interface RuntimeNode {
      def: CollectibleNodeDef;
      mesh: THREE.Mesh;
      respawnAt: number;
    }
    const coinGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.18, 12);
    coinGeo.rotateX(Math.PI / 2);
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.4,
      metalness: 0.85,
      roughness: 0.18,
    });
    const gemGeo = new THREE.OctahedronGeometry(0.52, 0);
    const gemMat = new THREE.MeshStandardMaterial({
      color: 0xec4899,
      emissive: 0xdb2777,
      emissiveIntensity: 0.55,
      metalness: 0.45,
      roughness: 0.12,
    });
    disposableGeometries.push(coinGeo, gemGeo);
    disposableMaterials.push(coinMat, gemMat);

    const runtimeNodes: RuntimeNode[] = INITIAL_COLLECTIBLE_NODES.map((def) => {
      const mesh = new THREE.Mesh(
        def.kind === 'coin' ? coinGeo : gemGeo,
        def.kind === 'coin' ? coinMat : gemMat,
      );
      mesh.position.set(def.x, def.y, def.z);
      mesh.castShadow = true;
      scene.add(mesh);
      return { def, mesh, respawnAt: 0 };
    });

    interface RuntimeChest {
      def: TreasureChestDef;
      group: THREE.Group;
      lidPivot: THREE.Group;
      opened: boolean;
    }
    const runtimeChests: RuntimeChest[] = TREASURE_CHESTS.map((def) => {
      const group = new THREE.Group();
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.72 });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        metalness: 0.85,
        roughness: 0.2,
      });
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.85, 1.1), woodMat);
      base.position.y = 0.425;
      base.castShadow = true;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.16, 1.18), goldMat);
      trim.position.y = 0.78;
      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, 0.85, -0.55);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.42, 1.1), woodMat);
      lid.position.set(0, 0.21, 0.55);
      const latch = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.14), goldMat);
      latch.position.set(0, 0.05, 1.12);
      lidPivot.add(lid, latch);
      group.add(base, trim, lidPivot);
      group.position.set(def.x, def.y, def.z);
      scene.add(group);
      return { def, group, lidPivot, opened: false };
    });

    // Secret Temporary Weapon Pickups (Hatchery Roof & Beyond Pink Borders — NOT added to inventory, lost on death)
    interface SecretWeaponPickup {
      id: string;
      weaponId: string;
      x: number;
      y: number;
      z: number;
      group: THREE.Group;
      weaponPivot: THREE.Group;
      cooldown: number;
    }
    const SECRET_PICKUP_SPECS: {
      id: string;
      weaponId: string;
      x: number;
      y: number;
      z: number;
    }[] = [
      { id: 'roof_plasma_rifle', weaponId: 'plasma_vortex_rifle', x: -14.5, y: 5.5, z: -11.4 },
      { id: 'shop_roof_sling', weaponId: 'astral_singularity_slingshot', x: 14.5, y: 5.5, z: -11.4 },
      { id: 'timber_roof_bow', weaponId: 'immortal_aether_bow', x: 0, y: 4.8, z: -76.5 },
      { id: 'citadel_top_rifle', weaponId: 'void_vortex_railgun', x: 76.5, y: 5.0, z: 0 },
      { id: 'border_north_bow', weaponId: 'shadow_hunter_bow', x: 0, y: 0.02, z: -46 },
      { id: 'border_north_rifle', weaponId: 'shadow_ak_rifle', x: -6.5, y: 0.02, z: -55 },
      { id: 'border_north_sling', weaponId: 'titan_stone_slingshot', x: 6.5, y: 0.02, z: -55 },
      { id: 'border_east_bow', weaponId: 'phoenix_solar_bow', x: 48, y: 0.02, z: 0 },
    ];
    const secretPickups: SecretWeaponPickup[] = SECRET_PICKUP_SPECS.map((spec) => {
      const def = resolveActiveWeapon(spec.weaponId);
      const { group, weaponPivot } = createSecretWeaponPickupMesh(def);
      group.position.set(spec.x, spec.y, spec.z);
      scene.add(group);
      return {
        ...spec,
        group,
        weaponPivot,
        cooldown: 0,
      };
    });

    // Pooled Burst Particles
    const PARTICLE_COUNT = 72;
    const particleGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
    const particleMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    const particlesMesh = new THREE.InstancedMesh(
      particleGeo,
      particleMat,
      PARTICLE_COUNT,
    );
    particlesMesh.frustumCulled = false;
    scene.add(particlesMesh);

    const pData = Array.from({ length: PARTICLE_COUNT }, () => ({
      active: false,
      x: 0,
      y: -100,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 0.5,
      color: new THREE.Color(0xfde047),
    }));
    let pCursor = 0;

    function spawnBurst(x: number, y: number, z: number, hexColor: number, count = 8) {
      for (let i = 0; i < count; i++) {
        const p = pData[pCursor];
        pCursor = (pCursor + 1) % PARTICLE_COUNT;
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const spd = 2.2 + Math.random() * 3.0;
        p.active = true;
        p.x = x;
        p.y = y;
        p.z = z;
        p.vx = Math.cos(angle) * spd;
        p.vy = 2.8 + Math.random() * 2.5;
        p.vz = Math.sin(angle) * spd;
        p.life = 0.48;
        p.maxLife = 0.48;
        p.color.setHex(hexColor);
        particlesMesh.setColorAt(pCursor, p.color);
      }
      if (particlesMesh.instanceColor) {
        particlesMesh.instanceColor.needsUpdate = true;
      }
    }

    // Player Rig + Shield + Active Weapon
    const playerRig = createPlayerRig(
      propsRef.current.appearance,
      textures.shadowDisc,
      textures,
    );
    updatePlayerRigWeapon(
      playerRig,
      propsRef.current.temporaryWeaponId ?? propsRef.current.equippedWeaponId,
    );
    updatePlayerRigShield(playerRig, propsRef.current.equippedShieldId);
    scene.add(playerRig.root);
    rigRef.current = playerRig;

    // Pooled 3D Projectiles (Arrows, Bullets, Slingshot Boulders)
    const PROJECTILE_POOL = 48;
    const arrowShaftGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.85, 6);
    arrowShaftGeo.rotateX(Math.PI / 2);
    const arrowHeadGeo = new THREE.ConeGeometry(0.095, 0.25, 4);
    arrowHeadGeo.rotateX(Math.PI / 2);
    const bulletGeo = new THREE.BoxGeometry(0.11, 0.11, 0.56);
    const boulderGeo = new THREE.DodecahedronGeometry(0.32, 0);
    disposableGeometries.push(arrowShaftGeo, arrowHeadGeo, bulletGeo, boulderGeo);

    interface RuntimeProjectile {
      active: boolean;
      kind: 'arrow' | 'bullet' | 'boulder';
      group: THREE.Group;
      arrowMesh: THREE.Group;
      bulletMesh: THREE.Mesh;
      boulderMesh: THREE.Mesh;
      mat: THREE.MeshStandardMaterial;
      x: number;
      y: number;
      z: number;
      vx: number;
      vy: number;
      vz: number;
      gravity: number;
      damage: number;
      splashRadius: number;
      knockback: number;
      life: number;
      colorHex: number;
      chillOnHit: boolean;
      visualOnly?: boolean;
    }

    const projectiles: RuntimeProjectile[] = Array.from(
      { length: PROJECTILE_POOL },
      () => {
        const mat = new THREE.MeshStandardMaterial({
          color: 0xfacc15,
          emissive: 0xfacc15,
          emissiveIntensity: 0.9,
          roughness: 0.25,
          metalness: 0.45,
        });
        disposableMaterials.push(mat);

        const group = new THREE.Group();
        group.visible = false;

        const arrowMesh = new THREE.Group();
        const shaft = new THREE.Mesh(arrowShaftGeo, mat);
        const head = new THREE.Mesh(arrowHeadGeo, mat);
        head.position.z = 0.48;
        arrowMesh.add(shaft, head);

        const bulletMesh = new THREE.Mesh(bulletGeo, mat);
        const boulderMesh = new THREE.Mesh(boulderGeo, mat);

        group.add(arrowMesh, bulletMesh, boulderMesh);
        scene.add(group);

        return {
          active: false,
          kind: 'bullet',
          group,
          arrowMesh,
          bulletMesh,
          boulderMesh,
          mat,
          x: 0,
          y: -50,
          z: 0,
          vx: 0,
          vy: 0,
          vz: 0,
          gravity: 0,
          damage: 0,
          splashRadius: 0,
          knockback: 4,
          life: 0,
          colorHex: 0xfacc15,
          chillOnHit: false,
        };
      },
    );
    let projectileCursor = 0;

    function spawnProjectile(opts: {
      kind: 'arrow' | 'bullet' | 'boulder';
      x: number;
      y: number;
      z: number;
      dirX: number;
      dirZ: number;
      speed: number;
      vy?: number;
      gravity?: number;
      damage: number;
      splashRadius?: number;
      knockback?: number;
      colorHex: number;
      life?: number;
      scale?: number;
      chillOnHit?: boolean;
      visualOnly?: boolean;
    }) {
      const p = projectiles[projectileCursor];
      projectileCursor = (projectileCursor + 1) % PROJECTILE_POOL;
      p.active = true;
      p.kind = opts.kind;
      p.x = opts.x;
      p.y = opts.y;
      p.z = opts.z;
      p.vx = opts.dirX * opts.speed;
      p.vy = opts.vy ?? 0;
      p.vz = opts.dirZ * opts.speed;
      p.gravity = opts.gravity ?? 0;
      p.damage = opts.damage;
      p.splashRadius = opts.splashRadius ?? 0;
      p.knockback = opts.knockback ?? 4.5;
      p.life = opts.life ?? 1.25;
      p.colorHex = opts.colorHex;
      p.chillOnHit = Boolean(opts.chillOnHit);
      p.visualOnly = Boolean(opts.visualOnly);

      p.mat.color.setHex(opts.colorHex);
      p.mat.emissive.setHex(opts.colorHex);

      p.arrowMesh.visible = opts.kind === 'arrow';
      p.bulletMesh.visible = opts.kind === 'bullet';
      p.boulderMesh.visible = opts.kind === 'boulder';

      p.group.visible = true;
      p.group.position.set(p.x, p.y, p.z);
      p.group.rotation.set(0, Math.atan2(opts.dirX, opts.dirZ), 0);
      p.group.scale.setScalar(opts.scale ?? 1);
    }

    // Ability Shockwave Ring
    const abilityRingGeo = new THREE.RingGeometry(0.75, 1.05, 32);
    abilityRingGeo.rotateX(-Math.PI / 2);
    const abilityRingMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const abilityRing = new THREE.Mesh(abilityRingGeo, abilityRingMat);
    abilityRing.visible = false;
    scene.add(abilityRing);

    // Pooled Impact Shockwave Rings (Jump, Land, KO, Chest, Ability)
    const SHOCKWAVE_POOL = 10;
    const shockwaveGeo = new THREE.RingGeometry(0.55, 0.9, 28);
    shockwaveGeo.rotateX(-Math.PI / 2);
    const shockwaves = Array.from({ length: SHOCKWAVE_POOL }, () => {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      disposableMaterials.push(mat);
      const mesh = new THREE.Mesh(shockwaveGeo, mat);
      mesh.visible = false;
      scene.add(mesh);
      return {
        active: false,
        mesh,
        mat,
        life: 0,
        maxLife: 0.36,
        maxRadius: 3.2,
      };
    });
    let shockwaveCursor = 0;

    function spawnShockwave(
      x: number,
      y: number,
      z: number,
      hexColor: number,
      maxRadius = 3.2,
      duration = 0.34,
    ) {
      const sw = shockwaves[shockwaveCursor];
      shockwaveCursor = (shockwaveCursor + 1) % SHOCKWAVE_POOL;
      sw.active = true;
      sw.life = duration;
      sw.maxLife = duration;
      sw.maxRadius = maxRadius;
      sw.mat.color.setHex(hexColor);
      sw.mat.opacity = 0.8;
      sw.mesh.position.set(x, y + 0.08, z);
      sw.mesh.scale.setScalar(0.35);
      sw.mesh.visible = true;
    }

    // Dual-Layer 3D Melee Slash Arc Crescent (Outer Energy + Inner White-Cyan Core)
    const slashArcGeo = new THREE.RingGeometry(1.1, 2.45, 26, 1, -Math.PI * 0.48, Math.PI * 0.96);
    slashArcGeo.rotateX(-Math.PI / 2);
    const slashArcMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const slashArcMesh = new THREE.Mesh(slashArcGeo, slashArcMat);
    const slashCoreGeo = new THREE.RingGeometry(1.55, 2.05, 24, 1, -Math.PI * 0.4, Math.PI * 0.8);
    slashCoreGeo.rotateX(-Math.PI / 2);
    const slashCoreMat = new THREE.MeshBasicMaterial({
      color: 0xf8fafc,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const slashCoreMesh = new THREE.Mesh(slashCoreGeo, slashCoreMat);
    slashCoreMesh.position.y = 0.02;
    slashArcMesh.add(slashCoreMesh);
    slashArcMesh.visible = false;
    scene.add(slashArcMesh);
    let slashArcTimer = 0;

    disposableGeometries.push(abilityRingGeo, shockwaveGeo, slashArcGeo, slashCoreGeo);
    disposableMaterials.push(abilityRingMat, slashArcMat, slashCoreMat);

    // Pooled Dropped Coins
    const DROPPED_COIN_POOL = 48;
    const droppedCoins = Array.from({ length: DROPPED_COIN_POOL }, () => {
      const mesh = new THREE.Mesh(coinGeo, coinMat);
      mesh.visible = false;
      mesh.scale.setScalar(0.82);
      scene.add(mesh);
      return {
        active: false,
        mesh,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        value: 1,
        collectDelay: 0,
        age: 0,
      };
    });
    let droppedCoinCursor = 0;

    function spawnDroppedCoins(
      x: number,
      z: number,
      count: number,
      coinValue: number,
    ) {
      for (let i = 0; i < count; i++) {
        const c = droppedCoins[droppedCoinCursor];
        droppedCoinCursor = (droppedCoinCursor + 1) % DROPPED_COIN_POOL;
        const angle = (i / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.45;
        const horizSpd = 2.1 + Math.random() * 2.2;
        c.active = true;
        c.x = x;
        c.y = 0.7;
        c.z = z;
        c.vx = Math.cos(angle) * horizSpd;
        c.vy = 4.6 + Math.random() * 2.0;
        c.vz = Math.sin(angle) * horizSpd;
        c.value = coinValue;
        c.collectDelay = 0.32;
        c.age = 0;
        c.mesh.visible = true;
        c.mesh.position.set(c.x, c.y, c.z);
      }
    }

    // Dynamic Campaign Wave Zombie Pool
    interface RuntimeZombie {
      id: string;
      tier: ZombieSizeTier;
      isBoss: boolean;
      bossName?: string;
      scale: number;
      attackDamage: number;
      rig: ZombieRig;
      x: number;
      z: number;
      vx: number;
      vz: number;
      yaw: number;
      hp: number;
      maxHp: number;
      alive: boolean;
      dyingTimer: number;
      flashTimer: number;
      freezeTimer: number;
      chillTimer: number;
      poisonTimer: number;
      poisonTickTimer: number;
      spikeHurtCooldown: number;
      windupTimer: number;
      attackCooldown: number;
      chargeTimer: number;
      walkPhase: number;
    }

    const runtimeZombies: RuntimeZombie[] = [];
    let waveStage: 1 | 2 | 3 = 1;
    let waveTransitionTimer = 0;
    let victoryDelayTimer = -1;
    let levelFinished = false;
    let lastWaveBroadcastKey = '';

    function clearZombies() {
      for (const z of runtimeZombies) {
        scene.remove(z.rig.root);
      }
      runtimeZombies.length = 0;
    }

    function spawnWaveEnemies(
      stage: 1 | 2 | 3,
      cfg: CampaignLevelConfig,
    ) {
      clearZombies();
      waveStage = stage;
      const list: { tier: ZombieSizeTier; isBoss: boolean }[] =
        stage === 1
          ? cfg.wave1.map((t) => ({ tier: t, isBoss: false }))
          : stage === 2
          ? cfg.wave2.map((t) => ({ tier: t, isBoss: false }))
          : [{ tier: 'giant', isBoss: true }];

      list.forEach((entry, idx) => {
        const baseCfg = ZOMBIE_TIERS[entry.tier];
        const scale = entry.isBoss ? cfg.bossScale : baseCfg.scale;
        const maxHp = entry.isBoss
          ? cfg.bossHp
          : Math.round(baseCfg.maxHp * cfg.zombieHpMult);
        const attackDamage = entry.isBoss
          ? cfg.bossDamage
          : Math.round(baseCfg.attackDamage * cfg.zombieDamageMult);
        const rig = createZombieRig(
          entry.tier,
          textures.shadowDisc,
          scale,
          entry.isBoss && cfg.isMajorBoss,
        );

        const angle = entry.isBoss
          ? -Math.PI / 2
          : (idx / Math.max(1, list.length)) * Math.PI * 2 + 0.35;
        const spawnR = entry.isBoss ? 22 : 18 + (idx % 3) * 2.5;
        const sx = entry.isBoss ? 0 : Math.cos(angle) * spawnR;
        const sz = entry.isBoss ? -22 : Math.sin(angle) * spawnR;
        const clamped = resolveCircleCollisions(
          THREE.MathUtils.clamp(sx, -27, 27),
          THREE.MathUtils.clamp(sz, -27, 27),
          0.7 * scale,
          ['sunbeam_plaza'],
        );

        rig.root.position.set(clamped.x, 0, clamped.z);
        scene.add(rig.root);

        runtimeZombies.push({
          id: `wave${stage}_z${idx}`,
          tier: entry.tier,
          isBoss: entry.isBoss,
          bossName: entry.isBoss ? cfg.bossName : undefined,
          scale,
          attackDamage,
          rig,
          x: clamped.x,
          z: clamped.z,
          vx: 0,
          vz: 0,
          yaw: 0,
          hp: maxHp,
          maxHp,
          alive: true,
          dyingTimer: 0,
          flashTimer: 0,
          freezeTimer: 0,
          chillTimer: 0,
          poisonTimer: 0,
          poisonTickTimer: 0,
          spikeHurtCooldown: 0,
          windupTimer: 0,
          attackCooldown: 0.4,
          chargeTimer: 2.2 + (idx % 3),
          walkPhase: idx * 0.7,
        });
      });

      if (stage === 3) {
        soundEngine.playBossSpawn();
        propsRef.current.onCombatFeedback(`BOSS KELDI: ${cfg.bossName}!`);
      } else {
        propsRef.current.onCombatFeedback(
          `${stage}-Mashq boshlandi! (${list.length} ta zombi)`,
        );
      }
      broadcastWaveStatus(true);
    }

    function broadcastWaveStatus(force = false) {
      const cfg = propsRef.current.campaignLevel;
      const aliveList = runtimeZombies.filter((z) => z.alive);
      const boss = aliveList.find((z) => z.isBoss);
      const stageLabel =
        waveStage === 1
          ? '1-Mashq'
          : waveStage === 2
          ? '2-Mashq'
          : '3-Bosqich: BOSS';
      const key = `${cfg.levelNumber}:${waveStage}:${aliveList.length}:${boss?.hp ?? 0}`;
      if (!force && key === lastWaveBroadcastKey) return;
      lastWaveBroadcastKey = key;
      propsRef.current.onWaveChange(
        waveStage,
        stageLabel,
        aliveList.length,
        boss
          ? {
              name: boss.bossName ?? cfg.bossName,
              hp: Math.round(boss.hp),
              maxHp: Math.round(boss.maxHp),
            }
          : null,
      );
    }

    // Combat & ability state
    let playerHp = propsRef.current.playerMaxHp;
    let lastHurtAgo = 5;
    let spikePlayerHurtCd = 0;
    let attackCooldownTimer = 0;
    let abilityCooldownTimer = 0;
    let abilityCdBroadcastTimer = 0;
    let lastBroadcastCd = -1;
    let hitstopTimer = 0;
    let abilitySpeedTimer = 0;
    let venomBonusTimer = 0;
    let doubleCoinsTimer = 0;
    let spinSlashTimer = 0;
    let ringAnimTimer = 0;
    let ringMaxRadius = 4;
    let slashArcBaseScale = 1;
    let sprintTrailTimer = 0;
    let wasGroundedLastFrame = true;
    let lastBlockingBroadcast = false;
    let lastNearbySecretKey = '';

    applySecretUnlockFnRef.current = (kind: SecretInteractKind) => {
      if (kind === 'hatchery_roof') {
        secretAccessRef.current.hatcheryRoof = true;
      } else if (kind === 'shop_roof') {
        secretAccessRef.current.shopRoof = true;
      } else if (kind === 'timber_lodge_roof') {
        secretAccessRef.current.timberRoof = true;
      } else if (kind === 'citadel_shrine_top') {
        secretAccessRef.current.citadelTop = true;
      } else {
        secretAccessRef.current.pinkBorder = true;
      }
      const target = computeSecretTeleportTarget(
        kind,
        simStateRef.current.x,
        simStateRef.current.z,
      );
      const nextYaw = target.yaw ?? simStateRef.current.yaw;
      simStateRef.current = {
        ...simStateRef.current,
        x: target.x,
        y: target.y,
        z: target.z,
        vy: 0.8,
        yaw: nextYaw,
        grounded: false,
        coyoteTimer: 0,
        jumpBufferTimer: 0,
      };
      playerRig.root.position.set(target.x, target.y, target.z);
      playerRig.root.rotation.y = nextYaw;
      currentCamLook.set(target.x, target.y + 1.8, target.z);
      const horizDist = Math.cos(camPitch) * camDist;
      const vertDist = Math.sin(camPitch) * camDist;
      currentCamPos.set(
        currentCamLook.x + Math.sin(camYaw) * horizDist,
        currentCamLook.y + vertDist,
        currentCamLook.z + Math.cos(camYaw) * horizDist,
      );
      camera.position.copy(currentCamPos);
      camera.lookAt(currentCamLook);

      const postNear = getNearestSecretInteractable(
        target.x,
        target.y,
        target.z,
        secretAccessRef.current,
      );
      lastNearbySecretKey = postNear
        ? `${postNear.kind}:${postNear.alreadyUnlocked ? '1' : '0'}`
        : '';
      propsRef.current.onNearbySecretChange(postNear);

      keysDown.clear();
      spawnBurst(target.x, target.y + 0.9, target.z, 0xf472b6, 18);
      soundEngine.playChest();
    };

    // Real-Time Multiplayer State (1v1 Duel & Co-op vs Zombies)
    let mpWs: WebSocket | null = null;
    let mpConnectedRoomId: string | null = null;
    let mpSendMoveTimer = 0;
    let mpPrevEnded = false;
    let mpEndedReported = false;
    let mpEndedOutcome: RoomSnapshotPayload['outcome'] = 'none';
    let mpWinnerUid: string | null = null;

    const coopZombiesMap = new Map<
      string,
      RuntimeZombie & { targetX: number; targetZ: number; targetYaw: number; lastHitSeq: number }
    >();

    function clearCoopZombies() {
      for (const z of coopZombiesMap.values()) {
        scene.remove(z.rig.root);
      }
      coopZombiesMap.clear();
    }

    const badgeCanvas = document.createElement('canvas');
    badgeCanvas.width = 256;
    badgeCanvas.height = 72;
    const badgeCtx = badgeCanvas.getContext('2d');
    const badgeTex = new THREE.CanvasTexture(badgeCanvas);
    badgeTex.colorSpace = THREE.SRGBColorSpace;
    const badgeMat = new THREE.SpriteMaterial({
      map: badgeTex,
      transparent: true,
      depthWrite: false,
      fog: false,
    });
    const peerBadgeSprite = new THREE.Sprite(badgeMat);
    peerBadgeSprite.scale.set(2.8, 0.78, 1);
    peerBadgeSprite.position.set(0, 2.75, 0);
    peerBadgeSprite.raycast = () => {};
    disposableMaterials.push(badgeMat);

    const remotePeer = {
      connected: false,
      uid: '',
      displayName: 'Do‘st',
      isCreatorVip: false,
      appearanceKey: '',
      weaponId: '',
      shieldId: '',
      rig: null as PlayerRig | null,
      targetX: 15,
      targetY: 0,
      targetZ: 0,
      targetYaw: -Math.PI / 2,
      curX: 15,
      curY: 0,
      curZ: 0,
      curYaw: -Math.PI / 2,
      speed: 0,
      grounded: true,
      vy: 0,
      shieldBlocking: false,
      hp: 100,
      maxHp: 100,
      alive: false,
      badgeKey: '',
    };

    function redrawPeerBadge(name: string, isVip: boolean, hp: number, maxHp: number) {
      const key = `${name}:${isVip ? 1 : 0}:${Math.round(hp)}:${Math.round(maxHp)}`;
      if (key === remotePeer.badgeKey || !badgeCtx) return;
      remotePeer.badgeKey = key;
      badgeCtx.clearRect(0, 0, 256, 72);
      badgeCtx.fillStyle = 'rgba(7, 11, 22, 0.82)';
      badgeCtx.strokeStyle = isVip ? '#fbbf24' : '#38bdf8';
      badgeCtx.lineWidth = 3;
      badgeCtx.beginPath();
      badgeCtx.roundRect(8, 6, 240, 60, 14);
      badgeCtx.fill();
      badgeCtx.stroke();

      badgeCtx.fillStyle = isVip ? '#fde047' : '#f8fafc';
      badgeCtx.font = 'bold 20px Outfit, sans-serif';
      badgeCtx.textAlign = 'center';
      badgeCtx.fillText(`${isVip ? '👑 ' : ''}${name.slice(0, 16)}`, 128, 30);

      const ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
      badgeCtx.fillStyle = '#0f172a';
      badgeCtx.fillRect(28, 42, 200, 12);
      badgeCtx.fillStyle = ratio > 0.45 ? '#34d399' : '#fb7185';
      badgeCtx.fillRect(28, 42, Math.round(200 * ratio), 12);
      badgeTex.needsUpdate = true;
    }

    function hideRemotePeer() {
      remotePeer.connected = false;
      remotePeer.alive = false;
      if (remotePeer.rig) {
        remotePeer.rig.root.visible = false;
      }
    }

    function sendMpMessage(msg: ClientWsMessage) {
      if (mpWs && mpWs.readyState === WebSocket.OPEN) {
        mpWs.send(JSON.stringify(msg));
      }
    }

    function closeMpConnection() {
      if (mpWs) {
        try {
          if (mpWs.readyState === WebSocket.OPEN) {
            mpWs.send(JSON.stringify({ type: 'leave' }));
          }
          mpWs.close();
        } catch {
          // ignore close errors
        }
        mpWs = null;
      }
      mpConnectedRoomId = null;
      mpPrevEnded = false;
      mpEndedReported = false;
      mpEndedOutcome = 'none';
      mpWinnerUid = null;
      hideRemotePeer();
      clearCoopZombies();
    }

    function applyRoomSnapshot(snapshot: RoomSnapshotPayload) {
      const cur = propsRef.current;
      const session = cur.multiplayerSession;
      if (!session) return;

      const mySnap = snapshot.players.find((p) => p.uid === session.myUid);
      const peerSnap = snapshot.players.find((p) => p.uid !== session.myUid);

      if (mpPrevEnded && !snapshot.ended) {
        // Rematch round restarted!
        mpEndedReported = false;
        mpEndedOutcome = 'none';
        mpWinnerUid = null;
        if (mySnap) {
          simStateRef.current = {
            x: mySnap.x,
            y: mySnap.y,
            z: mySnap.z,
            vy: 0,
            yaw: mySnap.yaw,
            grounded: true,
            coyoteTimer: 0.1,
            jumpBufferTimer: 0,
          };
        }
        attackCooldownTimer = 0;
        abilityCooldownTimer = 0;
        for (const p of projectiles) {
          p.active = false;
          p.group.visible = false;
        }
        clearCoopZombies();
        cur.onCombatFeedback(
          snapshot.mode === 'duel'
            ? 'Yangi 1 vs 1 Raund boshlandi!'
            : 'Yangi Co-op raund boshlandi!',
        );
      }
      mpPrevEnded = snapshot.ended;

      if (mySnap) {
        const nextHp = Math.max(0, Math.round(mySnap.hp));
        const nextMax = Math.max(1, Math.round(mySnap.maxHp));
        if (nextHp !== Math.round(playerHp)) {
          playerHp = nextHp;
          cur.onPlayerHpChange(nextHp, nextMax);
        }
      }

      if (peerSnap) {
        const appKey = JSON.stringify(peerSnap.appearance);
        if (!remotePeer.rig) {
          const rig = createPlayerRig(
            peerSnap.appearance,
            textures.shadowDisc,
            textures,
          );
          rig.root.add(peerBadgeSprite);
          scene.add(rig.root);
          remotePeer.rig = rig;
        }
        if (remotePeer.appearanceKey !== appKey) {
          remotePeer.appearanceKey = appKey;
          updatePlayerRigAppearance(remotePeer.rig, peerSnap.appearance);
        }
        if (remotePeer.weaponId !== peerSnap.weaponId) {
          remotePeer.weaponId = peerSnap.weaponId;
          updatePlayerRigWeapon(remotePeer.rig, peerSnap.weaponId);
        }
        if (remotePeer.shieldId !== peerSnap.shieldId) {
          remotePeer.shieldId = peerSnap.shieldId;
          updatePlayerRigShield(remotePeer.rig, peerSnap.shieldId);
        }
        if (!remotePeer.connected) {
          remotePeer.curX = peerSnap.x;
          remotePeer.curY = peerSnap.y;
          remotePeer.curZ = peerSnap.z;
          remotePeer.curYaw = peerSnap.yaw;
        }
        remotePeer.connected = true;
        remotePeer.uid = peerSnap.uid;
        remotePeer.displayName = peerSnap.displayName;
        remotePeer.isCreatorVip = peerSnap.isCreatorVip;
        remotePeer.targetX = peerSnap.x;
        remotePeer.targetY = peerSnap.y;
        remotePeer.targetZ = peerSnap.z;
        remotePeer.targetYaw = peerSnap.yaw;
        remotePeer.speed = peerSnap.speed;
        remotePeer.grounded = peerSnap.grounded;
        remotePeer.vy = peerSnap.vy;
        remotePeer.shieldBlocking = peerSnap.shieldBlocking;
        remotePeer.hp = peerSnap.hp;
        remotePeer.maxHp = peerSnap.maxHp;
        remotePeer.alive = peerSnap.alive;
        remotePeer.rig.root.visible = peerSnap.alive;
        redrawPeerBadge(
          peerSnap.displayName,
          peerSnap.isCreatorVip,
          peerSnap.hp,
          peerSnap.maxHp,
        );
      } else {
        hideRemotePeer();
      }

      if (snapshot.mode === 'duel') {
        clearZombies();
        clearCoopZombies();
        cur.onWaveChange(1, '1 vs 1 DUEL', 0, null);
      } else {
        clearZombies();
        const activeIds = new Set<string>();
        let aliveZombies = 0;
        let bossSnap: (typeof snapshot.zombies)[number] | undefined;

        for (const sz of snapshot.zombies) {
          activeIds.add(sz.id);
          if (sz.alive) {
            aliveZombies++;
            if (sz.isBoss) bossSnap = sz;
          }
          let rz = coopZombiesMap.get(sz.id);
          if (!rz) {
            const rig = createZombieRig(
              sz.tier,
              textures.shadowDisc,
              sz.scale,
              sz.isBoss && snapshot.levelNumber % 5 === 0,
            );
            rig.root.position.set(sz.x, 0, sz.z);
            scene.add(rig.root);
            rz = {
              id: sz.id,
              tier: sz.tier,
              isBoss: sz.isBoss,
              bossName: sz.bossName,
              scale: sz.scale,
              attackDamage: 10,
              rig,
              x: sz.x,
              z: sz.z,
              vx: 0,
              vz: 0,
              yaw: sz.yaw,
              hp: sz.hp,
              maxHp: sz.maxHp,
              alive: sz.alive,
              dyingTimer: sz.alive ? 0 : 0.01,
              flashTimer: 0,
              freezeTimer: sz.frozen ? 1 : 0,
              chillTimer: sz.chilled ? 1 : 0,
              poisonTimer: sz.poisoned ? 1 : 0,
              poisonTickTimer: 0,
              spikeHurtCooldown: 0,
              windupTimer: sz.windingUp ? 0.3 : 0,
              attackCooldown: 0,
              chargeTimer: 0,
              walkPhase: Math.random() * 4,
              targetX: sz.x,
              targetZ: sz.z,
              targetYaw: sz.yaw,
              lastHitSeq: sz.hitSeq,
            };
            coopZombiesMap.set(sz.id, rz);
          }

          rz.targetX = sz.x;
          rz.targetZ = sz.z;
          rz.targetYaw = sz.yaw;
          rz.hp = sz.hp;
          rz.maxHp = sz.maxHp;
          if (sz.hitSeq !== rz.lastHitSeq) {
            rz.lastHitSeq = sz.hitSeq;
            rz.flashTimer = 0.14;
            if (sz.alive) soundEngine.playZombieHit();
          }
          if (rz.alive && !sz.alive) {
            rz.alive = false;
            rz.dyingTimer = 0.36;
            rz.rig.hpBarBg.visible = false;
            rz.rig.freezeCube.visible = false;
          } else if (!rz.alive && sz.alive) {
            rz.alive = true;
            rz.dyingTimer = 0;
            rz.rig.bodyGroup.rotation.x = 0;
            rz.rig.bodyGroup.scale.setScalar(rz.scale);
            rz.rig.root.visible = true;
          }
          rz.freezeTimer = sz.frozen ? 1 : 0;
          rz.chillTimer = sz.chilled ? 1 : 0;
          rz.windupTimer = sz.windingUp ? 0.3 : 0;
          rz.rig.freezeCube.visible = sz.frozen && sz.alive;

          const ratio = Math.max(0.01, sz.hp / Math.max(1, sz.maxHp));
          rz.rig.hpBarBg.visible = sz.alive && sz.hp < sz.maxHp && sz.hp > 0;
          rz.rig.hpBarFill.scale.x = ratio;
          const fullW = 1.28 * Math.max(1, sz.scale * 0.72);
          rz.rig.hpBarFill.position.x = -(1 - ratio) * (fullW * 0.5);
        }

        for (const [id, rz] of coopZombiesMap.entries()) {
          if (!activeIds.has(id)) {
            scene.remove(rz.rig.root);
            coopZombiesMap.delete(id);
          }
        }

        cur.onWaveChange(
          snapshot.waveStage,
          snapshot.waveLabel,
          aliveZombies,
          bossSnap
            ? {
                name: bossSnap.bossName ?? 'Co-op Boss',
                hp: Math.round(bossSnap.hp),
                maxHp: Math.round(bossSnap.maxHp),
              }
            : null,
        );
      }

      cur.onMultiplayerHudUpdate?.({
        peerName: peerSnap?.displayName ?? session.peerName,
        peerIsVip: peerSnap?.isCreatorVip ?? session.peerIsVip,
        peerHp: peerSnap ? Math.round(peerSnap.hp) : 0,
        peerMaxHp: peerSnap ? Math.round(peerSnap.maxHp) : 100,
        peerAlive: Boolean(peerSnap?.alive),
        peerConnected: Boolean(peerSnap),
        mode: snapshot.mode,
        waveStage: snapshot.waveStage,
        waveLabel: snapshot.waveLabel,
        zombiesRemaining: snapshot.mode === 'duel' ? 0 : snapshot.zombies.filter((z) => z.alive).length,
        myKills: mySnap?.kills ?? 0,
        peerKills: peerSnap?.kills ?? 0,
        rematchReadyUids: snapshot.rematchReadyUids,
      });

      mpEndedOutcome = snapshot.outcome;
      mpWinnerUid = snapshot.winnerUid;

      if (!snapshot.ended && mpEndedReported) {
        mpEndedReported = false;
        const spawn = getMultiplayerSpawnPoint(snapshot.mode, mySnap?.slotIndex ?? 0);
        simStateRef.current = {
          x: spawn.x,
          y: spawn.y,
          z: spawn.z,
          vy: 0,
          yaw: spawn.yaw,
          grounded: true,
          coyoteTimer: 0.1,
          jumpBufferTimer: 0,
        };
        playerRig.root.position.set(spawn.x, spawn.y, spawn.z);
        playerRig.root.rotation.y = spawn.yaw;
        for (const p of projectiles) {
          p.active = false;
          p.group.visible = false;
        }
        cur.onMultiplayerEnded?.(null);
      } else if (snapshot.ended && !mpEndedReported) {
        mpEndedReported = true;
        if (
          snapshot.outcome === 'coop_victory' ||
          (snapshot.outcome === 'duel_ko' && snapshot.winnerUid === session.myUid)
        ) {
          soundEngine.playVictory();
        } else {
          soundEngine.playDefeat();
        }
        cur.onMultiplayerEnded?.({
          outcome: snapshot.outcome,
          winnerUid: snapshot.winnerUid,
          rematchReadyUids: snapshot.rematchReadyUids,
          myKills: mySnap?.kills ?? 0,
          peerKills: peerSnap?.kills ?? 0,
          peerName: peerSnap?.displayName ?? session.peerName,
        });
      } else if (snapshot.ended && mpEndedReported) {
        // Keep rematchReadyUids updated while modal is visible
        cur.onMultiplayerEnded?.({
          outcome: snapshot.outcome,
          winnerUid: snapshot.winnerUid,
          rematchReadyUids: snapshot.rematchReadyUids,
          myKills: mySnap?.kills ?? 0,
          peerKills: peerSnap?.kills ?? 0,
          peerName: peerSnap?.displayName ?? session.peerName,
        });
      }
    }

    function syncMultiplayerConnection() {
      const cur = propsRef.current;
      const session = cur.multiplayerSession;
      if (cur.phase !== 'playing' || !session) {
        if (mpWs) closeMpConnection();
        return;
      }
      if (mpConnectedRoomId === session.roomId && mpWs && mpWs.readyState <= WebSocket.OPEN) {
        return;
      }
      closeMpConnection();
      mpConnectedRoomId = session.roomId;

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws/multiplayer`);
      mpWs = ws;

      ws.addEventListener('open', () => {
        if (disposed || mpWs !== ws) return;
        const c = propsRef.current;
        const s = c.multiplayerSession;
        if (!s) return;
        const sh = c.equippedShieldId ? SHIELD_MAP[c.equippedShieldId] : undefined;
        ws.send(
          JSON.stringify({
            type: 'join',
            roomId: s.roomId,
            mode: s.mode,
            levelNumber: s.levelNumber,
            uid: s.myUid,
            displayName: c.displayName || 'Player',
            isCreatorVip: Boolean(c.isCreatorVip),
            appearance: c.appearance,
            weaponId: c.temporaryWeaponId ?? c.equippedWeaponId,
            shieldId: c.equippedShieldId,
            maxHp: c.playerMaxHp,
            shieldBlockReduction: sh?.blockReduction ?? 0,
            damageMultiplier: c.petDamageMultiplier,
          } satisfies ClientWsMessage),
        );
      });

      ws.addEventListener('message', (ev) => {
        if (disposed || mpWs !== ws) return;
        let msg: ServerWsMessage;
        try {
          msg = JSON.parse(String(ev.data)) as ServerWsMessage;
        } catch {
          return;
        }
        const c = propsRef.current;
        const s = c.multiplayerSession;
        if (!s) return;

        if (msg.type === 'joined') {
          simStateRef.current = {
            x: msg.spawn.x,
            y: msg.spawn.y,
            z: msg.spawn.z,
            vy: 0,
            yaw: msg.spawn.yaw,
            grounded: true,
            coyoteTimer: 0.1,
            jumpBufferTimer: 0,
          };
          playerRig.root.position.set(msg.spawn.x, msg.spawn.y, msg.spawn.z);
          playerRig.root.rotation.y = msg.spawn.yaw;
          playerHp = c.playerMaxHp;
          c.onPlayerHpChange(c.playerMaxHp, c.playerMaxHp);
          applyRoomSnapshot(msg.snapshot);
        } else if (msg.type === 'snapshot') {
          applyRoomSnapshot(msg.snapshot);
        } else if (msg.type === 'fx') {
          const e = msg.event;
          if (e.kind === 'zombie_slain') {
            soundEngine.playZombieDie();
            const coinCount = e.coinCount ?? 1;
            spawnDroppedCoins(e.x, e.z, coinCount, 1);
            spawnBurst(e.x, 1.2, e.z, 0xfacc15, e.isBoss ? 24 : 12);
            spawnShockwave(e.x, 0.05, e.z, e.colorHex, e.isBoss ? 6.2 : 2.6, 0.36);
            if (e.fromUid === s.myUid) {
              c.onSlayZombie(
                e.tier ?? 'medium',
                coinCount,
                e.xpReward ?? 24,
                Boolean(e.isBoss),
              );
            }
            return;
          }
          if (e.kind === 'hit') {
            if (e.targetUid === s.myUid) {
              lastHurtAgo = 0;
              if (e.blocked) {
                soundEngine.playShieldBlock();
              } else {
                soundEngine.playHurt();
              }
            }
            spawnBurst(e.x, e.y, e.z, e.colorHex, 8);
            return;
          }
          if (e.fromUid !== s.myUid) {
            if (e.kind === 'melee') {
              if (remotePeer.rig) remotePeer.rig.slashTimer = 0.24;
              spawnBurst(
                e.x + e.dirX * 1.3,
                e.y + 1.1,
                e.z + e.dirZ * 1.3,
                e.colorHex,
                8,
              );
              spawnShockwave(e.x + e.dirX * 1.0, e.y + 0.05, e.z + e.dirZ * 1.0, e.colorHex, 2.5, 0.24);
            } else if (e.kind === 'ability') {
              if (remotePeer.rig) remotePeer.rig.slashTimer = 0.34;
              spawnBurst(e.x, e.y + 1.2, e.z, e.colorHex, 18);
              spawnShockwave(e.x, e.y + 0.08, e.z, e.colorHex, Math.max(4, e.splashRadius ?? 5.5), 0.38);
            } else if (e.kind === 'projectile') {
              if (remotePeer.rig) remotePeer.rig.slashTimer = 0.18;
              spawnProjectile({
                kind: e.projectileKind ?? 'bullet',
                x: e.x,
                y: e.y,
                z: e.z,
                dirX: e.dirX,
                dirZ: e.dirZ,
                speed: e.projectileSpeed ?? 42,
                vy: e.projectileKind === 'boulder' ? 6.2 : 0,
                gravity: e.projectileKind === 'boulder' ? 22 : 0,
                damage: 0,
                splashRadius: e.splashRadius ?? 0,
                colorHex: e.colorHex,
                life: e.projectileKind === 'boulder' ? 1.4 : 0.9,
                scale: e.scale ?? 1,
                visualOnly: true,
              });
            }
          }
        }
      });

      ws.addEventListener('close', () => {
        if (mpWs === ws) {
          mpWs = null;
          mpConnectedRoomId = null;
        }
      });
    }
    syncMultiplayerFnRef.current = syncMultiplayerConnection;
    sendRematchFnRef.current = () => {
      sendMpMessage({ type: 'rematch' });
    };

    function resetAndStartCampaignLevel() {
      const cur = propsRef.current;
      secretAccessRef.current = { ...EMPTY_SECRET };
      lastNearbySecretKey = '';
      cur.onNearbySecretChange(null);
      cur.onTemporaryWeaponChange(null);
      updatePlayerRigWeapon(playerRig, cur.equippedWeaponId);
      const mp = cur.multiplayerSession;
      const initialSpawn = mp
        ? getMultiplayerSpawnPoint(mp.mode, mp.myUid < mp.peerUid ? 0 : 1)
        : { x: 0, y: 0, z: 10, yaw: Math.PI };
      simStateRef.current = {
        x: initialSpawn.x,
        y: initialSpawn.y,
        z: initialSpawn.z,
        vy: 0,
        yaw: initialSpawn.yaw,
        grounded: true,
        coyoteTimer: 0.1,
        jumpBufferTimer: 0,
      };
      playerHp = cur.playerMaxHp;
      lastHurtAgo = 5;
      spikePlayerHurtCd = 0;
      attackCooldownTimer = 0;
      abilityCooldownTimer = 0;
      waveTransitionTimer = 0;
      victoryDelayTimer = -1;
      levelFinished = false;
      for (const dc of droppedCoins) {
        dc.active = false;
        dc.mesh.visible = false;
      }
      for (const p of projectiles) {
        p.active = false;
        p.group.visible = false;
      }
      cur.onPlayerHpChange(playerHp, cur.playerMaxHp);
      if (mp) {
        clearZombies();
        clearCoopZombies();
        if (mp.mode === 'duel') {
          cur.onWaveChange(1, '1 vs 1 DUEL', 0, null);
          cur.onCombatFeedback(`${mp.peerName} bilan 1 vs 1 Duel! Zombilar yo‘q.`);
        } else {
          cur.onWaveChange(1, 'Co-op · 1-Mashq', 0, null);
          cur.onCombatFeedback(`${mp.peerName} bilan Zombilarga qarshi!`);
        }
      } else {
        clearCoopZombies();
        spawnWaveEnemies(1, cur.campaignLevel);
      }
    }
    startCampaignWaveFnRef.current = resetAndStartCampaignLevel;

    // Pet Followers
    interface PetFollower {
      mesh: THREE.Group;
      x: number;
      y: number;
      z: number;
    }
    const petFollowers: PetFollower[] = [];

    function rebuildPets(petIds: string[]) {
      for (const f of petFollowers) {
        scene.remove(f.mesh);
      }
      petFollowers.length = 0;

      const sim = simStateRef.current;
      petIds.forEach((petId, idx) => {
        const def = PET_MAP[petId];
        if (!def) return;
        const mesh = createPetMesh(def);
        const angle = (idx / Math.max(1, petIds.length)) * Math.PI + Math.PI * 0.7;
        const px = sim.x + Math.cos(angle) * 2.1;
        const pz = sim.z + Math.sin(angle) * 2.1;
        mesh.position.set(px, sim.y + 0.35, pz);
        scene.add(mesh);
        petFollowers.push({ mesh, x: px, y: sim.y + 0.35, z: pz });
      });
    }
    petSyncFnRef.current = rebuildPets;
    rebuildPets(propsRef.current.equippedPetIds);

    function syncWorldUnlocks(unlocked: string[], opened: string[]) {
      for (const [islandId, gate] of Object.entries(gateMeshes)) {
        gate.visible = !unlocked.includes(islandId);
      }
      for (const chest of runtimeChests) {
        chest.opened = opened.includes(chest.def.id);
        chest.lidPivot.rotation.x = chest.opened ? -1.15 : 0;
      }
    }
    worldStateSyncFnRef.current = syncWorldUnlocks;
    syncWorldUnlocks(
      propsRef.current.unlockedIslands,
      propsRef.current.openedChests,
    );

    // Input Listeners
    const keysDown = new Set<string>();
    let jumpEdge = false;
    let attackEdge = false;
    let abilityEdge = false;
    let isPointerAttackHeld = false;

    let camYaw = 0;
    let camPitch = 0.42;
    let camDist = 11.8;
    let isDragging = false;
    let downPointerX = 0;
    let downPointerY = 0;
    let downPointerButton = 0;
    let lastPointerX = 0;
    let lastPointerY = 0;

    const currentCamPos = new THREE.Vector3(0, 8, 22);
    const currentCamLook = new THREE.Vector3(0, 2, 0);

    function handleKeyDown(e: KeyboardEvent) {
      const code = e.code;
      const cur = propsRef.current;
      if (
        ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(
          code,
        ) &&
        cur.phase === 'playing' &&
        !cur.simulationPaused
      ) {
        if (document.activeElement?.tagName !== 'INPUT') {
          e.preventDefault();
        }
      }
      if (cur.simulationPaused) return;
      if (code === 'Space' && !e.repeat && !keysDown.has('Space')) {
        jumpEdge = true;
      }
      if (code === 'KeyE' && !e.repeat && cur.phase === 'playing') {
        const near = getNearestSecretInteractable(
          simStateRef.current.x,
          simStateRef.current.y,
          simStateRef.current.z,
          secretAccessRef.current,
        );
        if (near) {
          e.preventDefault();
          cur.onSecretInteractRequest(near.kind);
        }
      }
      if (code === 'KeyF' && !keysDown.has('KeyF')) {
        attackEdge = true;
      }
      if (code === 'KeyQ' && !keysDown.has('KeyQ')) {
        abilityEdge = true;
      }
      keysDown.add(code);
    }

    function handleKeyUp(e: KeyboardEvent) {
      keysDown.delete(e.code);
    }

    function handleBlur() {
      keysDown.clear();
      isDragging = false;
      isPointerAttackHeld = false;
    }

    function handlePointerDown(e: PointerEvent) {
      if (propsRef.current.phase !== 'playing') return;
      isDragging = true;
      downPointerX = e.clientX;
      downPointerY = e.clientY;
      downPointerButton = e.button;
      if (e.button === 0) {
        isPointerAttackHeld = true;
      }
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
    }

    function handlePointerMove(e: PointerEvent) {
      if (!isDragging || propsRef.current.phase !== 'playing') return;
      const sens = 0.0055 * (propsRef.current.settings.cameraSensitivity || 1);
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      camYaw -= dx * sens;
      camPitch = THREE.MathUtils.clamp(camPitch + dy * sens, 0.14, 1.15);
    }

    function handlePointerUp(e: PointerEvent) {
      if (e.button === 0) {
        isPointerAttackHeld = false;
      }
      if (isDragging && propsRef.current.phase === 'playing') {
        const moved = Math.hypot(e.clientX - downPointerX, e.clientY - downPointerY);
        if (moved < 6) {
          if (downPointerButton === 2) {
            abilityEdge = true;
          } else if (downPointerButton === 0) {
            attackEdge = true;
          }
        }
      }
      isDragging = false;
    }

    function handleContextMenu(e: MouseEvent) {
      if (propsRef.current.phase === 'playing') {
        e.preventDefault();
      }
    }

    function handleWheel(e: WheelEvent) {
      if (propsRef.current.phase !== 'playing') return;
      camDist = THREE.MathUtils.clamp(camDist + e.deltaY * 0.01, 6.5, 22);
    }

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', handlePointerDown);
    domEl.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    domEl.addEventListener('wheel', handleWheel, { passive: true });

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer?.setSize(w, h);
    });
    resizeObserver.observe(container);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let commitTimer = 0;
    let accumDist = 0;
    let didJumpSinceCommit = false;

    // Initial wave spawn
    resetAndStartCampaignLevel();

    function damageZombie(
      z: RuntimeZombie,
      dmg: number,
      knockDirX: number,
      knockDirZ: number,
      knockForce: number,
      burstHex: number,
    ) {
      if (!z.alive || z.dyingTimer > 0) return;

      z.hp = Math.max(0, z.hp - dmg);
      z.flashTimer = 0.14;
      z.vx += knockDirX * (z.isBoss ? knockForce * 0.4 : knockForce);
      z.vz += knockDirZ * (z.isBoss ? knockForce * 0.4 : knockForce);

      const ratio = Math.max(0.01, z.hp / z.maxHp);
      z.rig.hpBarBg.visible = z.hp < z.maxHp && z.hp > 0;
      z.rig.hpBarFill.scale.x = ratio;
      const fullW = 1.28 * Math.max(1, z.scale * 0.72);
      z.rig.hpBarFill.position.x = -(1 - ratio) * (fullW * 0.5);

      spawnBurst(z.x, 1.3 * z.scale, z.z, burstHex, 7);

      if (z.hp <= 0) {
        z.alive = false;
        z.dyingTimer = 0.36;
        z.rig.hpBarBg.visible = false;
        z.rig.freezeCube.visible = false;
        if (z.rig.bossAuraRing) z.rig.bossAuraRing.visible = false;
        soundEngine.playZombieDie();

        // Strictly 1 Coin per regular zombie, strictly 10 Coins per Boss zombie
        const coinCount = computeZombieCoinDropCount(z.tier, z.isBoss);
        const coinValue = 1;
        spawnDroppedCoins(z.x, z.z, coinCount, coinValue);
        spawnBurst(z.x, 1.2 * z.scale, z.z, 0xfacc15, z.isBoss ? 26 : 14);
        spawnShockwave(z.x, 0.05, z.z, z.isBoss ? 0xfacc15 : 0x38bdf8, z.isBoss ? 6.5 : 2.6, 0.38);
        const cfg = ZOMBIE_TIERS[z.tier];
        propsRef.current.onSlayZombie(
          z.tier,
          coinCount,
          z.isBoss ? cfg.xpReward * 2 : cfg.xpReward,
          z.isBoss,
        );
      } else {
        soundEngine.playZombieHit();
      }
      broadcastWaveStatus();
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 32);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    let skyClearFactor = 0;
    let lightningCooldown = 0.65;
    let lightningFlashTimer = 0;
    let prevTickPhase: string = propsRef.current.phase;
    const _stormBgColor = new THREE.Color(initialCfg.skyHex).multiplyScalar(0.65);
    const _clearBgColor = new THREE.Color(0x52b6ff);
    const _stormFogColor = new THREE.Color(initialCfg.fogHex).multiplyScalar(0.75);
    const _clearFogColor = new THREE.Color(0xbae6fd);
    const _stormHemiSky = new THREE.Color(initialCfg.hemiSkyHex);
    const _clearHemiSky = new THREE.Color(0xe0f2fe);
    const _stormCloudColor = new THREE.Color(0x0f172a);
    const _clearCloudColor = new THREE.Color(0xf1f5f9);
    const _stormSunColor = new THREE.Color(initialCfg.keyLightHex);
    const _clearSunColor = new THREE.Color(0xfffbeb);

    function tick() {
      if (disposed) return;
      const rawDt = clock.getDelta();
      const frameDt = Math.min(rawDt, 0.05);
      if (hitstopTimer > 0) {
        hitstopTimer = Math.max(0, hitstopTimer - frameDt);
      }
      const dt = hitstopTimer > 0 ? frameDt * 0.15 : frameDt;
      const elapsed = clock.elapsedTime;
      const cur = propsRef.current;

      if (cur.phase === 'playing' && prevTickPhase !== 'playing') {
        lightningCooldown = 0.35;
      }
      prevTickPhase = cur.phase;

      // Ambient world animations & storm/lightning vs victory clear-sky transition
      skyUniforms.uTime.value = elapsed;
      const mpWin =
        Boolean(cur.multiplayerSession) &&
        (mpEndedOutcome === 'coop_victory' ||
          (mpEndedOutcome === 'duel_ko' && mpWinnerUid === cur.multiplayerSession?.myUid));
      const isVictoryClear =
        cur.phase === 'victory' || levelFinished || victoryDelayTimer > 0 || mpWin;
      const clearTarget = isVictoryClear ? 1 : 0;
      skyClearFactor += (clearTarget - skyClearFactor) * (1 - Math.exp(-2.6 * frameDt));
      skyUniforms.uClearSky.value = skyClearFactor;

      if (isVictoryClear) {
        lightningFlashTimer = 0;
        lightningBolt.visible = false;
        lightningLight.intensity = 0;
        skyUniforms.uLightning.value = 0;
      } else {
        lightningCooldown -= frameDt;
        if (lightningCooldown <= 0) {
          lightningCooldown = 2.0 + Math.random() * 2.8;
          lightningFlashTimer = 0.62;
          const angle =
            Math.random() < 0.85
              ? -Math.PI * (0.28 + Math.random() * 0.44)
              : Math.random() * Math.PI * 2;
          const dist = 46 + Math.random() * 20;
          rebuildLightningBolt(Math.cos(angle) * dist, Math.sin(angle) * dist);
        }
        if (lightningFlashTimer > 0) {
          lightningFlashTimer = Math.max(0, lightningFlashTimer - frameDt);
          const p = lightningFlashTimer / 0.62;
          // Crisp double-flicker storm lightning envelope
          const pulse =
            p > 0.68 ? (p - 0.68) / 0.32 : p > 0.38 && p < 0.58 ? 0.9 : p * 0.5;
          skyUniforms.uLightning.value = pulse;
          lightningLight.intensity = pulse * 260;
          lightningBolt.visible = pulse > 0.16;
          lightningMat.opacity = Math.min(1, pulse * 1.15);
          lightningFlashGlowMat.opacity = Math.min(0.95, pulse * 0.95);
        } else {
          skyUniforms.uLightning.value = 0;
          lightningLight.intensity = 0;
          lightningBolt.visible = false;
        }
      }

      // Blend world sky, fog, sun, clouds, and celestial bodies between Storm Darkness and Victory Bright Sky
      const cfgNow = cur.campaignLevel;
      _stormBgColor.setHex(cfgNow.skyHex).multiplyScalar(0.65);
      _stormFogColor.setHex(cfgNow.fogHex).multiplyScalar(0.75);
      _stormHemiSky.setHex(cfgNow.hemiSkyHex);
      _stormSunColor.setHex(cfgNow.keyLightHex);
      if (scene.background instanceof THREE.Color) {
        scene.background.copy(_stormBgColor).lerp(_clearBgColor, skyClearFactor);
      }
      fog.color.copy(_stormFogColor).lerp(_clearFogColor, skyClearFactor);
      fog.density = cfgNow.fogDensity * 1.15 * (1 - skyClearFactor) + 0.0042 * skyClearFactor;
      hemiLight.color.copy(_stormHemiSky).lerp(_clearHemiSky, skyClearFactor);
      hemiLight.intensity = 0.72 + skyClearFactor * 1.18 + skyUniforms.uLightning.value * 0.65;
      sunLight.color.copy(_stormSunColor).lerp(_clearSunColor, skyClearFactor);
      sunLight.intensity = 1.32 + skyClearFactor * 1.55 + skyUniforms.uLightning.value * 1.4;
      cloudMat.color.copy(_stormCloudColor).lerp(_clearCloudColor, skyClearFactor);
      cloudMat.emissive.setHex(
        skyClearFactor > 0.5
          ? 0xbae6fd
          : skyUniforms.uLightning.value > 0.15
          ? 0x38bdf8
          : 0x060b16,
      );
      cloudMat.emissiveIntensity =
        0.28 + skyClearFactor * 0.35 + skyUniforms.uLightning.value * 0.9;

      const showNightBodies = skyClearFactor < 0.65;
      moonMesh.visible = showNightBodies;
      moonHalo.visible = showNightBodies;
      moonGlow.visible = showNightBodies;
      starField.visible = showNightBodies;
      victorySunMesh.visible = skyClearFactor > 0.25;
      victorySunGlow.visible = skyClearFactor > 0.25;
      victorySunGlowMat.opacity = Math.min(0.85, skyClearFactor * 0.85);

      starCrystal.rotation.y = elapsed * 1.1;
      starCrystal.position.y = 3.6 + Math.sin(elapsed * 2.2) * 0.25;
      giantEgg.rotation.y = elapsed * 0.8;
      giantEgg.position.y = 7.1 + Math.sin(elapsed * 1.8) * 0.2;
      coinSign.rotation.z = elapsed * 1.3;
      shrineSpire.rotation.y = elapsed * 0.9;
      skyCrownRing.rotation.z = elapsed * 0.22;
      starField.rotation.y = elapsed * 0.012;

      const nowMs = Date.now();
      for (const node of runtimeNodes) {
        if (!node.mesh.visible) {
          if (nowMs >= node.respawnAt) {
            node.mesh.visible = true;
          }
          continue;
        }
        node.mesh.rotation.y = elapsed * 2.4;
        node.mesh.position.y = node.def.y + Math.sin(elapsed * 3 + node.def.x) * 0.16;
        node.mesh.scale.setScalar(0.92 + Math.sin(elapsed * 4.2 + node.def.x) * 0.08);
      }

      if (cur.phase !== 'playing') {
        // Orbit camera over spooky haunted arena in account/title/victory/defeat/paused
        const orbitAngle = elapsed * 0.18;
        _vec3A.set(
          Math.sin(orbitAngle) * 28,
          14.5 + Math.sin(elapsed * 0.4) * 1.8,
          Math.cos(orbitAngle) * 28,
        );
        camera.position.lerp(_vec3A, 1 - Math.exp(-4 * dt));
        _vec3B.set(0, 2.5, -4);
        camera.lookAt(_vec3B);
      } else if (cur.simulationPaused) {
        // Freeze combat simulation safely while entering roof/border passcode
      } else {
        // Victory celebration delay before opening Victory screen
        if (victoryDelayTimer > 0) {
          victoryDelayTimer = Math.max(0, victoryDelayTimer - frameDt);
          if (victoryDelayTimer === 0 && !levelFinished) {
            levelFinished = true;
            const hpRatio = Math.max(
              0.05,
              playerHp / Math.max(1, cur.playerMaxHp),
            );
            cur.onLevelVictory(cur.campaignLevel.levelNumber, hpRatio);
          }
        }

        // Read keyboard + mobile input
        let moveX = cur.mobileInputRef.current.moveX;
        let moveZ = cur.mobileInputRef.current.moveZ;

        if (keysDown.has('KeyA') || keysDown.has('ArrowLeft')) moveX -= 1;
        if (keysDown.has('KeyD') || keysDown.has('ArrowRight')) moveX += 1;
        if (keysDown.has('KeyW') || keysDown.has('ArrowUp')) moveZ -= 1;
        if (keysDown.has('KeyS') || keysDown.has('ArrowDown')) moveZ += 1;

        const running =
          keysDown.has('ShiftLeft') ||
          keysDown.has('ShiftRight') ||
          cur.mobileInputRef.current.runActive;

        const shieldBlocking =
          keysDown.has('KeyR') || cur.mobileInputRef.current.blockActive;
        if (shieldBlocking !== lastBlockingBroadcast) {
          lastBlockingBroadcast = shieldBlocking;
          cur.onShieldBlockState(shieldBlocking);
        }

        const mobileJump = cur.mobileInputRef.current.jumpQueued;
        const jumpRequested = jumpEdge || mobileJump;
        jumpEdge = false;
        cur.mobileInputRef.current.jumpQueued = false;

        const attackRequested = attackEdge || cur.mobileInputRef.current.attackQueued;
        attackEdge = false;
        cur.mobileInputRef.current.attackQueued = false;

        const abilityRequested = abilityEdge || cur.mobileInputRef.current.abilityQueued;
        abilityEdge = false;
        cur.mobileInputRef.current.abilityQueued = false;

        // Tick combat timers
        attackCooldownTimer = Math.max(0, attackCooldownTimer - frameDt);
        abilityCooldownTimer = Math.max(0, abilityCooldownTimer - frameDt);
        abilitySpeedTimer = Math.max(0, abilitySpeedTimer - frameDt);
        venomBonusTimer = Math.max(0, venomBonusTimer - frameDt);
        doubleCoinsTimer = Math.max(0, doubleCoinsTimer - frameDt);
        spinSlashTimer = Math.max(0, spinSlashTimer - frameDt);
        spikePlayerHurtCd = Math.max(0, spikePlayerHurtCd - frameDt);
        lastHurtAgo += frameDt;

        // Keep playerHp synced when maxHp increases
        const maxHp = cur.playerMaxHp;
        if (playerHp > maxHp) {
          playerHp = maxHp;
        }
        if (lastHurtAgo > 4.5 && playerHp < maxHp && playerHp > 0) {
          const prevFloor = Math.floor(playerHp);
          playerHp = Math.min(maxHp, playerHp + Math.max(4.5, maxHp * 0.03) * frameDt);
          if (Math.floor(playerHp) !== prevFloor) {
            cur.onPlayerHpChange(Math.round(playerHp), maxHp);
          }
        }

        const effectiveSpeedMult =
          cur.speedMultiplier *
          (abilitySpeedTimer > 0 ? 1.4 : 1.0) *
          (shieldBlocking ? 0.65 : 1.0);

        const prevX = simStateRef.current.x;
        const prevZ = simStateRef.current.z;

        const step = stepPlayerPhysics(
          simStateRef.current,
          moveX,
          moveZ,
          camYaw,
          running,
          jumpRequested,
          effectiveSpeedMult,
          cur.unlockedIslands,
          dt,
          secretAccessRef.current,
        );
        simStateRef.current = step.state;
        const sim = step.state;
        const playerVx = dt > 0.001 ? (sim.x - prevX) / dt : 0;
        const playerVz = dt > 0.001 ? (sim.z - prevZ) / dt : 0;

        if (step.jumped) {
          didJumpSinceCommit = true;
          spawnBurst(sim.x, sim.y + 0.15, sim.z, 0x22d3ee, 7);
          spawnShockwave(sim.x, sim.y + 0.04, sim.z, 0x22d3ee, 2.2, 0.28);
        }
        if (!wasGroundedLastFrame && sim.grounded) {
          spawnBurst(sim.x, sim.y + 0.12, sim.z, 0x38bdf8, 8);
          spawnShockwave(sim.x, sim.y + 0.04, sim.z, 0x38bdf8, 2.4, 0.3);
        }
        wasGroundedLastFrame = sim.grounded;

        if (running && step.speed > 10 && sim.grounded) {
          sprintTrailTimer -= frameDt;
          if (sprintTrailTimer <= 0) {
            sprintTrailTimer = 0.09;
            spawnBurst(sim.x, sim.y + 0.25, sim.z, 0x22d3ee, 2);
          }
        } else {
          sprintTrailTimer = 0;
        }
        if (step.fellOut) {
          playerHp = maxHp;
          cur.onPlayerHpChange(playerHp, maxHp);
          cur.onFellOut();
        }

        const nearSecret = getNearestSecretInteractable(
          sim.x,
          sim.y,
          sim.z,
          secretAccessRef.current,
        );
        const nearSecretKey = nearSecret
          ? `${nearSecret.kind}:${nearSecret.alreadyUnlocked ? '1' : '0'}`
          : '';
        if (nearSecretKey !== lastNearbySecretKey) {
          lastNearbySecretKey = nearSecretKey;
          cur.onNearbySecretChange(nearSecret);
        }

        const stepDist = Math.hypot(sim.x - prevX, sim.z - prevZ);
        accumDist += stepDist;

        const activeWeaponId = cur.temporaryWeaponId ?? cur.equippedWeaponId;
        const weapon = resolveActiveWeapon(activeWeaponId);
        const shield = cur.equippedShieldId
          ? SHIELD_MAP[cur.equippedShieldId]
          : undefined;
        const weaponGlowHex =
          parseInt(weapon.glowColor.replace('#', ''), 16) || 0xfacc15;
        const effectiveAttackCd = weapon.attackCooldown;

        abilityCdBroadcastTimer += frameDt;
        if (
          abilityCdBroadcastTimer >= 0.1 ||
          (abilityCooldownTimer === 0 && lastBroadcastCd !== 0)
        ) {
          abilityCdBroadcastTimer = 0;
          const rounded = Number(abilityCooldownTimer.toFixed(1));
          if (rounded !== lastBroadcastCd) {
            lastBroadcastCd = rounded;
            cur.onAbilityCooldown(abilityCooldownTimer, weapon.abilityCooldown);
          }
        }

        const mpSession = cur.multiplayerSession ?? null;

        // Helper for soft-assisted ranged forward direction toward target (Peer in Duel, Co-op Zombies, or Solo Zombies)
        const getAimDirection = () => {
          const baseFwdX = Math.sin(sim.yaw);
          const baseFwdZ = Math.cos(sim.yaw);
          let bestDx = baseFwdX;
          let bestDz = baseFwdZ;
          let bestScore = Infinity;

          if (mpSession?.mode === 'duel') {
            if (remotePeer.connected && remotePeer.alive) {
              const dx = remotePeer.curX - sim.x;
              const dz = remotePeer.curZ - sim.z;
              const dist = Math.hypot(dx, dz);
              if (dist >= 0.5 && dist <= weapon.range + 6) {
                const dot = (dx * baseFwdX + dz * baseFwdZ) / dist;
                if (dot > 0.68) {
                  return { x: dx / dist, z: dz / dist };
                }
              }
            }
            return { x: bestDx, z: bestDz };
          }

          const targetIterable = mpSession?.mode === 'coop' ? coopZombiesMap.values() : runtimeZombies;
          for (const z of targetIterable) {
            if (!z.alive) continue;
            const dx = z.x - sim.x;
            const dz = z.z - sim.z;
            const dist = Math.hypot(dx, dz);
            if (dist < 0.5 || dist > weapon.range + 4) continue;
            const dot = (dx * baseFwdX + dz * baseFwdZ) / dist;
            if (dot > 0.72 && dist < bestScore) {
              bestScore = dist;
              bestDx = dx / dist;
              bestDz = dz / dist;
            }
          }
          return { x: bestDx, z: bestDz };
        };

        const holdFireActive =
          Boolean(weapon.autoFire) &&
          (keysDown.has('KeyF') ||
            isPointerAttackHeld ||
            cur.mobileInputRef.current.attackHeld);

        if ((attackRequested || holdFireActive) && attackCooldownTimer <= 0) {
          attackCooldownTimer = effectiveAttackCd;

          if (weapon.category === 'dagger') {
            playerRig.slashTimer = 0.24;
            slashArcTimer = 0.22;
            slashArcBaseScale = Math.max(1, weapon.range / 3.4);
            slashArcMat.color.setHex(weaponGlowHex);
            slashArcMesh.position.set(sim.x, sim.y + 1.25, sim.z);
            slashArcMesh.rotation.y = sim.yaw - Math.PI / 2;
            slashArcMesh.scale.setScalar(slashArcBaseScale * 0.8);
            slashArcMesh.visible = true;
            soundEngine.playSlash();

            const fwdX = Math.sin(sim.yaw);
            const fwdZ = Math.cos(sim.yaw);
            const dmg = computeWeaponStrikeDamage(
              weapon,
              false,
              cur.petDamageMultiplier,
            );

            if (mpSession) {
              sendMpMessage({
                type: 'attack',
                kind: 'melee',
                weaponId: activeWeaponId,
                x: sim.x,
                y: sim.y,
                z: sim.z,
                dirX: fwdX,
                dirZ: fwdZ,
                dmg,
                range: weapon.range,
                colorHex: weaponGlowHex,
              });
            } else {
              let hitAny = false;
              for (const z of runtimeZombies) {
                if (!z.alive) continue;
                const dx = z.x - sim.x;
                const dz = z.z - sim.z;
                const dist = Math.hypot(dx, dz);
                const reach = weapon.range + z.scale * 0.6;
                if (dist <= reach) {
                  const dot = dist > 0.05 ? (dx * fwdX + dz * fwdZ) / dist : 1;
                  if (dot > 0.1 || dist < 2.2) {
                    const invD = dist > 0.01 ? 1 / dist : 1;
                    damageZombie(
                      z,
                      dmg,
                      dx * invD,
                      dz * invD,
                      6.2,
                      weaponGlowHex,
                    );
                    hitAny = true;
                  }
                }
              }
              if (hitAny) {
                hitstopTimer = 0.04;
              }
            }
          } else {
            // Ranged Weapons: Bow, Automatic Rifle, Slingshot
            playerRig.slashTimer = 0.18;
            const aim = getAimDirection();
            const dmg = computeWeaponStrikeDamage(
              weapon,
              false,
              cur.petDamageMultiplier,
            );
            const projSpd = weapon.projectileSpeed ?? 42;
            const muzzleX = sim.x + aim.x * 0.85;
            const muzzleZ = sim.z + aim.z * 0.85;

            if (weapon.category === 'bow') {
              soundEngine.playBowShoot();
              spawnProjectile({
                kind: 'arrow',
                x: muzzleX,
                y: sim.y + 1.35,
                z: muzzleZ,
                dirX: aim.x,
                dirZ: aim.z,
                speed: projSpd,
                damage: dmg,
                splashRadius: weapon.splashRadius ?? 0,
                knockback: 5.5,
                colorHex: weaponGlowHex,
                life: 0.9,
                visualOnly: Boolean(mpSession),
              });
              if (mpSession) {
                sendMpMessage({
                  type: 'attack',
                  kind: 'projectile',
                  weaponId: activeWeaponId,
                  projectileKind: 'arrow',
                  x: muzzleX,
                  y: sim.y + 1.35,
                  z: muzzleZ,
                  dirX: aim.x,
                  dirZ: aim.z,
                  dmg,
                  range: weapon.range,
                  splashRadius: weapon.splashRadius ?? 0,
                  projectileSpeed: projSpd,
                  colorHex: weaponGlowHex,
                });
              }
            } else if (weapon.category === 'rifle') {
              soundEngine.playRifleShoot();
              const spread = (Math.random() - 0.5) * 0.06;
              const cos = Math.cos(spread);
              const sin = Math.sin(spread);
              const dirX = aim.x * cos - aim.z * sin;
              const dirZ = aim.x * sin + aim.z * cos;
              spawnProjectile({
                kind: 'bullet',
                x: muzzleX,
                y: sim.y + 1.38,
                z: muzzleZ,
                dirX,
                dirZ,
                speed: projSpd,
                damage: dmg,
                knockback: 2.2,
                colorHex: weaponGlowHex,
                life: 0.62,
                visualOnly: Boolean(mpSession),
              });
              if (mpSession) {
                sendMpMessage({
                  type: 'attack',
                  kind: 'projectile',
                  weaponId: activeWeaponId,
                  projectileKind: 'bullet',
                  x: muzzleX,
                  y: sim.y + 1.38,
                  z: muzzleZ,
                  dirX,
                  dirZ,
                  dmg,
                  range: weapon.range,
                  projectileSpeed: projSpd,
                  colorHex: weaponGlowHex,
                });
              }
            } else {
              // Slingshot parabolic AoE boulder
              soundEngine.playSlingshotLaunch();
              spawnProjectile({
                kind: 'boulder',
                x: muzzleX,
                y: sim.y + 1.45,
                z: muzzleZ,
                dirX: aim.x,
                dirZ: aim.z,
                speed: projSpd,
                vy: 6.2,
                gravity: 22,
                damage: dmg,
                splashRadius: weapon.splashRadius ?? 4.5,
                knockback: 10.5,
                colorHex: weaponGlowHex,
                life: 1.4,
                scale: 1.05,
                visualOnly: Boolean(mpSession),
              });
              if (mpSession) {
                sendMpMessage({
                  type: 'attack',
                  kind: 'projectile',
                  weaponId: activeWeaponId,
                  projectileKind: 'boulder',
                  x: muzzleX,
                  y: sim.y + 1.45,
                  z: muzzleZ,
                  dirX: aim.x,
                  dirZ: aim.z,
                  dmg,
                  range: weapon.range,
                  splashRadius: weapon.splashRadius ?? 4.5,
                  projectileSpeed: projSpd,
                  vy: 6.2,
                  gravity: 22,
                  colorHex: weaponGlowHex,
                  scale: 1.05,
                });
              }
            }
          }
        }

        if (abilityRequested && abilityCooldownTimer <= 0) {
          abilityCooldownTimer = weapon.abilityCooldown;
          lastBroadcastCd = -1;
          playerRig.slashTimer = 0.34;
          soundEngine.playAbility();

          const fwdX = Math.sin(sim.yaw);
          const fwdZ = Math.cos(sim.yaw);
          const skillDmg = computeWeaponStrikeDamage(
            weapon,
            true,
            cur.petDamageMultiplier,
          );
          let hitCount = 0;

          ringMaxRadius =
            weapon.abilityId === 'meteor_judgment' ||
            weapon.abilityId === 'seismic_boulder' ||
            weapon.abilityId === 'immortal_eclipse' ||
            weapon.abilityId === 'singularity_cataclysm'
              ? 10.5
              : weapon.category !== 'dagger'
              ? 7.8
              : weapon.abilityId === 'fire_nova' ||
                weapon.abilityId === 'venom_whirlwind' ||
                weapon.abilityId === 'abyssal_rift'
              ? weapon.range * 1.7
              : weapon.range * 1.45;
          ringAnimTimer = 0.42;
          abilityRingMat.color.setHex(weaponGlowHex);
          abilityRing.position.set(sim.x, sim.y + 0.16, sim.z);
          abilityRing.visible = true;

          const mpSentAbility = Boolean(mpSession);
          if (
            weapon.abilityId === 'quick_lunge' ||
            weapon.abilityId === 'blood_lunge'
          ) {
            const lungeDist = weapon.abilityId === 'blood_lunge' ? 4.0 : 3.4;
            const lungePos = resolveCircleCollisions(
              sim.x + fwdX * lungeDist,
              sim.z + fwdZ * lungeDist,
              0.65,
              cur.unlockedIslands,
              sim.y,
              secretAccessRef.current,
            );
            simStateRef.current.x = lungePos.x;
            simStateRef.current.z = lungePos.z;
            spawnBurst(sim.x, sim.y + 1.0, sim.z, weaponGlowHex, 14);
            if (mpSentAbility) {
              sendMpMessage({
                type: 'attack',
                kind: 'ability',
                weaponId: activeWeaponId,
                abilityId: weapon.abilityId,
                x: lungePos.x,
                y: sim.y,
                z: lungePos.z,
                dirX: fwdX,
                dirZ: fwdZ,
                dmg: skillDmg,
                range: weapon.range + 1.5,
                colorHex: weaponGlowHex,
                lungeToX: lungePos.x,
                lungeToZ: lungePos.z,
              });
            } else {
              for (const z of runtimeZombies) {
                if (!z.alive) continue;
                const dist = Math.hypot(z.x - lungePos.x, z.z - lungePos.z);
                if (dist <= weapon.range + 1.5) {
                  const invD = dist > 0.01 ? 1 / dist : 1;
                  damageZombie(
                    z,
                    skillDmg,
                    (z.x - sim.x) * invD,
                    (z.z - sim.z) * invD,
                    9.0,
                    weaponGlowHex,
                  );
                  hitCount++;
                }
              }
            }
          } else if (weapon.abilityId === 'fire_nova') {
            spawnBurst(sim.x, sim.y + 1.1, sim.z, 0xf97316, 20);
            if (mpSentAbility) {
              sendMpMessage({
                type: 'attack',
                kind: 'ability',
                weaponId: activeWeaponId,
                abilityId: weapon.abilityId,
                x: sim.x,
                y: sim.y,
                z: sim.z,
                dirX: fwdX,
                dirZ: fwdZ,
                dmg: skillDmg,
                range: weapon.range * 1.75,
                colorHex: 0xf97316,
              });
            } else {
              for (const z of runtimeZombies) {
                if (!z.alive) continue;
                const dx = z.x - sim.x;
                const dz = z.z - sim.z;
                const dist = Math.hypot(dx, dz);
                if (dist <= weapon.range * 1.75) {
                  const invD = dist > 0.01 ? 1 / dist : 1;
                  damageZombie(z, skillDmg, dx * invD, dz * invD, 12.0, 0xfb923c);
                  hitCount++;
                }
              }
            }
          } else if (weapon.abilityId === 'frost_shatter') {
            spawnBurst(sim.x, sim.y + 1.1, sim.z, 0x38bdf8, 18);
            if (mpSentAbility) {
              sendMpMessage({
                type: 'attack',
                kind: 'ability',
                weaponId: activeWeaponId,
                abilityId: weapon.abilityId,
                x: sim.x,
                y: sim.y,
                z: sim.z,
                dirX: fwdX,
                dirZ: fwdZ,
                dmg: skillDmg,
                range: weapon.range * 1.75,
                colorHex: 0x38bdf8,
                freezeOnHit: true,
              });
            } else {
              for (const z of runtimeZombies) {
                if (!z.alive) continue;
                const dx = z.x - sim.x;
                const dz = z.z - sim.z;
                const dist = Math.hypot(dx, dz);
                if (dist <= weapon.range * 1.75) {
                  z.freezeTimer = 3.5;
                  z.windupTimer = 0;
                  z.rig.freezeCube.visible = true;
                  const invD = dist > 0.01 ? 1 / dist : 1;
                  damageZombie(z, skillDmg, dx * invD, dz * invD, 3.0, 0x67e8f9);
                  hitCount++;
                }
              }
            }
          } else if (
            weapon.abilityId === 'chain_lightning' ||
            weapon.abilityId === 'typhoon_arc'
          ) {
            abilitySpeedTimer = weapon.abilityId === 'typhoon_arc' ? 3.5 : 3.0;
            const chainLimit = weapon.abilityId === 'typhoon_arc' ? 7 : 5;
            spawnBurst(sim.x, sim.y + 1.3, sim.z, 0x22d3ee, 20);
            if (mpSentAbility) {
              sendMpMessage({
                type: 'attack',
                kind: 'ability',
                weaponId: activeWeaponId,
                abilityId: weapon.abilityId,
                x: sim.x,
                y: sim.y,
                z: sim.z,
                dirX: fwdX,
                dirZ: fwdZ,
                dmg: skillDmg,
                range: weapon.range * 2.1,
                colorHex: 0x22d3ee,
              });
            } else {
              const candidates = runtimeZombies
                .filter(
                  (z) =>
                    z.alive &&
                    Math.hypot(z.x - sim.x, z.z - sim.z) <= weapon.range * 2.1,
                )
                .sort(
                  (a, b) =>
                    Math.hypot(a.x - sim.x, a.z - sim.z) -
                    Math.hypot(b.x - sim.x, b.z - sim.z),
                )
                .slice(0, chainLimit);
              for (const z of candidates) {
                const dx = z.x - sim.x;
                const dz = z.z - sim.z;
                const invD = Math.max(0.01, Math.hypot(dx, dz));
                damageZombie(z, skillDmg, dx / invD, dz / invD, 7.0, 0x22d3ee);
                hitCount++;
              }
            }
          } else if (weapon.abilityId === 'venom_whirlwind') {
            spinSlashTimer = 0.45;
            venomBonusTimer = 6.0;
            spawnBurst(sim.x, sim.y + 1.0, sim.z, 0x4ade80, 22);
            if (mpSentAbility) {
              sendMpMessage({
                type: 'attack',
                kind: 'ability',
                weaponId: activeWeaponId,
                abilityId: weapon.abilityId,
                x: sim.x,
                y: sim.y,
                z: sim.z,
                dirX: fwdX,
                dirZ: fwdZ,
                dmg: skillDmg,
                range: weapon.range * 1.8,
                colorHex: 0x4ade80,
                poisonOnHit: true,
              });
            } else {
              for (const z of runtimeZombies) {
                if (!z.alive) continue;
                const dx = z.x - sim.x;
                const dz = z.z - sim.z;
                const dist = Math.hypot(dx, dz);
                if (dist <= weapon.range * 1.8) {
                  z.poisonTimer = 3.2;
                  z.poisonTickTimer = 0.5;
                  const invD = dist > 0.01 ? 1 / dist : 1;
                  damageZombie(z, skillDmg, dx * invD, dz * invD, 7.5, 0x4ade80);
                  hitCount++;
                }
              }
            }
          } else if (weapon.abilityId === 'meteor_judgment') {
            doubleCoinsTimer = 6.0;
            const healAmt = Math.round(maxHp * 0.35);
            if (!mpSentAbility) {
              playerHp = Math.min(maxHp, playerHp + healAmt);
              cur.onPlayerHpChange(Math.round(playerHp), maxHp);
            }
            spawnBurst(sim.x, sim.y + 1.6, sim.z, 0xfef08a, 24);
            if (mpSentAbility) {
              sendMpMessage({
                type: 'attack',
                kind: 'ability',
                weaponId: activeWeaponId,
                abilityId: weapon.abilityId,
                x: sim.x,
                y: sim.y,
                z: sim.z,
                dirX: fwdX,
                dirZ: fwdZ,
                dmg: skillDmg,
                range: weapon.range * 2.2,
                colorHex: 0xfef08a,
                healSelfAmount: healAmt,
              });
            } else {
              for (const z of runtimeZombies) {
                if (!z.alive) continue;
                const dx = z.x - sim.x;
                const dz = z.z - sim.z;
                const dist = Math.hypot(dx, dz);
                if (dist <= weapon.range * 2.2) {
                  const invD = dist > 0.01 ? 1 / dist : 1;
                  damageZombie(z, skillDmg, dx * invD, dz * invD, 11.0, 0xfef08a);
                  hitCount++;
                }
              }
            }
          } else if (
            weapon.abilityId === 'shadow_cleave' ||
            weapon.abilityId === 'moon_cleave'
          ) {
            const dashPos = resolveCircleCollisions(
              sim.x + fwdX * 4.4,
              sim.z + fwdZ * 4.4,
              0.65,
              cur.unlockedIslands,
              sim.y,
              secretAccessRef.current,
            );
            simStateRef.current.x = dashPos.x;
            simStateRef.current.z = dashPos.z;
            const cleaveRadius = weapon.abilityId === 'moon_cleave' ? 6.8 : 6.2;
            spawnBurst(dashPos.x, sim.y + 1.2, dashPos.z, weaponGlowHex, 24);
            if (mpSentAbility) {
              sendMpMessage({
                type: 'attack',
                kind: 'ability',
                weaponId: activeWeaponId,
                abilityId: weapon.abilityId,
                x: dashPos.x,
                y: sim.y,
                z: dashPos.z,
                dirX: fwdX,
                dirZ: fwdZ,
                dmg: skillDmg,
                range: cleaveRadius,
                colorHex: weaponGlowHex,
                lungeToX: dashPos.x,
                lungeToZ: dashPos.z,
              });
            } else {
              for (const z of runtimeZombies) {
                if (!z.alive) continue;
                const dist = Math.hypot(z.x - dashPos.x, z.z - dashPos.z);
                if (dist <= cleaveRadius) {
                  const invD = dist > 0.01 ? 1 / dist : 1;
                  damageZombie(z, skillDmg, (z.x - sim.x) * invD, (z.z - sim.z) * invD, 11, weaponGlowHex);
                  hitCount++;
                }
              }
            }
          } else if (
            weapon.abilityId === 'abyssal_rift' ||
            weapon.abilityId === 'seraph_rift'
          ) {
            abilitySpeedTimer = 3.5;
            const healAmt = weapon.abilityId === 'seraph_rift' ? Math.round(maxHp * 0.2) : 0;
            if (!mpSentAbility && healAmt > 0) {
              playerHp = Math.min(maxHp, playerHp + healAmt);
              cur.onPlayerHpChange(Math.round(playerHp), maxHp);
            }
            const riftRadius = weapon.abilityId === 'seraph_rift' ? 7.8 : 7.2;
            spawnBurst(sim.x, sim.y + 1.3, sim.z, weaponGlowHex, 24);
            if (mpSentAbility) {
              sendMpMessage({
                type: 'attack',
                kind: 'ability',
                weaponId: activeWeaponId,
                abilityId: weapon.abilityId,
                x: sim.x,
                y: sim.y,
                z: sim.z,
                dirX: fwdX,
                dirZ: fwdZ,
                dmg: skillDmg,
                range: riftRadius,
                colorHex: weaponGlowHex,
                freezeOnHit: true,
                healSelfAmount: healAmt || undefined,
              });
            } else {
              for (const z of runtimeZombies) {
                if (!z.alive) continue;
                const dx = z.x - sim.x;
                const dz = z.z - sim.z;
                const dist = Math.hypot(dx, dz);
                if (dist <= riftRadius) {
                  z.freezeTimer = 2.6;
                  z.rig.freezeCube.visible = true;
                  const invD = dist > 0.01 ? 1 / dist : 1;
                  damageZombie(z, skillDmg, dx * invD, dz * invD, 9.5, weaponGlowHex);
                  hitCount++;
                }
              }
            }
          } else if (
            weapon.abilityId === 'immortal_eclipse' ||
            weapon.abilityId === 'god_eclipse'
          ) {
            doubleCoinsTimer = 7.0;
            const healFrac = weapon.abilityId === 'god_eclipse' ? 0.55 : 0.45;
            const eclipseR = weapon.abilityId === 'god_eclipse' ? 9.5 : 8.5;
            const healAmt = Math.round(maxHp * healFrac);
            if (!mpSentAbility) {
              playerHp = Math.min(maxHp, playerHp + healAmt);
              cur.onPlayerHpChange(Math.round(playerHp), maxHp);
            }
            spawnBurst(sim.x, sim.y + 1.5, sim.z, weaponGlowHex, 30);
            if (mpSentAbility) {
              sendMpMessage({
                type: 'attack',
                kind: 'ability',
                weaponId: activeWeaponId,
                abilityId: weapon.abilityId,
                x: sim.x,
                y: sim.y,
                z: sim.z,
                dirX: fwdX,
                dirZ: fwdZ,
                dmg: skillDmg,
                range: eclipseR,
                colorHex: weaponGlowHex,
                healSelfAmount: healAmt,
              });
            } else {
              for (const z of runtimeZombies) {
                if (!z.alive) continue;
                const dx = z.x - sim.x;
                const dz = z.z - sim.z;
                const dist = Math.hypot(dx, dz);
                if (dist <= eclipseR) {
                  const invD = dist > 0.01 ? 1 / dist : 1;
                  damageZombie(z, skillDmg, dx * invD, dz * invD, 14.0, weaponGlowHex);
                  hitCount++;
                }
              }
            }
          } else if (
            weapon.abilityId === 'arrow_volley' ||
            weapon.abilityId === 'void_pierce_fan' ||
            weapon.abilityId === 'crimson_arrow_fan' ||
            weapon.abilityId === 'frost_arrow_storm' ||
            weapon.abilityId === 'solar_arrow_rain' ||
            weapon.abilityId === 'immortal_star_rain' ||
            weapon.abilityId === 'eclipse_star_rain'
          ) {
            const count =
              weapon.abilityId === 'eclipse_star_rain'
                ? 15
                : weapon.abilityId === 'immortal_star_rain'
                ? 13
                : weapon.abilityId === 'frost_arrow_storm'
                ? 11
                : weapon.abilityId === 'crimson_arrow_fan'
                ? 10
                : weapon.abilityId === 'void_pierce_fan' || weapon.abilityId === 'solar_arrow_rain'
                ? 9
                : 7;
            let healAmt = 0;
            if (weapon.abilityId === 'solar_arrow_rain') {
              healAmt = Math.round(maxHp * 0.25);
            } else if (
              weapon.abilityId === 'immortal_star_rain' ||
              weapon.abilityId === 'eclipse_star_rain'
            ) {
              doubleCoinsTimer = 6.0;
              healAmt = Math.round(maxHp * 0.35);
            }
            if (!mpSentAbility && healAmt > 0) {
              playerHp = Math.min(maxHp, playerHp + healAmt);
              cur.onPlayerHpChange(Math.round(playerHp), maxHp);
            }
            const splashR =
              weapon.abilityId === 'eclipse_star_rain'
                ? 4.5
                : weapon.abilityId === 'immortal_star_rain'
                ? 4.0
                : weapon.abilityId === 'solar_arrow_rain'
                ? 3.4
                : weapon.abilityId === 'frost_arrow_storm'
                ? 2.2
                : weapon.abilityId === 'crimson_arrow_fan'
                ? 2.0
                : 0;
            const aim = getAimDirection();
            for (let k = 0; k < count; k++) {
              const offset = ((k / (count - 1)) - 0.5) * 1.05;
              const cos = Math.cos(offset);
              const sin = Math.sin(offset);
              const dirX = aim.x * cos - aim.z * sin;
              const dirZ = aim.x * sin + aim.z * cos;
              spawnProjectile({
                kind: 'arrow',
                x: sim.x + dirX * 0.9,
                y: sim.y + 1.35,
                z: sim.z + dirZ * 0.9,
                dirX,
                dirZ,
                speed: 52,
                damage: skillDmg,
                splashRadius: splashR,
                knockback: 7.5,
                colorHex: weaponGlowHex,
                life: 0.98,
                scale: 1.28,
                chillOnHit: weapon.abilityId === 'frost_arrow_storm',
                visualOnly: mpSentAbility,
              });
              if (mpSentAbility) {
                sendMpMessage({
                  type: 'attack',
                  kind: 'projectile',
                  weaponId: activeWeaponId,
                  projectileKind: 'arrow',
                  x: sim.x + dirX * 0.9,
                  y: sim.y + 1.35,
                  z: sim.z + dirZ * 0.9,
                  dirX,
                  dirZ,
                  dmg: skillDmg,
                  range: weapon.range,
                  splashRadius: splashR,
                  projectileSpeed: 52,
                  colorHex: weaponGlowHex,
                  scale: 1.28,
                  chillOnHit: weapon.abilityId === 'frost_arrow_storm',
                  healSelfAmount: k === 0 && healAmt > 0 ? healAmt : undefined,
                });
              }
            }
            soundEngine.playBowShoot();
            hitCount = count;
          } else if (
            weapon.abilityId === 'bullet_storm' ||
            weapon.abilityId === 'hellfire_burst' ||
            weapon.abilityId === 'storm_bullet_fan'
          ) {
            abilitySpeedTimer = 3.5;
            const burstCount =
              weapon.abilityId === 'storm_bullet_fan'
                ? 15
                : weapon.abilityId === 'hellfire_burst'
                ? 14
                : 12;
            const splashR =
              weapon.abilityId === 'hellfire_burst'
                ? 2.0
                : weapon.abilityId === 'storm_bullet_fan'
                ? 1.8
                : 0;
            const aim = getAimDirection();
            for (let k = 0; k < burstCount; k++) {
              const offset = ((k / (burstCount - 1)) - 0.5) * 1.15;
              const cos = Math.cos(offset);
              const sin = Math.sin(offset);
              const dirX = aim.x * cos - aim.z * sin;
              const dirZ = aim.x * sin + aim.z * cos;
              spawnProjectile({
                kind: 'bullet',
                x: sim.x + dirX * 0.9,
                y: sim.y + 1.35,
                z: sim.z + dirZ * 0.9,
                dirX,
                dirZ,
                speed: 62,
                damage: skillDmg,
                splashRadius: splashR,
                knockback: 4.5,
                colorHex: weaponGlowHex,
                life: 0.75,
                scale: 1.24,
                visualOnly: mpSentAbility,
              });
              if (mpSentAbility) {
                sendMpMessage({
                  type: 'attack',
                  kind: 'projectile',
                  weaponId: activeWeaponId,
                  projectileKind: 'bullet',
                  x: sim.x + dirX * 0.9,
                  y: sim.y + 1.35,
                  z: sim.z + dirZ * 0.9,
                  dirX,
                  dirZ,
                  dmg: skillDmg,
                  range: weapon.range,
                  splashRadius: splashR,
                  projectileSpeed: 62,
                  colorHex: weaponGlowHex,
                  scale: 1.24,
                });
              }
            }
            soundEngine.playRifleShoot();
            hitCount = burstCount;
          } else if (
            weapon.abilityId === 'overdrive_salvo' ||
            weapon.abilityId === 'abyssal_barrage' ||
            weapon.abilityId === 'aether_hyper_beam' ||
            weapon.abilityId === 'void_hyper_beam'
          ) {
            const count =
              weapon.abilityId === 'void_hyper_beam'
                ? 24
                : weapon.abilityId === 'aether_hyper_beam'
                ? 20
                : weapon.abilityId === 'abyssal_barrage'
                ? 18
                : 16;
            let healAmt = 0;
            if (
              weapon.abilityId === 'aether_hyper_beam' ||
              weapon.abilityId === 'void_hyper_beam'
            ) {
              const healPct = weapon.abilityId === 'void_hyper_beam' ? 0.3 : 0.25;
              healAmt = Math.round(maxHp * healPct);
              if (!mpSentAbility) {
                playerHp = Math.min(maxHp, playerHp + healAmt);
                cur.onPlayerHpChange(Math.round(playerHp), maxHp);
              }
            }
            const splashR =
              weapon.abilityId === 'void_hyper_beam'
                ? 2.8
                : weapon.abilityId === 'aether_hyper_beam'
                ? 2.6
                : 0;
            for (let k = 0; k < count; k++) {
              const ang = (k / count) * Math.PI * 2;
              const dirX = Math.sin(ang);
              const dirZ = Math.cos(ang);
              spawnProjectile({
                kind: 'bullet',
                x: sim.x + dirX * 0.9,
                y: sim.y + 1.35,
                z: sim.z + dirZ * 0.9,
                dirX,
                dirZ,
                speed: 64,
                damage: skillDmg,
                splashRadius: splashR,
                knockback: 5.5,
                colorHex: weaponGlowHex,
                life: 0.76,
                scale: 1.3,
                chillOnHit: true,
                visualOnly: mpSentAbility,
              });
              if (mpSentAbility) {
                sendMpMessage({
                  type: 'attack',
                  kind: 'projectile',
                  weaponId: activeWeaponId,
                  projectileKind: 'bullet',
                  x: sim.x + dirX * 0.9,
                  y: sim.y + 1.35,
                  z: sim.z + dirZ * 0.9,
                  dirX,
                  dirZ,
                  dmg: skillDmg,
                  range: weapon.range,
                  splashRadius: splashR,
                  projectileSpeed: 64,
                  colorHex: weaponGlowHex,
                  scale: 1.3,
                  chillOnHit: true,
                  healSelfAmount: k === 0 && healAmt > 0 ? healAmt : undefined,
                });
              }
            }
            soundEngine.playRifleShoot();
            hitCount = count;
          } else if (weapon.abilityId === 'seismic_boulder') {
            const aim = getAimDirection();
            spawnProjectile({
              kind: 'boulder',
              x: sim.x + aim.x * 1.1,
              y: sim.y + 1.6,
              z: sim.z + aim.z * 1.1,
              dirX: aim.x,
              dirZ: aim.z,
              speed: 28,
              vy: 7.5,
              gravity: 20,
              damage: skillDmg,
              splashRadius: 7.5,
              knockback: 14,
              colorHex: weaponGlowHex,
              life: 1.6,
              scale: 1.8,
              visualOnly: mpSentAbility,
            });
            if (mpSentAbility) {
              sendMpMessage({
                type: 'attack',
                kind: 'projectile',
                weaponId: activeWeaponId,
                projectileKind: 'boulder',
                x: sim.x + aim.x * 1.1,
                y: sim.y + 1.6,
                z: sim.z + aim.z * 1.1,
                dirX: aim.x,
                dirZ: aim.z,
                dmg: skillDmg,
                range: weapon.range,
                splashRadius: 7.5,
                projectileSpeed: 28,
                vy: 7.5,
                gravity: 20,
                colorHex: weaponGlowHex,
                scale: 1.8,
              });
            }
            soundEngine.playSlingshotLaunch();
            hitCount = 1;
          } else if (
            weapon.abilityId === 'venom_meteor' ||
            weapon.abilityId === 'cluster_barrage' ||
            weapon.abilityId === 'glacial_comet_rain' ||
            weapon.abilityId === 'singularity_cataclysm' ||
            weapon.abilityId === 'eclipse_cataclysm'
          ) {
            let healAmt = 0;
            if (weapon.abilityId === 'venom_meteor') {
              venomBonusTimer = 6.0;
            } else {
              doubleCoinsTimer = 5.5;
              if (weapon.abilityId === 'eclipse_cataclysm') {
                doubleCoinsTimer = 6.0;
                healAmt = Math.round(maxHp * 0.25);
                if (!mpSentAbility) {
                  playerHp = Math.min(maxHp, playerHp + healAmt);
                  cur.onPlayerHpChange(Math.round(playerHp), maxHp);
                }
              }
            }
            const count =
              weapon.abilityId === 'eclipse_cataclysm'
                ? 7
                : weapon.abilityId === 'singularity_cataclysm'
                ? 6
                : weapon.abilityId === 'cluster_barrage' ||
                  weapon.abilityId === 'glacial_comet_rain'
                ? 5
                : 4;
            const splashR =
              weapon.abilityId === 'eclipse_cataclysm'
                ? 8.0
                : weapon.abilityId === 'singularity_cataclysm'
                ? 7.4
                : 5.8;
            const scaleVal =
              weapon.abilityId === 'eclipse_cataclysm' ||
              weapon.abilityId === 'singularity_cataclysm'
                ? 1.6
                : 1.4;
            const aim = getAimDirection();
            for (let k = 0; k < count; k++) {
              const offset = ((k / (count - 1)) - 0.5) * 1.05;
              const cos = Math.cos(offset);
              const sin = Math.sin(offset);
              const dirX = aim.x * cos - aim.z * sin;
              const dirZ = aim.x * sin + aim.z * cos;
              spawnProjectile({
                kind: 'boulder',
                x: sim.x + dirX * 1.0,
                y: sim.y + 1.5,
                z: sim.z + dirZ * 1.0,
                dirX,
                dirZ,
                speed: 27 + k * 2,
                vy: 7.4,
                gravity: 21,
                damage: skillDmg,
                splashRadius: splashR,
                knockback: 13,
                colorHex: weaponGlowHex,
                life: 1.55,
                scale: scaleVal,
                chillOnHit: weapon.abilityId === 'glacial_comet_rain',
                visualOnly: mpSentAbility,
              });
              if (mpSentAbility) {
                sendMpMessage({
                  type: 'attack',
                  kind: 'projectile',
                  weaponId: activeWeaponId,
                  projectileKind: 'boulder',
                  x: sim.x + dirX * 1.0,
                  y: sim.y + 1.5,
                  z: sim.z + dirZ * 1.0,
                  dirX,
                  dirZ,
                  dmg: skillDmg,
                  range: weapon.range,
                  splashRadius: splashR,
                  projectileSpeed: 27 + k * 2,
                  vy: 7.4,
                  gravity: 21,
                  colorHex: weaponGlowHex,
                  scale: scaleVal,
                  chillOnHit: weapon.abilityId === 'glacial_comet_rain',
                  healSelfAmount: k === 0 && healAmt > 0 ? healAmt : undefined,
                });
              }
            }
            soundEngine.playSlingshotLaunch();
            hitCount = count;
          }

          cur.onCombatFeedback(
            mpSession
              ? `${weapon.abilityName} ishga tushdi!`
              : weapon.category === 'dagger'
              ? hitCount > 0
                ? `${weapon.abilityName}! ${hitCount} zombi urildi!`
                : `${weapon.abilityName} ishga tushdi!`
              : `${weapon.abilityName} uchirildi!`,
          );
          if (hitCount > 0 && weapon.category === 'dagger') {
            hitstopTimer = 0.05;
          }
        }

        if (ringAnimTimer > 0) {
          ringAnimTimer = Math.max(0, ringAnimTimer - frameDt);
          const progress = 1 - ringAnimTimer / 0.42;
          const r = 0.8 + progress * ringMaxRadius;
          abilityRing.scale.set(r, 1, r);
          abilityRingMat.opacity = (1 - progress) * 0.72;
          if (ringAnimTimer === 0) {
            abilityRing.visible = false;
          }
        }

        if (slashArcTimer > 0) {
          slashArcTimer = Math.max(0, slashArcTimer - frameDt);
          const p = 1 - slashArcTimer / 0.22;
          slashArcMat.opacity = (1 - p) * 0.9;
          slashCoreMat.opacity = (1 - p) * 0.95;
          slashArcMesh.position.set(sim.x, sim.y + 1.25, sim.z);
          slashArcMesh.scale.setScalar(slashArcBaseScale * (0.8 + p * 0.6));
          slashArcMesh.rotation.y = sim.yaw - Math.PI / 2 + (p - 0.5) * 0.95;
          slashArcMesh.rotation.z = (p - 0.5) * 0.72;
          if (slashArcTimer === 0) {
            slashArcMesh.visible = false;
          }
        }

        // Update Active 3D Projectiles (Arrows, Bullets, Slingshot Boulders)
        for (let i = 0; i < PROJECTILE_POOL; i++) {
          const pr = projectiles[i];
          if (!pr.active) continue;
          pr.life -= dt;
          if (pr.gravity > 0) {
            pr.vy -= pr.gravity * dt;
          }
          pr.x += pr.vx * dt;
          pr.y += pr.vy * dt;
          pr.z += pr.vz * dt;

          if (pr.kind === 'boulder') {
            pr.boulderMesh.rotation.x += dt * 8;
            pr.boulderMesh.rotation.y += dt * 6;
          }
          pr.group.position.set(pr.x, pr.y, pr.z);

          let impacted = false;
          let hitZombie: RuntimeZombie | null = null;

          if (pr.visualOnly) {
            if (mpSession?.mode === 'duel' && remotePeer.connected && remotePeer.alive) {
              const hitRadius = pr.kind === 'boulder' ? 1.1 : 0.9;
              if (Math.hypot(remotePeer.curX - pr.x, remotePeer.curZ - pr.z) <= hitRadius) {
                impacted = true;
              }
            } else if (mpSession?.mode === 'coop') {
              for (const z of coopZombiesMap.values()) {
                if (!z.alive) continue;
                const hitRadius = (pr.kind === 'boulder' ? 0.9 : 0.75) + z.scale * 0.58;
                if (Math.hypot(z.x - pr.x, z.z - pr.z) <= hitRadius) {
                  impacted = true;
                  break;
                }
              }
            }
            const hitGround = pr.y <= 0.25;
            if (impacted || hitGround || pr.life <= 0) {
              if (pr.splashRadius > 0 && (impacted || hitGround)) {
                soundEngine.playExplosion();
                spawnBurst(pr.x, Math.max(0.6, pr.y), pr.z, pr.colorHex, 14);
              }
              pr.active = false;
              pr.group.visible = false;
            }
            continue;
          }

          for (const z of runtimeZombies) {
            if (!z.alive) continue;
            const hitRadius = (pr.kind === 'boulder' ? 0.9 : 0.75) + z.scale * 0.58;
            if (Math.hypot(z.x - pr.x, z.z - pr.z) <= hitRadius) {
              impacted = true;
              hitZombie = z;
              break;
            }
          }

          const hitGround = pr.y <= 0.25;
          if (impacted || hitGround || pr.life <= 0) {
            if (pr.splashRadius > 0 && (impacted || hitGround)) {
              soundEngine.playExplosion();
              spawnBurst(pr.x, Math.max(0.6, pr.y), pr.z, pr.colorHex, 18);
              for (const z of runtimeZombies) {
                if (!z.alive) continue;
                const dx = z.x - pr.x;
                const dz = z.z - pr.z;
                const d = Math.hypot(dx, dz);
                if (d <= pr.splashRadius + z.scale * 0.5) {
                  if (pr.chillOnHit) {
                    z.chillTimer = Math.max(z.chillTimer, 3.0);
                  }
                  const invD = d > 0.01 ? 1 / d : 1;
                  damageZombie(
                    z,
                    pr.damage,
                    dx * invD,
                    dz * invD,
                    pr.knockback,
                    pr.colorHex,
                  );
                }
              }
            } else if (hitZombie) {
              const spdLen = Math.max(0.01, Math.hypot(pr.vx, pr.vz));
              if (pr.chillOnHit) {
                hitZombie.chillTimer = Math.max(hitZombie.chillTimer, 3.0);
              }
              damageZombie(
                hitZombie,
                pr.damage,
                pr.vx / spdLen,
                pr.vz / spdLen,
                pr.knockback,
                pr.colorHex,
              );
            }

            pr.active = false;
            pr.group.visible = false;
          }
        }

        // Update Spider-Spiky Floor Spike Traps (Cycle: Idle -> Warning -> Snap Up!; paused in PvP Duel/Co-op)
        if (!mpSession) {
          for (const trap of spikeTraps) {
            if (!trap.active) continue;
            const cycle = (elapsed + trap.phaseOffset) % 3.6;
            if (cycle < 2.0) {
              trap.wasSnapped = false;
              trap.rig.warningMat.emissiveIntensity = 0.08;
              trap.rig.spikesGroup.position.y +=
                (-1.25 - trap.rig.spikesGroup.position.y) * (1 - Math.exp(-16 * dt));
            } else if (cycle < 2.8) {
              trap.wasSnapped = false;
              trap.rig.warningMat.emissiveIntensity =
                0.45 + 0.5 * Math.sin(elapsed * 22);
              trap.rig.spikesGroup.position.y = -1.05;
            } else {
              if (!trap.wasSnapped) {
                trap.wasSnapped = true;
                if (Math.hypot(sim.x - trap.x, sim.z - trap.z) < 15) {
                  soundEngine.playSpikeSnap();
                }
              }
              trap.rig.warningMat.emissiveIntensity = 0.95;
              trap.rig.spikesGroup.position.y +=
                (0.05 - trap.rig.spikesGroup.position.y) * (1 - Math.exp(-26 * dt));

              // Player spike hazard (avoidable by jumping!)
              if (
                spikePlayerHurtCd <= 0 &&
                sim.y < 0.85 &&
                Math.hypot(sim.x - trap.x, sim.z - trap.z) <= 1.38
              ) {
                spikePlayerHurtCd = 0.65;
                lastHurtAgo = 0;
                const rawSpikeDmg = Math.max(8, Math.round(maxHp * 0.09));
                const reduction = shieldBlocking
                  ? shield?.blockReduction ?? 0
                  : 0;
                const finalSpikeDmg = Math.max(
                  2,
                  Math.round(rawSpikeDmg * (1 - reduction)),
                );
                playerHp = Math.max(0, playerHp - finalSpikeDmg);
                soundEngine.playHurt();
                spawnBurst(sim.x, sim.y + 0.6, sim.z, 0xef4444, 7);
                cur.onPlayerHpChange(Math.round(playerHp), maxHp);
                cur.onCombatFeedback('Tikan tuzoq! [Space] bilan sakrab o‘ting!');
                if (playerHp <= 0) {
                  soundEngine.playDefeat();
                  secretAccessRef.current = { ...EMPTY_SECRET };
                  lastNearbySecretKey = '';
                  cur.onNearbySecretChange(null);
                  cur.onTemporaryWeaponChange(null);
                  cur.onLevelDefeat();
                }
              }

              // Zombies stepping on extended spikes also take hazard damage
              for (const z of runtimeZombies) {
                if (!z.alive || z.spikeHurtCooldown > 0) continue;
                if (Math.hypot(z.x - trap.x, z.z - trap.z) <= 1.45 + z.scale * 0.35) {
                  z.spikeHurtCooldown = 0.7;
                  damageZombie(
                    z,
                    Math.max(12, Math.round(z.maxHp * 0.08)),
                    0,
                    0,
                    2,
                    0xf43f5e,
                  );
                }
              }
            }
          }
        }

        playerRig.root.position.set(sim.x, sim.y, sim.z);
        playerRig.root.rotation.y =
          spinSlashTimer > 0 ? sim.yaw + (0.45 - spinSlashTimer) * 28 : sim.yaw;
        heroLight.position.set(sim.x, sim.y + 3.0, sim.z);
        sunLight.position.set(sim.x + 36, 58, sim.z + 30);
        sunLight.target.position.set(sim.x, 0, sim.z);
        sunLight.target.updateMatrixWorld();
        animatePlayerRig(
          playerRig,
          step.speed,
          sim.grounded,
          sim.vy,
          elapsed,
          dt,
          shieldBlocking,
        );
        playerRig.contactShadow.position.y = Math.max(0.02, -sim.y + 0.02);

        if (mpSession) {
          // Stream local player transform to WebSocket room at 20 Hz
          mpSendMoveTimer += frameDt;
          if (mpSendMoveTimer >= 0.05) {
            mpSendMoveTimer = 0;
            sendMpMessage({
              type: 'move',
              x: sim.x,
              y: sim.y,
              z: sim.z,
              yaw: sim.yaw,
              speed: step.speed,
              grounded: sim.grounded,
              vy: sim.vy,
              shieldBlocking,
              weaponId: activeWeaponId,
            });
          }

          // Smoothly interpolate & animate connected Friend 3D Avatar
          if (remotePeer.connected && remotePeer.rig && remotePeer.alive) {
            const lerpF = 1 - Math.exp(-16 * frameDt);
            remotePeer.curX += (remotePeer.targetX - remotePeer.curX) * lerpF;
            remotePeer.curY += (remotePeer.targetY - remotePeer.curY) * lerpF;
            remotePeer.curZ += (remotePeer.targetZ - remotePeer.curZ) * lerpF;
            let yawDiff = remotePeer.targetYaw - remotePeer.curYaw;
            while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
            while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
            remotePeer.curYaw += yawDiff * lerpF;

            remotePeer.rig.root.position.set(remotePeer.curX, remotePeer.curY, remotePeer.curZ);
            remotePeer.rig.root.rotation.y = remotePeer.curYaw;
            animatePlayerRig(
              remotePeer.rig,
              remotePeer.speed,
              remotePeer.grounded,
              remotePeer.vy,
              elapsed,
              dt,
              remotePeer.shieldBlocking,
            );
            remotePeer.rig.contactShadow.position.y = Math.max(0.02, -remotePeer.curY + 0.02);
          }

          // Smoothly interpolate & animate server-authoritative Co-op zombies
          if (mpSession.mode === 'coop') {
            for (const rz of coopZombiesMap.values()) {
              if (!rz.alive) {
                if (rz.dyingTimer > 0) {
                  rz.dyingTimer = Math.max(0, rz.dyingTimer - frameDt);
                  const t = 1 - rz.dyingTimer / 0.36;
                  rz.rig.bodyGroup.rotation.x = -t * (Math.PI * 0.48);
                  rz.rig.bodyGroup.scale.setScalar(
                    rz.scale * Math.max(0.05, 1 - t * 0.9),
                  );
                  if (rz.dyingTimer === 0) {
                    rz.rig.root.visible = false;
                  }
                }
                continue;
              }
              rz.rig.root.visible = true;
              const zLerp = 1 - Math.exp(-14 * frameDt);
              const prevZx = rz.x;
              const prevZz = rz.z;
              rz.x += (rz.targetX - rz.x) * zLerp;
              rz.z += (rz.targetZ - rz.z) * zLerp;
              let zYawDiff = rz.targetYaw - rz.yaw;
              while (zYawDiff > Math.PI) zYawDiff -= Math.PI * 2;
              while (zYawDiff < -Math.PI) zYawDiff += Math.PI * 2;
              rz.yaw += zYawDiff * zLerp;

              const moved = Math.hypot(rz.x - prevZx, rz.z - prevZz);
              rz.walkPhase += moved * 2.2;
              if (rz.flashTimer > 0) {
                rz.flashTimer = Math.max(0, rz.flashTimer - frameDt);
                const flashVal = rz.flashTimer > 0 ? 0.65 : 0;
                for (const m of rz.rig.materials) {
                  m.emissive.setHex(0xffffff);
                  m.emissiveIntensity = flashVal;
                }
              }
              if (rz.rig.bossAuraRing) {
                rz.rig.bossAuraRing.rotation.z = elapsed * 1.4;
              }
              rz.rig.root.position.set(rz.x, 0, rz.z);
              rz.rig.bodyGroup.rotation.y = rz.yaw;
              rz.rig.bodyGroup.rotation.x = rz.flashTimer > 0 ? -rz.flashTimer * 1.6 : 0;
              rz.rig.bodyGroup.rotation.z =
                rz.freezeTimer > 0 ? 0 : Math.sin(rz.walkPhase * 0.5) * 0.08;
              const legSwing = rz.freezeTimer > 0 ? 0 : Math.sin(rz.walkPhase) * 0.55;
              rz.rig.leftLeg.rotation.x = legSwing;
              rz.rig.rightLeg.rotation.x = -legSwing;
              rz.rig.leftArm.rotation.x = rz.windupTimer > 0 ? -0.85 : 0;
              rz.rig.rightArm.rotation.x = rz.windupTimer > 0 ? -0.85 : 0;
              if (rz.rig.hpBarBg.visible) {
                rz.rig.hpBarBg.lookAt(camera.position);
              }
            }
          }
        } else {
          // Solo Campaign Wave Zombies AI & Stage Progression
          const activeSpikes = spikeTraps.filter((s) => s.active);
          const alivePeers = runtimeZombies
            .filter((pz) => pz.alive)
            .map((pz) => ({ id: pz.id, x: pz.x, z: pz.z, scale: pz.scale }));
          let aliveCount = 0;
          for (let zi = 0; zi < runtimeZombies.length; zi++) {
            const z = runtimeZombies[zi];
            if (!z.alive) {
              if (z.dyingTimer > 0) {
                z.dyingTimer = Math.max(0, z.dyingTimer - frameDt);
                const t = 1 - z.dyingTimer / 0.36;
                z.rig.bodyGroup.rotation.x = -t * (Math.PI * 0.48);
                z.rig.bodyGroup.scale.setScalar(
                  z.scale * Math.max(0.05, 1 - t * 0.9),
                );
                if (z.dyingTimer === 0) {
                  z.rig.root.visible = false;
                }
              }
              continue;
            }

            aliveCount++;
            z.rig.root.visible = true;
            const baseCfg = ZOMBIE_TIERS[z.tier];

            if (z.rig.bossAuraRing) {
              z.rig.bossAuraRing.rotation.z = elapsed * 1.4;
            }

            if (z.flashTimer > 0) {
              z.flashTimer = Math.max(0, z.flashTimer - frameDt);
              const flashVal = z.flashTimer > 0 ? 0.65 : 0;
              for (const m of z.rig.materials) {
                m.emissive.setHex(0xffffff);
                m.emissiveIntensity = flashVal;
              }
            }

            if (z.spikeHurtCooldown > 0) {
              z.spikeHurtCooldown = Math.max(0, z.spikeHurtCooldown - frameDt);
            }
            if (z.chillTimer > 0) {
              z.chillTimer = Math.max(0, z.chillTimer - frameDt);
            }

            if (z.poisonTimer > 0) {
              z.poisonTimer = Math.max(0, z.poisonTimer - frameDt);
              z.poisonTickTimer -= frameDt;
              if (z.poisonTickTimer <= 0) {
                z.poisonTickTimer = 0.6;
                damageZombie(
                  z,
                  Math.round(weapon.damage * 0.22 * cur.petDamageMultiplier),
                  0,
                  0,
                  0,
                  0x4ade80,
                );
                if (!z.alive) continue;
              }
            }

            if (Math.hypot(z.vx, z.vz) > 0.1) {
              z.x += z.vx * dt;
              z.z += z.vz * dt;
              const decay = Math.exp(-8 * dt);
              z.vx *= decay;
              z.vz *= decay;
            }

            if (z.freezeTimer > 0) {
              z.freezeTimer = Math.max(0, z.freezeTimer - frameDt);
              z.rig.freezeCube.visible = z.freezeTimer > 0;
            } else {
              z.attackCooldown = Math.max(0, z.attackCooldown - dt);
              const dx = sim.x - z.x;
              const dz = sim.z - z.z;
              const distToPlayer = Math.hypot(dx, dz);
              const playerSafeOutside =
                sim.y >= 4.2 || sim.z < -28.8 || sim.x > 28.8;
              const attackReach = 1.65 + z.scale * 0.55;

              if (z.windupTimer > 0) {
                z.windupTimer -= dt;
                z.rig.leftArm.rotation.x = -0.85;
                z.rig.rightArm.rotation.x = -0.85;
                if (z.windupTimer <= 0) {
                  z.rig.leftArm.rotation.x = 0;
                  z.rig.rightArm.rotation.x = 0;
                  z.attackCooldown = 1.3;
                  if (!playerSafeOutside && distToPlayer <= attackReach + 0.75) {
                    const reduction = shieldBlocking
                      ? shield?.blockReduction ?? 0
                      : 0;
                    const finalDmg = Math.max(
                      1,
                      Math.round(z.attackDamage * (1 - reduction)),
                    );
                    playerHp = Math.max(0, playerHp - finalDmg);
                    lastHurtAgo = 0;

                    if (shieldBlocking) {
                      soundEngine.playShieldBlock();
                      spawnBurst(sim.x, sim.y + 1.3, sim.z, 0x38bdf8, 8);
                    } else {
                      soundEngine.playHurt();
                      spawnBurst(sim.x, sim.y + 1.2, sim.z, 0xef4444, 7);
                    }
                    cur.onPlayerHpChange(Math.round(playerHp), maxHp);

                    if (playerHp <= 0) {
                      soundEngine.playDefeat();
                      secretAccessRef.current = { ...EMPTY_SECRET };
                      lastNearbySecretKey = '';
                      cur.onNearbySecretChange(null);
                      cur.onTemporaryWeaponChange(null);
                      cur.onLevelDefeat();
                    }
                  }
                }
              } else if (!playerSafeOutside && distToPlayer <= attackReach && z.attackCooldown <= 0) {
                z.windupTimer = 0.44;
              } else {
                // Tactical Smart Zombie AI: velocity-lead prediction, flanking, spike-trap dodging,
                // plaza obstacle avoidance, and boids separation
                let isCharging = false;
                if (baseCfg.policy === 'charger' || baseCfg.policy === 'boss') {
                  z.chargeTimer -= dt;
                  if (z.chargeTimer <= 0 && distToPlayer > 4.2) {
                    isCharging = true;
                    if (z.chargeTimer <= -0.55) {
                      z.chargeTimer = 3.2;
                    }
                  }
                }

                const ai = computeSmartZombieStep({
                  zombieId: z.id,
                  index: zi,
                  x: z.x,
                  z: z.z,
                  scale: z.scale,
                  tier: z.tier,
                  policy: baseCfg.policy,
                  baseSpeed: baseCfg.speed,
                  chilled: z.chillTimer > 0,
                  charging: isCharging,
                  playerX: sim.x,
                  playerZ: sim.z,
                  playerVx,
                  playerVz,
                  elapsed,
                  activeSpikes,
                  obstacles: arenaObstacles,
                  peers: alivePeers,
                });

                if (distToPlayer > 0.35) {
                  z.x += ai.vx * dt;
                  z.z += ai.vz * dt;
                  z.yaw = ai.yaw;
                  z.walkPhase += dt * ai.speed * 2.1;
                }
              }
            }

            // Zombies CANNOT cross the pink perimeter border or climb rooftops
            const margin = 1.2 * z.scale;
            z.x = THREE.MathUtils.clamp(z.x, -27.5 + margin, 27.5 - margin);
            z.z = THREE.MathUtils.clamp(z.z, -27.5 + margin, 27.5 - margin);

            const resolvedZ = resolveCircleCollisions(
              z.x,
              z.z,
              0.55 * z.scale,
              ['sunbeam_plaza'],
            );
            z.x = resolvedZ.x;
            z.z = resolvedZ.z;

            z.rig.root.position.set(z.x, 0, z.z);
            z.rig.bodyGroup.rotation.y = z.yaw;
            z.rig.bodyGroup.rotation.x = z.flashTimer > 0 ? -z.flashTimer * 1.6 : 0;
            z.rig.bodyGroup.rotation.z =
              z.freezeTimer > 0 ? 0 : Math.sin(z.walkPhase * 0.5) * 0.08;
            const legSwing = z.freezeTimer > 0 ? 0 : Math.sin(z.walkPhase) * 0.55;
            z.rig.leftLeg.rotation.x = legSwing;
            z.rig.rightLeg.rotation.x = -legSwing;
            if (z.rig.hpBarBg.visible) {
              z.rig.hpBarBg.lookAt(camera.position);
            }
          }

          // Check Wave Transition (Wave 1 -> Wave 2 -> Stage 3 Boss -> Level Victory)
          if (aliveCount === 0 && !levelFinished && victoryDelayTimer < 0) {
            if (waveStage === 1 || waveStage === 2) {
              if (waveTransitionTimer === 0) {
                soundEngine.playWaveClear();
                cur.onWaveCleared(waveStage);
                cur.onCombatFeedback(
                  waveStage === 1
                    ? '1-Mashq tozalandi! 2-Mashq kelmoqda...'
                    : '2-Mashq tozalandi! BOSS yaqinlashmoqda!',
                );
                waveTransitionTimer = 1.35;
              } else {
                waveTransitionTimer = Math.max(0, waveTransitionTimer - frameDt);
                if (waveTransitionTimer === 0) {
                  spawnWaveEnemies(
                    (waveStage + 1) as 2 | 3,
                    cur.campaignLevel,
                  );
                }
              }
            } else if (waveStage === 3) {
              soundEngine.playVictory();
              cur.onCombatFeedback(
                `${cur.campaignLevel.bossName} mag‘lub bo‘ldi!`,
              );
              victoryDelayTimer = 0.85;
            }
          }
        }

        // Physical Dropped Coins from Zombies
        const coinMagnetRadius = 2.6 + cur.pickupRadiusBonus;
        for (let i = 0; i < DROPPED_COIN_POOL; i++) {
          const dc = droppedCoins[i];
          if (!dc.active) continue;
          dc.age += frameDt;
          dc.collectDelay = Math.max(0, dc.collectDelay - frameDt);

          if (dc.y > 0.52 || dc.vy > 0) {
            dc.vy -= 18 * frameDt;
            dc.x += dc.vx * frameDt;
            dc.y += dc.vy * frameDt;
            dc.z += dc.vz * frameDt;
            if (dc.y <= 0.52) {
              dc.y = 0.52;
              dc.vy = Math.abs(dc.vy) > 2.2 ? -dc.vy * 0.35 : 0;
              dc.vx *= 0.45;
              dc.vz *= 0.45;
            }
          }

          if (dc.collectDelay === 0) {
            const dx = sim.x - dc.x;
            const dy = sim.y + 1.0 - dc.y;
            const dz = sim.z - dc.z;
            const dist = Math.hypot(dx, dz);
            if (dist < 1.2) {
              dc.active = false;
              dc.mesh.visible = false;
              soundEngine.playCoin();
              spawnBurst(sim.x, sim.y + 1.0, sim.z, 0xfacc15, 4);
              cur.onCollectDroppedCoin(dc.value);
              continue;
            } else if (dist < coinMagnetRadius + 5.0 || dc.age > 1.25) {
              const pullSpeed = 17.5 * frameDt;
              const invD = Math.max(0.01, Math.hypot(dx, dy, dz));
              dc.x += (dx / invD) * pullSpeed;
              dc.y += (dy / invD) * pullSpeed;
              dc.z += (dz / invD) * pullSpeed;
            }
          }

          dc.mesh.position.set(dc.x, dc.y, dc.z);
          dc.mesh.rotation.y = elapsed * 4.2 + i;
        }

        // Pet Followers
        petFollowers.forEach((pf, idx) => {
          const offsetAngle =
            sim.yaw + Math.PI + (idx - (petFollowers.length - 1) / 2) * 0.85;
          const targetX = sim.x + Math.sin(offsetAngle) * 2.05;
          const targetZ = sim.z + Math.cos(offsetAngle) * 2.05;
          const targetY = sim.y + 0.28 + Math.sin(elapsed * 3.8 + idx * 1.3) * 0.18;
          const damp = 1 - Math.exp(-7.5 * dt);
          pf.x += (targetX - pf.x) * damp;
          pf.y += (targetY - pf.y) * damp;
          pf.z += (targetZ - pf.z) * damp;
          pf.mesh.position.set(pf.x, pf.y, pf.z);
          pf.mesh.rotation.y = sim.yaw;
        });

        // Collectible nodes in arena
        const collectRadius = 1.65 + cur.pickupRadiusBonus;
        for (const node of runtimeNodes) {
          if (!node.mesh.visible) continue;
          if (
            !cur.unlockedIslands.includes(node.def.islandId) &&
            !secretAccessRef.current.pinkBorder
          ) {
            continue;
          }
          const dist = Math.hypot(sim.x - node.def.x, sim.z - node.def.z);
          if (dist < collectRadius) {
            node.mesh.visible = false;
            node.respawnAt = nowMs + 15000;
            spawnBurst(
              node.def.x,
              node.def.y + 0.4,
              node.def.z,
              node.def.kind === 'coin' ? 0xfacc15 : 0xec4899,
              9,
            );
            cur.onCollectNode(node.def);
          }
        }

        // Hidden Treasure Chests
        for (const chest of runtimeChests) {
          if (chest.opened) continue;
          if (
            !cur.unlockedIslands.includes(chest.def.islandId) &&
            !secretAccessRef.current.pinkBorder
          ) {
            continue;
          }
          const dist = Math.hypot(sim.x - chest.def.x, sim.z - chest.def.z);
          if (dist < 2.4) {
            chest.opened = true;
            chest.lidPivot.rotation.x = -1.15;
            spawnBurst(chest.def.x, 1.0, chest.def.z, 0xfacc15, 18);
            cur.onOpenChest(chest.def);
          }
        }

        // Secret Temporary Weapon Pickups (Hatchery Roof + Beyond Pink Border)
        for (const sp of secretPickups) {
          sp.weaponPivot.rotation.y = elapsed * 1.9;
          sp.weaponPivot.position.y = 1.25 + Math.sin(elapsed * 2.8 + sp.x) * 0.14;
          if (sp.cooldown > 0) {
            sp.cooldown = Math.max(0, sp.cooldown - frameDt);
            continue;
          }
          const dHoriz = Math.hypot(sim.x - sp.x, sim.z - sp.z);
          const dVert = Math.abs(sim.y - sp.y);
          if (dHoriz < 2.55 && dVert < 2.4) {
            sp.cooldown = 2.0;
            updatePlayerRigWeapon(playerRig, sp.weaponId);
            cur.onTemporaryWeaponChange(sp.weaponId);
            const wDef = resolveActiveWeapon(sp.weaponId);
            soundEngine.playChest();
            spawnBurst(sp.x, sp.y + 1.2, sp.z, 0xf472b6, 16);
            cur.onCombatFeedback(`${wDef.name} olindi!`);
          }
        }

        // Third-Person Camera Follow
        _vec3A.set(sim.x, sim.y + 1.8, sim.z);
        const horizDist = Math.cos(camPitch) * camDist;
        const vertDist = Math.sin(camPitch) * camDist;
        _vec3B.set(
          _vec3A.x + Math.sin(camYaw) * horizDist,
          _vec3A.y + vertDist,
          _vec3A.z + Math.cos(camYaw) * horizDist,
        );

        const dirToCam = _vec3B.clone().sub(_vec3A);
        const targetDist = dirToCam.length();
        if (targetDist > 0.1) {
          dirToCam.normalize();
          _raycaster.camera = camera;
          _raycaster.set(_vec3A, dirToCam);
          _raycaster.far = targetDist;
          const hits = _raycaster.intersectObjects(terrainColliders, true);
          if (hits.length > 0 && hits[0].distance < targetDist) {
            const safeDist = Math.max(2.6, hits[0].distance - 0.5);
            _vec3B.copy(_vec3A).addScaledVector(dirToCam, safeDist);
          }
        }

        const camDamp = 1 - Math.exp(-12 * dt);
        currentCamPos.lerp(_vec3B, camDamp);
        currentCamLook.lerp(_vec3A, camDamp);
        camera.position.copy(currentCamPos);
        camera.lookAt(currentCamLook);

        const targetFov = running && step.speed > 10 ? 63 : 58;
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-8 * dt));
          camera.updateProjectionMatrix();
        }

        commitTimer += dt;
        if (commitTimer >= 0.35) {
          commitTimer = 0;
          if (accumDist > 0.05 || didJumpSinceCommit) {
            cur.onPositionCommit(
              { x: sim.x, y: sim.y, z: sim.z, yaw: sim.yaw },
              accumDist,
              didJumpSinceCommit,
            );
            accumDist = 0;
            didJumpSinceCommit = false;
          }
        }
      }

      // Update pooled particles in-place
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const p = pData[i];
        if (!p.active) {
          _vec3A.set(0, -100, 0);
          _scale.set(0.001, 0.001, 0.001);
          _quat.identity();
          _mat4.compose(_vec3A, _quat, _scale);
          particlesMesh.setMatrixAt(i, _mat4);
          continue;
        }
        p.life -= dt;
        if (p.life <= 0) {
          p.active = false;
          continue;
        }
        p.vy -= 12 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        const s = Math.max(0.05, p.life / p.maxLife);
        _vec3A.set(p.x, p.y, p.z);
        _scale.set(s, s, s);
        _quat.identity();
        _mat4.compose(_vec3A, _quat, _scale);
        particlesMesh.setMatrixAt(i, _mat4);
      }
      particlesMesh.instanceMatrix.needsUpdate = true;

      // Update pooled impact shockwave rings
      for (let i = 0; i < SHOCKWAVE_POOL; i++) {
        const sw = shockwaves[i];
        if (!sw.active) continue;
        sw.life -= frameDt;
        if (sw.life <= 0) {
          sw.active = false;
          sw.mesh.visible = false;
          continue;
        }
        const progress = 1 - sw.life / sw.maxLife;
        const radius = 0.35 + progress * sw.maxRadius;
        sw.mesh.scale.set(radius, 1, radius);
        sw.mat.opacity = (1 - progress) * 0.72;
      }

      // Update floating ambient aether motes
      for (let m = 0; m < MOTE_COUNT; m++) {
        const ms = moteSeeds[m];
        _vec3A.set(
          ms.baseX + Math.sin(elapsed * ms.speed + ms.phase) * 0.9,
          ms.baseY + Math.cos(elapsed * (ms.speed * 1.2) + ms.phase) * 0.55,
          ms.baseZ + Math.cos(elapsed * ms.speed + ms.phase) * 0.9,
        );
        const pulse = 0.7 + 0.35 * Math.sin(elapsed * 2.5 + ms.phase);
        _scale.setScalar(pulse);
        _quat.setFromEuler(new THREE.Euler(elapsed + ms.phase, elapsed * 1.4, 0));
        _mat4.compose(_vec3A, _quat, _scale);
        motesMesh.setMatrixAt(m, _mat4);
      }
      motesMesh.instanceMatrix.needsUpdate = true;

      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      closeMpConnection();
      badgeTex.dispose();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      domEl.removeEventListener('pointerdown', handlePointerDown);
      domEl.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      domEl.removeEventListener('wheel', handleWheel);
      textures.dispose();
      disposableGeometries.forEach((g) => g.dispose());
      disposableMaterials.forEach((m) => m.dispose());
      composer?.dispose();
      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 w-full h-full overflow-hidden bg-slate-950"
      aria-label="BLOCKVERSE 3D Zombie Horror Viewport"
    />
  );
}
