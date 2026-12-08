import { WEAPON_MAP } from './catalog';
import type {
  CampaignLevelConfig,
  DaggerDefinition,
  LevelPropTheme,
  WeaponDefinition,
  ZombieSizeTier,
} from './types';

export const BARE_HANDS_WEAPON: WeaponDefinition = {
  id: '',
  name: 'Musht (Qurolsiz)',
  tierLabel: 'Common',
  category: 'dagger',
  currency: 'coins',
  requiredLevel: 1,
  price: 0,
  style: 'iron',
  bladeColor: '#94a3b8',
  edgeColor: '#e2e8f0',
  hiltColor: '#475569',
  guardColor: '#64748b',
  glowColor: '#94a3b8',
  damage: 22,
  range: 3.1,
  attackCooldown: 0.34,
  abilityId: 'quick_lunge',
  abilityName: 'Kuchli Musht',
  abilityDescription: 'Tezkor oldinga tashlanib kuchli musht zarbasi beradi.',
  abilityCooldown: 4.5,
  description: 'Qurolsiz boshlang‘ich musht jangi.',
};

export function resolveActiveWeapon(
  weaponId?: string | null,
): WeaponDefinition {
  if (!weaponId) return BARE_HANDS_WEAPON;
  return WEAPON_MAP[weaponId] ?? BARE_HANDS_WEAPON;
}

export interface ZombieTierConfig {
  tier: ZombieSizeTier;
  label: string;
  scale: number;
  maxHp: number;
  speed: number;
  attackDamage: number;
  minCoins: number;
  maxCoins: number;
  xpReward: number;
  policy: 'sprinter' | 'stalker' | 'charger' | 'boss';
  shirtColor: number;
  skinColor: number;
}

export const ZOMBIE_TIERS: Record<ZombieSizeTier, ZombieTierConfig> = {
  small: {
    tier: 'small',
    label: 'Crypt Crawler',
    scale: 0.74,
    maxHp: 38,
    speed: 5.5,
    attackDamage: 7,
    minCoins: 1,
    maxCoins: 2,
    xpReward: 18,
    policy: 'sprinter',
    shirtColor: 0x1e293b,
    skinColor: 0x5f7a44,
  },
  medium: {
    tier: 'medium',
    label: 'Rotten Walker',
    scale: 1.0,
    maxHp: 72,
    speed: 4.1,
    attackDamage: 12,
    minCoins: 3,
    maxCoins: 5,
    xpReward: 34,
    policy: 'stalker',
    shirtColor: 0x312e81,
    skinColor: 0x4d6b3c,
  },
  large: {
    tier: 'large',
    label: 'Plague Brute',
    scale: 1.46,
    maxHp: 145,
    speed: 3.3,
    attackDamage: 19,
    minCoins: 6,
    maxCoins: 8,
    xpReward: 60,
    policy: 'charger',
    shirtColor: 0x581c87,
    skinColor: 0x3f5b2d,
  },
  giant: {
    tier: 'giant',
    label: 'Dread Boss Zombie',
    scale: 2.15,
    maxHp: 320,
    speed: 2.8,
    attackDamage: 28,
    minCoins: 9,
    maxCoins: 10,
    xpReward: 130,
    policy: 'boss',
    shirtColor: 0x7f1d1d,
    skinColor: 0x365314,
  },
};

export interface ZombieSpawnAnchor {
  id: string;
  islandId: string;
  tier: ZombieSizeTier;
  homeX: number;
  homeZ: number;
}

export const ZOMBIE_SPAWN_ANCHORS: ZombieSpawnAnchor[] = [
  { id: 'z_plaza_1', islandId: 'sunbeam_plaza', tier: 'small', homeX: -20, homeZ: -20 },
  { id: 'z_plaza_2', islandId: 'sunbeam_plaza', tier: 'small', homeX: 20, homeZ: -20 },
  { id: 'z_plaza_3', islandId: 'sunbeam_plaza', tier: 'medium', homeX: -21, homeZ: 4 },
  { id: 'z_plaza_4', islandId: 'sunbeam_plaza', tier: 'medium', homeX: 21, homeZ: 4 },
  { id: 'z_plaza_5', islandId: 'sunbeam_plaza', tier: 'large', homeX: -14, homeZ: -24 },
  { id: 'z_plaza_6', islandId: 'sunbeam_plaza', tier: 'large', homeX: 14, homeZ: -24 },
  { id: 'z_plaza_boss', islandId: 'sunbeam_plaza', tier: 'giant', homeX: 0, homeZ: -24 },
];

export interface BiomeZonePreset {
  zoneIndex: number;
  zoneName: string;
  titlePrefix: string;
  skyHex: number;
  fogHex: number;
  fogDensity: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  keyLightHex: number;
  accentLightHex: number;
  groundTintHex: number;
  roadTintHex: number;
  propTheme: LevelPropTheme;
  bossTitle: string;
}

export const CAMPAIGN_ZONES: BiomeZonePreset[] = [
  {
    zoneIndex: 0,
    zoneName: '1-Zona: Shadow Qabriston',
    titlePrefix: 'Tungi Qabriston',
    skyHex: 0x060b18,
    fogHex: 0x0d162c,
    fogDensity: 0.0145,
    hemiSkyHex: 0x38bdf8,
    hemiGroundHex: 0x0b1020,
    keyLightHex: 0x93c5fd,
    accentLightHex: 0x22d3ee,
    groundTintHex: 0x3d4b5e,
    roadTintHex: 0x58687c,
    propTheme: 'graveyard',
    bossTitle: 'Graveyard Warden',
  },
  {
    zoneIndex: 1,
    zoneName: '2-Zona: Zaharli Botqoqlik',
    titlePrefix: 'Zaharli Botqoqlik',
    skyHex: 0x041610,
    fogHex: 0x0a251a,
    fogDensity: 0.0155,
    hemiSkyHex: 0x34d399,
    hemiGroundHex: 0x061b12,
    keyLightHex: 0x86efac,
    accentLightHex: 0xa3e635,
    groundTintHex: 0x365a18,
    roadTintHex: 0x475569,
    propTheme: 'swamp',
    bossTitle: 'Plague Mire Goliath',
  },
  {
    zoneIndex: 2,
    zoneName: '3-Zona: Qonli Vayrona',
    titlePrefix: 'Qizil Vayrona',
    skyHex: 0x1a060e,
    fogHex: 0x2c0b16,
    fogDensity: 0.015,
    hemiSkyHex: 0xfb7185,
    hemiGroundHex: 0x19080e,
    keyLightHex: 0xfda4af,
    accentLightHex: 0xf43f5e,
    groundTintHex: 0x5e343f,
    roadTintHex: 0x44403c,
    propTheme: 'ruins',
    bossTitle: 'Blood Moon Butcher',
  },
  {
    zoneIndex: 3,
    zoneName: '4-Zona: Muzlagan Sardaoba',
    titlePrefix: 'Muz Sardaobasi',
    skyHex: 0x051226,
    fogHex: 0x0b1f40,
    fogDensity: 0.0145,
    hemiSkyHex: 0x7dd3fc,
    hemiGroundHex: 0x08162b,
    keyLightHex: 0xbae6fd,
    accentLightHex: 0x38bdf8,
    groundTintHex: 0x3f648a,
    roadTintHex: 0x64748b,
    propTheme: 'crypt',
    bossTitle: 'Frost Crypt Lich',
  },
  {
    zoneIndex: 4,
    zoneName: '5-Zona: O‘rgimchak Qal’asi',
    titlePrefix: 'Qora Qon Qal’asi',
    skyHex: 0x14041b,
    fogHex: 0x24092d,
    fogDensity: 0.0155,
    hemiSkyHex: 0xc084fc,
    hemiGroundHex: 0x160412,
    keyLightHex: 0xf43f5e,
    accentLightHex: 0xfbbf24,
    groundTintHex: 0x483254,
    roadTintHex: 0x3f2e3d,
    propTheme: 'citadel',
    bossTitle: 'Spider Spikey Overlord',
  },
  {
    zoneIndex: 5,
    zoneName: '6-Zona: Oltin Qum Maqbarasi',
    titlePrefix: 'Sahro Maqbarasi',
    skyHex: 0x1f1205,
    fogHex: 0x331d09,
    fogDensity: 0.014,
    hemiSkyHex: 0xfcd34d,
    hemiGroundHex: 0x231407,
    keyLightHex: 0xfde68a,
    accentLightHex: 0xf59e0b,
    groundTintHex: 0x7c5a2c,
    roadTintHex: 0x927042,
    propTheme: 'desert_tomb',
    bossTitle: 'Dune Pharaoh Titan',
  },
  {
    zoneIndex: 6,
    zoneName: '7-Zona: Nurli Qo‘ziqorin G‘ori',
    titlePrefix: 'Yorug‘ G‘or',
    skyHex: 0x080721,
    fogHex: 0x13113c,
    fogDensity: 0.015,
    hemiSkyHex: 0xa78bfa,
    hemiGroundHex: 0x0a0924,
    keyLightHex: 0x5eead4,
    accentLightHex: 0xe879f9,
    groundTintHex: 0x323b68,
    roadTintHex: 0x4b4276,
    propTheme: 'fungal_cavern',
    bossTitle: 'Spore Abyss Leviathan',
  },
  {
    zoneIndex: 7,
    zoneName: '8-Zona: Vulkan Temirxonasi',
    titlePrefix: 'Lava Temirxonasi',
    skyHex: 0x1b0704,
    fogHex: 0x310e07,
    fogDensity: 0.0155,
    hemiSkyHex: 0xfb923c,
    hemiGroundHex: 0x1b0805,
    keyLightHex: 0xfdba74,
    accentLightHex: 0xef4444,
    groundTintHex: 0x4d2a24,
    roadTintHex: 0x3b2623,
    propTheme: 'obsidian_forge',
    bossTitle: 'Molten Forge Colossus',
  },
  {
    zoneIndex: 8,
    zoneName: '9-Zona: Bo‘shliq Ibdatxonasi',
    titlePrefix: 'Void Ibdatxonasi',
    skyHex: 0x070314,
    fogHex: 0x110729,
    fogDensity: 0.0145,
    hemiSkyHex: 0x818cf8,
    hemiGroundHex: 0x090418,
    keyLightHex: 0xc4b5fd,
    accentLightHex: 0xf472b6,
    groundTintHex: 0x2e2352,
    roadTintHex: 0x3e2d6e,
    propTheme: 'void_sanctum',
    bossTitle: 'Void Rift Sovereign',
  },
  {
    zoneIndex: 9,
    zoneName: '10-Zona: Samoviy Minora',
    titlePrefix: 'Samoviy Aether',
    skyHex: 0x061626,
    fogHex: 0x0d2842,
    fogDensity: 0.0135,
    hemiSkyHex: 0x67e8f9,
    hemiGroundHex: 0x081a2b,
    keyLightHex: 0xfef08a,
    accentLightHex: 0x38bdf8,
    groundTintHex: 0x3b6378,
    roadTintHex: 0x5c8299,
    propTheme: 'celestial_spire',
    bossTitle: 'Celestial Aether Seraph',
  },
];

function tintHexSlightly(hex: number, levelNumber: number, shiftScale: number): number {
  const r = (hex >> 16) & 0xff;
  const g = (hex >> 8) & 0xff;
  const b = hex & 0xff;
  const phase = levelNumber * 1.37;
  const dr = Math.round(Math.sin(phase) * shiftScale);
  const dg = Math.round(Math.sin(phase + 2.1) * shiftScale);
  const db = Math.round(Math.sin(phase + 4.2) * shiftScale);
  const nr = Math.max(0, Math.min(255, r + dr));
  const ng = Math.max(0, Math.min(255, g + dg));
  const nb = Math.max(0, Math.min(255, b + db));
  return (nr << 16) | (ng << 8) | nb;
}

function buildWavePattern(
  levelNumber: number,
  isSecondWave: boolean,
): ZombieSizeTier[] {
  if (levelNumber === 1) {
    return isSecondWave
      ? ['small', 'medium', 'medium', 'medium', 'large']
      : ['small', 'small', 'small', 'medium', 'medium'];
  }
  const baseCount = Math.min(11, 5 + Math.floor((levelNumber - 1) / 6) + (isSecondWave ? 1 : 0));
  return Array.from({ length: baseCount }, (_, idx) => {
    if (levelNumber >= 35 && idx % 2 === 0) return 'large';
    if (levelNumber >= 15 && idx % 3 === 0) return 'large';
    if (isSecondWave && idx === baseCount - 1) return 'large';
    if (levelNumber < 8 && idx % 2 === 0) return 'small';
    return idx % 3 === 2 ? 'large' : 'medium';
  });
}

function createStageConfig(levelNumber: number): CampaignLevelConfig {
  // Cycle through all 10 biome themes every single level so adjacent levels are never identical
  const zoneIdx = (levelNumber - 1) % CAMPAIGN_ZONES.length;
  const cycleRound = Math.floor((levelNumber - 1) / CAMPAIGN_ZONES.length) + 1;
  const zone = CAMPAIGN_ZONES[zoneIdx];
  const isMajorBoss = levelNumber % 5 === 0;
  const hasSpikes = levelNumber >= 2;
  const spikeCount = hasSpikes
    ? Math.min(10, 3 + Math.floor(levelNumber / 5) + (isMajorBoss ? 2 : 0))
    : 0;

  const hpScale = Number((1 + (levelNumber - 1) * 0.24).toFixed(2));
  const dmgScale = Number((1 + (levelNumber - 1) * 0.11).toFixed(2));
  const bossHp = Math.round(320 * Math.pow(1.13, levelNumber - 1) * (isMajorBoss ? 1.3 : 1));
  const bossDamage = Math.round(22 + (levelNumber - 1) * 2.4 + (isMajorBoss ? 6 : 0));
  const bossScale = Number(
    Math.min(3.15, 2.05 + (zoneIdx % 5) * 0.14 + (isMajorBoss ? 0.22 : 0)).toFixed(2),
  );

  const wave1 = buildWavePattern(levelNumber, false);
  const wave2 = buildWavePattern(levelNumber, true);

  return {
    levelNumber,
    name: `${levelNumber}-Bosqich: ${zone.titlePrefix} · Faza ${cycleRound}`,
    zoneName: `${zone.zoneName} · Hudud #${levelNumber}`,
    subtitle: `${
      isMajorBoss ? 'SPIDER-SPIKEY BOSS STAGE' : zone.titlePrefix
    } · ${wave1.length + wave2.length} Zombilar${
      hasSpikes ? ` + ${spikeCount} Tuzoqlar` : ''
    }`,
    skyHex: tintHexSlightly(zone.skyHex, levelNumber, 14),
    fogHex: tintHexSlightly(zone.fogHex, levelNumber, 16),
    fogDensity: Number((zone.fogDensity + ((levelNumber % 4) - 1.5) * 0.0008).toFixed(4)),
    hemiSkyHex: tintHexSlightly(zone.hemiSkyHex, levelNumber, 20),
    hemiGroundHex: tintHexSlightly(zone.hemiGroundHex, levelNumber, 10),
    keyLightHex: tintHexSlightly(zone.keyLightHex, levelNumber, 18),
    accentLightHex: tintHexSlightly(zone.accentLightHex, levelNumber, 24),
    groundTintHex: tintHexSlightly(zone.groundTintHex, levelNumber, 20),
    roadTintHex: tintHexSlightly(zone.roadTintHex, levelNumber, 18),
    propTheme: zone.propTheme,
    wave1,
    wave2,
    zombieHpMult: hpScale,
    zombieDamageMult: dmgScale,
    hasSpikes,
    spikeCount,
    isMajorBoss,
    bossName: isMajorBoss
      ? `${zone.bossTitle} · Spiky King Lv.${levelNumber}`
      : `${zone.bossTitle} Lv.${levelNumber}`,
    bossHp,
    bossDamage,
    bossScale,
    clearCoins: isMajorBoss ? 20 : 10,
    clearGems: 1,
    clearXp: Math.round((220 + (levelNumber - 1) * 185) * (isMajorBoss ? 1.4 : 1)),
  };
}

export const CAMPAIGN_LEVEL_COUNT = 50;

export const CAMPAIGN_LEVELS: CampaignLevelConfig[] = Array.from(
  { length: CAMPAIGN_LEVEL_COUNT },
  (_, idx) => createStageConfig(idx + 1),
);

export function getCampaignLevelConfig(levelNumber: number): CampaignLevelConfig {
  const clamped = Math.max(1, Math.floor(levelNumber));
  if (clamped <= CAMPAIGN_LEVELS.length) {
    return CAMPAIGN_LEVELS[clamped - 1];
  }
  const endlessTier = clamped - CAMPAIGN_LEVELS.length;
  const zone = CAMPAIGN_ZONES[(clamped - 1) % CAMPAIGN_ZONES.length];
  const waveCount = Math.min(14, 10 + Math.floor(endlessTier / 2));
  const makeEndlessWave = (heavyBias: number): ZombieSizeTier[] =>
    Array.from({ length: waveCount }, (_, idx) =>
      idx % 2 === 0 || idx >= waveCount - heavyBias ? 'large' : 'medium',
    );

  return {
    ...zone,
    levelNumber: clamped,
    name: `${clamped}-Bosqich: ${zone.titlePrefix} Cheksiz (+${endlessTier})`,
    zoneName: `Cheksiz ${zone.titlePrefix} · Hudud #${clamped}`,
    subtitle: `Endless Nightmare Tier ${endlessTier} · ${zone.titlePrefix} + Spiky Boss`,
    skyHex: tintHexSlightly(zone.skyHex, clamped, 16),
    fogHex: tintHexSlightly(zone.fogHex, clamped, 18),
    groundTintHex: tintHexSlightly(zone.groundTintHex, clamped, 22),
    roadTintHex: tintHexSlightly(zone.roadTintHex, clamped, 20),
    wave1: makeEndlessWave(3),
    wave2: makeEndlessWave(5),
    zombieHpMult: Number((12.8 + endlessTier * 1.35).toFixed(2)),
    zombieDamageMult: Number((6.4 + endlessTier * 0.45).toFixed(2)),
    hasSpikes: true,
    spikeCount: 10,
    isMajorBoss: true,
    bossName: `Endless ${zone.bossTitle} Mk.${endlessTier}`,
    bossHp: Math.round(145000 + endlessTier * 22000),
    bossDamage: Math.round(145 + endlessTier * 16),
    bossScale: Math.min(3.45, 2.95 + endlessTier * 0.05),
    clearCoins: 25,
    clearGems: 1,
    clearXp: 9800 + endlessTier * 1300,
  };
}

export function computeLevelStars(hpRatio: number): 1 | 2 | 3 {
  if (hpRatio >= 0.78) return 3;
  if (hpRatio >= 0.4) return 2;
  return 1;
}

/**
 * Normal zombies drop 1 coin; Boss (giant) zombies drop 10 coins.
 */
export function computeZombieCoinDropCount(
  tier: ZombieSizeTier,
  isBossOrRng: boolean | (() => number) = false,
): number {
  const isBoss = isBossOrRng === true || tier === 'giant';
  return isBoss ? 10 : 1;
}

export function computeWeaponStrikeDamage(
  weapon: WeaponDefinition,
  isAbility: boolean,
  damageMultiplier = 1,
): number {
  const base = weapon.damage * Math.max(1, damageMultiplier);
  if (!isAbility) return Math.round(base);
  switch (weapon.abilityId) {
    case 'quick_lunge':
      return Math.round(base * 1.55);
    case 'fire_nova':
      return Math.round(base * 1.65);
    case 'frost_shatter':
      return Math.round(base * 1.45);
    case 'chain_lightning':
      return Math.round(base * 1.6);
    case 'venom_whirlwind':
      return Math.round(base * 1.7);
    case 'shadow_cleave':
      return Math.round(base * 1.85);
    case 'meteor_judgment':
      return Math.round(base * 2.1);
    case 'abyssal_rift':
      return Math.round(base * 2.25);
    case 'immortal_eclipse':
      return Math.round(base * 2.55);
    case 'arrow_volley':
      return Math.round(base * 1.25);
    case 'void_pierce_fan':
      return Math.round(base * 1.35);
    case 'frost_arrow_storm':
      return Math.round(base * 1.4);
    case 'solar_arrow_rain':
      return Math.round(base * 1.5);
    case 'immortal_star_rain':
      return Math.round(base * 1.7);
    case 'bullet_storm':
      return Math.round(base * 1.35);
    case 'hellfire_burst':
      return Math.round(base * 1.45);
    case 'abyssal_barrage':
      return Math.round(base * 1.5);
    case 'overdrive_salvo':
      return Math.round(base * 1.55);
    case 'aether_hyper_beam':
      return Math.round(base * 1.75);
    case 'seismic_boulder':
      return Math.round(base * 2.35);
    case 'venom_meteor':
      return Math.round(base * 1.6);
    case 'cluster_barrage':
      return Math.round(base * 1.7);
    case 'singularity_cataclysm':
      return Math.round(base * 1.9);
    case 'blood_lunge':
      return Math.round(base * 1.95);
    case 'moon_cleave':
      return Math.round(base * 2.15);
    case 'typhoon_arc':
      return Math.round(base * 2.35);
    case 'seraph_rift':
      return Math.round(base * 2.5);
    case 'god_eclipse':
      return Math.round(base * 2.8);
    case 'crimson_arrow_fan':
      return Math.round(base * 1.45);
    case 'eclipse_star_rain':
      return Math.round(base * 1.85);
    case 'storm_bullet_fan':
      return Math.round(base * 1.5);
    case 'void_hyper_beam':
      return Math.round(base * 1.85);
    case 'glacial_comet_rain':
      return Math.round(base * 1.8);
    case 'eclipse_cataclysm':
      return Math.round(base * 2.1);
  }
}

export function computeDaggerStrikeDamage(
  dagger: DaggerDefinition,
  isAbility: boolean,
  damageMultiplier = 1,
): number {
  return computeWeaponStrikeDamage(dagger, isAbility, damageMultiplier);
}
