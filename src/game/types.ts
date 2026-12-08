export type PetRarity =
  | 'Common'
  | 'Uncommon'
  | 'Rare'
  | 'Epic'
  | 'Legendary'
  | 'Mythic';

export type GamePhase =
  | 'intro'
  | 'account'
  | 'title'
  | 'playing'
  | 'paused'
  | 'victory'
  | 'defeat';

export type PetSilhouette =
  | 'pup'
  | 'chick'
  | 'slime'
  | 'fox'
  | 'owl'
  | 'crab'
  | 'golem'
  | 'bot'
  | 'dragon'
  | 'phoenix'
  | 'whale'
  | 'unicorn';

export interface PetDefinition {
  id: string;
  name: string;
  rarity: PetRarity;
  silhouette: PetSilhouette;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  coinMultiplier: number; // e.g., 0.15 adds +15% coins
  xpMultiplier: number; // e.g., 0.10 adds +10% XP
  damageBonus?: number; // optional combat power bonus
  description: string;
}

export interface OwnedPet {
  uid: string;
  petId: string;
  obtainedAt: number;
  level: number;
}

export interface EggDropEntry {
  petId: string;
  weight: number;
}

export interface EggDefinition {
  id: string;
  name: string;
  currency: 'coins' | 'gems';
  price: number;
  shellColor: string;
  spotColor: string;
  description: string;
  pool: EggDropEntry[];
}

export type SkinAnimationStyle =
  | 'none'
  | 'embers'
  | 'frost_shards'
  | 'lightning_arcs'
  | 'shadow_wisps'
  | 'seraph_wings'
  | 'cosmic_halo';

export type SkinPortraitKey =
  | 'initiate'
  | 'hellfire'
  | 'cryo'
  | 'tempest'
  | 'seraph'
  | 'eclipse';

export interface SkinDefinition {
  id: string;
  name: string;
  tierLabel?: string;
  portraitKey?: SkinPortraitKey;
  currency: 'coins' | 'gems';
  price: number;
  hpBonus: number;
  animationStyle: SkinAnimationStyle;
  headColor: string;
  torsoColor: string;
  legsColor: string;
  accentColor: string;
  hatType: 'none' | 'cap' | 'crown' | 'visor' | 'hood' | 'halo';
  description: string;
}

export type GearSlot = 'helm' | 'cloak' | 'relic';

export interface CharacterGearDefinition {
  id: string;
  name: string;
  slot: GearSlot;
  tierLabel: string;
  currency: 'coins' | 'gems';
  price: number;
  hpBonus: number;
  damageBonus: number; // e.g. 0.18 = +18% weapon damage
  speedBonus: number; // e.g. 0.08 = +8% speed
  primaryColor: string;
  accentColor: string;
  glowColor: string;
  visualStyle:
    | 'horned_helm'
    | 'aether_crown'
    | 'eclipse_visor'
    | 'shadow_cloak'
    | 'hellfire_wings'
    | 'astral_wings'
    | 'aether_core'
    | 'crimson_orb'
    | 'immortal_sigil';
  description: string;
}

export type ShieldEmblem =
  | 'iron'
  | 'flame'
  | 'frost'
  | 'storm'
  | 'venom'
  | 'cosmic';

export interface ShieldDefinition {
  id: string;
  name: string;
  tierLabel?: string;
  price: number;
  hpBonus: number;
  blockReduction: number; // 0.35 - 0.80 damage blocked while guarding
  primaryColor: string;
  rimColor: string;
  glowColor: string;
  emblem: ShieldEmblem;
  description: string;
}

export interface ShopItemDefinition {
  id: string;
  name: string;
  category: 'booster' | 'special';
  currency: 'coins' | 'gems';
  price: number;
  durationSec?: number; // for timed boosters
  coinBonus?: number;
  xpBonus?: number;
  speedBonus?: number;
  petSlotIncrease?: number;
  maxStack?: number;
  accentColor: string;
  description: string;
}

export interface IslandDefinition {
  id: string;
  name: string;
  subtitle: string;
  currency: 'coins' | 'gems';
  price: number;
  requiredLevel: number;
  centerX: number;
  centerZ: number;
  radius: number;
  accentColor: string;
  description: string;
}

export type QuestCategory =
  | 'daily'
  | 'weekly'
  | 'combat'
  | 'coins'
  | 'exploration'
  | 'pets';

export type QuestMetric =
  | 'coins_earned'
  | 'gems_earned'
  | 'eggs_hatched'
  | 'chests_opened'
  | 'islands_unlocked'
  | 'distance_walked'
  | 'jumps_performed'
  | 'zombies_slain'
  | 'bosses_slain'
  | 'waves_cleared'
  | 'levels_cleared'
  | 'shields_owned'
  | 'skins_owned'
  | 'weapons_owned';

export type WeaponCategory = 'dagger' | 'bow' | 'rifle' | 'slingshot';

export type WeaponAbilityId =
  | 'quick_lunge'
  | 'fire_nova'
  | 'frost_shatter'
  | 'chain_lightning'
  | 'venom_whirlwind'
  | 'meteor_judgment'
  | 'shadow_cleave'
  | 'abyssal_rift'
  | 'immortal_eclipse'
  | 'arrow_volley'
  | 'void_pierce_fan'
  | 'frost_arrow_storm'
  | 'solar_arrow_rain'
  | 'immortal_star_rain'
  | 'bullet_storm'
  | 'hellfire_burst'
  | 'abyssal_barrage'
  | 'overdrive_salvo'
  | 'aether_hyper_beam'
  | 'seismic_boulder'
  | 'venom_meteor'
  | 'cluster_barrage'
  | 'singularity_cataclysm'
  | 'blood_lunge'
  | 'moon_cleave'
  | 'typhoon_arc'
  | 'seraph_rift'
  | 'god_eclipse'
  | 'crimson_arrow_fan'
  | 'eclipse_star_rain'
  | 'storm_bullet_fan'
  | 'void_hyper_beam'
  | 'glacial_comet_rain'
  | 'eclipse_cataclysm';

export type DaggerAbilityId = WeaponAbilityId;

export type WeaponStyle =
  | 'iron'
  | 'flame'
  | 'frost'
  | 'storm'
  | 'venom'
  | 'celestial'
  | 'shadow_blade'
  | 'abyssal_blade'
  | 'immortal_blade'
  | 'longbow'
  | 'phoenix_bow'
  | 'void_bow'
  | 'aether_bow'
  | 'assault_rifle'
  | 'plasma_rifle'
  | 'hellfire_rifle'
  | 'railgun_rifle'
  | 'titan_sling'
  | 'inferno_sling'
  | 'singularity_sling';

export type DaggerStyle = WeaponStyle;

export interface WeaponDefinition {
  id: string;
  name: string;
  tierLabel?: string;
  category: WeaponCategory;
  currency: 'coins' | 'gems';
  requiredLevel: number; // 1 for daggers, 50 for bow/rifle/slingshot
  price: number;
  style: WeaponStyle;
  bladeColor: string;
  edgeColor: string;
  hiltColor: string;
  guardColor: string;
  glowColor: string;
  damage: number;
  range: number;
  attackCooldown: number;
  autoFire?: boolean;
  projectileSpeed?: number;
  splashRadius?: number;
  abilityId: WeaponAbilityId;
  abilityName: string;
  abilityDescription: string;
  abilityCooldown: number;
  description: string;
}

export type DaggerDefinition = WeaponDefinition;

export type ZombieSizeTier = 'small' | 'medium' | 'large' | 'giant';

export type LevelPropTheme =
  | 'graveyard'
  | 'swamp'
  | 'ruins'
  | 'crypt'
  | 'citadel'
  | 'desert_tomb'
  | 'fungal_cavern'
  | 'obsidian_forge'
  | 'void_sanctum'
  | 'celestial_spire';

export interface CampaignLevelConfig {
  levelNumber: number;
  name: string;
  zoneName: string;
  subtitle: string;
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
  wave1: ZombieSizeTier[];
  wave2: ZombieSizeTier[];
  zombieHpMult: number;
  zombieDamageMult: number;
  hasSpikes: boolean;
  spikeCount: number;
  isMajorBoss: boolean;
  bossName: string;
  bossHp: number;
  bossDamage: number;
  bossScale: number;
  clearCoins: number;
  clearGems: number;
  clearXp: number;
}

export interface QuestDefinition {
  id: string;
  title: string;
  description: string;
  category: QuestCategory;
  metric: QuestMetric;
  target: number;
  rewardCoins: number;
  rewardGems: number;
  rewardXp: number;
}

export interface QuestProgressState {
  progress: number;
  claimed: boolean;
}

export interface EquippedCharacterGear {
  helmId: string | null;
  cloakId: string | null;
  relicId: string | null;
}

export interface CharacterAppearance {
  skinColor: string;
  shirtColor: string;
  pantsColor: string;
  equippedSkinId: string;
  badgeId?: string;
  equippedGear?: EquippedCharacterGear;
}

export interface ActiveBooster {
  itemId: string;
  expiresAt: number; // epoch ms
}

export interface PlayerPosition {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface GameSettings {
  soundEnabled: boolean;
  cameraSensitivity: number; // 0.5 - 2.0
  showFloatingNumbers: boolean;
  touchControlsMode?: 'auto' | 'on' | 'off';
}

/**
 * Authoritative multiplayer-ready player state schema.
 */
export interface PlayerSaveData {
  schemaVersion: number;
  introSeen?: boolean;
  profileCreated: boolean;
  isCreatorVip?: boolean;
  pinHash?: string;
  language: string;
  playerId: string;
  displayName: string;
  coins: number;
  gems: number;
  xp: number;
  level: number;
  maxEquippedPets: number;
  highestCampaignLevel: number;
  selectedCampaignLevel: number;
  levelStars: Record<number, number>;
  position: PlayerPosition;
  appearance: CharacterAppearance;
  ownedPets: OwnedPet[];
  equippedPetUids: string[];
  ownedSkins: string[];
  ownedGear: string[];
  equippedGear: EquippedCharacterGear;
  ownedShields: string[];
  equippedShieldId: string;
  ownedDaggers: string[];
  equippedDaggerId: string;
  ownedWeapons: string[];
  equippedWeaponId: string;
  inventoryItems: Record<string, number>;
  activeBoosters: ActiveBooster[];
  unlockedIslands: string[];
  openedChests: string[];
  questStats: Record<QuestMetric, number>;
  questState: Record<string, QuestProgressState>;
  lastDailyClaimAt: number;
  dailyStreak: number;
  settings: GameSettings;
  updatedAt: number;
}

export type ActionIntent =
  | { type: 'MOVE'; x: number; y: number; z: number; yaw: number; seq: number }
  | { type: 'COLLECT_NODE'; nodeId: string }
  | { type: 'SLAY_ZOMBIE'; zombieId: string; sizeTier: ZombieSizeTier }
  | { type: 'OPEN_CHEST'; chestId: string }
  | { type: 'PURCHASE_EGG'; eggId: string }
  | { type: 'PURCHASE_DAGGER'; daggerId: string }
  | { type: 'EQUIP_DAGGER'; daggerId: string }
  | { type: 'PURCHASE_WEAPON'; weaponId: string }
  | { type: 'EQUIP_WEAPON'; weaponId: string }
  | { type: 'PURCHASE_GEAR'; gearId: string }
  | { type: 'EQUIP_GEAR'; gearId: string }
  | { type: 'PURCHASE_SHIELD'; shieldId: string }
  | { type: 'EQUIP_SHIELD'; shieldId: string }
  | { type: 'PURCHASE_SKIN'; skinId: string }
  | { type: 'PURCHASE_ITEM'; itemId: string }
  | { type: 'UNLOCK_ISLAND'; islandId: string }
  | { type: 'EQUIP_PET'; petUid: string }
  | { type: 'UNEQUIP_PET'; petUid: string }
  | { type: 'CLAIM_QUEST'; questId: string };

export interface NetworkSyncEnvelope {
  protocolVersion: number;
  playerId: string;
  serverTimestamp: number;
  authoritativeStateHash: string;
  position: PlayerPosition;
  equippedPetIds: string[];
  skinId: string;
}

export interface TradeOfferPayload {
  tradeId: string;
  fromPlayerId: string;
  toPlayerId: string;
  offeredPetUids: string[];
  offeredCoins: number;
  acceptedBySender: boolean;
  acceptedByRecipient: boolean;
}
