import {
  DAGGER_MAP,
  EGG_CATALOG,
  GEAR_CATALOG,
  GEAR_MAP,
  ISLAND_CATALOG,
  PET_CATALOG,
  PET_MAP,
  QUEST_CATALOG,
  RARITY_ORDER,
  SHIELD_CATALOG,
  SHIELD_MAP,
  SHOP_ITEMS,
  SKIN_CATALOG,
  SKIN_MAP,
  WEAPON_CATALOG,
  WEAPON_MAP,
} from './catalog';
import { computeLevelStars, getCampaignLevelConfig } from './combat';
import type {
  EggDefinition,
  EquippedCharacterGear,
  GamePhase,
  GearSlot,
  OwnedPet,
  PetDefinition,
  PlayerSaveData,
  QuestMetric,
} from './types';

export const SAVE_SCHEMA_VERSION = 4;
export const DAILY_REWARD_COOLDOWN_MS = 20 * 60 * 60 * 1000; // 20h friendly daily cycle
export const BASE_PLAYER_HP = 100;
export const MAX_PLAYER_ACCOUNTS = 5;

export function xpRequiredForLevel(level: number): number {
  return Math.round(100 * Math.pow(level, 1.35));
}

export function createInitialSaveData(now = Date.now()): PlayerSaveData {
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    introSeen: false,
    profileCreated: false,
    isCreatorVip: false,
    language: 'uz',
    playerId: 'local-player-1',
    displayName: 'Survivor',
    coins: 0,
    gems: 0,
    xp: 0,
    level: 1,
    maxEquippedPets: 3,
    highestCampaignLevel: 1,
    selectedCampaignLevel: 1,
    levelStars: {},
    position: {
      x: 0,
      y: 0,
      z: 10,
      yaw: Math.PI, // Facing north (-Z) toward cursed fountain
    },
    appearance: {
      skinColor: '#cbd5e1',
      shirtColor: '#1e293b',
      pantsColor: '#0f172a',
      equippedSkinId: '',
      badgeId: 'slayer',
      equippedGear: {
        helmId: null,
        cloakId: null,
        relicId: null,
      },
    },
    ownedPets: [],
    equippedPetUids: [],
    ownedSkins: [],
    ownedGear: [],
    equippedGear: {
      helmId: null,
      cloakId: null,
      relicId: null,
    },
    ownedShields: [],
    equippedShieldId: '',
    ownedDaggers: [],
    equippedDaggerId: '',
    ownedWeapons: [],
    equippedWeaponId: '',
    inventoryItems: {},
    activeBoosters: [],
    unlockedIslands: ['sunbeam_plaza'],
    openedChests: [],
    questStats: {
      coins_earned: 0,
      gems_earned: 0,
      eggs_hatched: 0,
      chests_opened: 0,
      islands_unlocked: 1,
      distance_walked: 0,
      jumps_performed: 0,
      zombies_slain: 0,
      bosses_slain: 0,
      waves_cleared: 0,
      levels_cleared: 0,
      shields_owned: 0,
      skins_owned: 0,
      weapons_owned: 0,
    },
    questState: {},
    lastDailyClaimAt: 0,
    dailyStreak: 0,
    settings: {
      soundEnabled: true,
      cameraSensitivity: 1.0,
      showFloatingNumbers: true,
      touchControlsMode: 'auto',
    },
    updatedAt: now,
  };
}

export function getInitialGamePhase(
  save: PlayerSaveData,
  autostart = false,
): GamePhase {
  if (autostart) return 'playing';
  if (!save.introSeen) return 'intro';
  if (save.isCreatorVip) return 'account';
  if (save.profileCreated) return 'title';
  return 'account';
}

export interface MultiplierSummary {
  coinMultiplier: number;
  xpMultiplier: number;
  speedMultiplier: number;
  pickupRadiusBonus: number;
  petDamageMultiplier: number;
}

export function getEquippedGearList(equippedGear?: EquippedCharacterGear) {
  if (!equippedGear) return [];
  return [equippedGear.helmId, equippedGear.cloakId, equippedGear.relicId]
    .filter((id): id is string => Boolean(id))
    .map((id) => GEAR_MAP[id])
    .filter(Boolean);
}

export function computeMultipliers(
  save: PlayerSaveData,
  now = Date.now(),
): MultiplierSummary {
  let coinBonus = 0;
  let xpBonus = 0;
  let speedBonus = 0;
  let pickupRadiusBonus = 0;
  let damageBonus = 0;

  for (const uid of save.equippedPetUids) {
    const owned = save.ownedPets.find((p) => p.uid === uid);
    if (!owned) continue;
    const def = PET_MAP[owned.petId];
    if (!def) continue;
    const levelFactor = 1 + (owned.level - 1) * 0.15;
    coinBonus += def.coinMultiplier * levelFactor;
    xpBonus += def.xpMultiplier * levelFactor;
    damageBonus += (def.damageBonus ?? 0) * levelFactor;
  }

  for (const gear of getEquippedGearList(save.equippedGear)) {
    damageBonus += gear.damageBonus;
    speedBonus += gear.speedBonus;
  }

  for (const booster of save.activeBoosters) {
    if (booster.expiresAt <= now) continue;
    const item = SHOP_ITEMS.find((i) => i.id === booster.itemId);
    if (!item) continue;
    coinBonus += item.coinBonus ?? 0;
    xpBonus += item.xpBonus ?? 0;
    speedBonus += item.speedBonus ?? 0;
  }

  if ((save.inventoryItems['golden_magnet'] ?? 0) > 0) {
    coinBonus += 0.25;
    pickupRadiusBonus += 2.2;
  }

  return {
    coinMultiplier: Number((1 + coinBonus).toFixed(2)),
    xpMultiplier: Number((1 + xpBonus).toFixed(2)),
    speedMultiplier: Number((1 + speedBonus).toFixed(2)),
    pickupRadiusBonus,
    petDamageMultiplier: Number((1 + damageBonus).toFixed(2)),
  };
}

export interface PlayerCombatStats {
  maxHp: number;
  skinHpBonus: number;
  shieldHpBonus: number;
  gearHpBonus: number;
  shieldBlockReduction: number;
  petDamageMultiplier: number;
}

export function meetsLevelRequirement(
  save: PlayerSaveData,
  requiredLevel: number,
): boolean {
  if (save.isCreatorVip) return true;
  if (requiredLevel <= 1) return true;
  return save.level >= requiredLevel || save.highestCampaignLevel > requiredLevel;
}

export function computePlayerCombatStats(
  save: PlayerSaveData,
  now = Date.now(),
): PlayerCombatStats {
  const skin = save.appearance.equippedSkinId
    ? SKIN_MAP[save.appearance.equippedSkinId]
    : undefined;
  const shield = save.equippedShieldId
    ? SHIELD_MAP[save.equippedShieldId]
    : undefined;
  const mult = computeMultipliers(save, now);
  const skinHpBonus = skin?.hpBonus ?? 0;
  const shieldHpBonus = shield?.hpBonus ?? 0;
  const gearHpBonus = getEquippedGearList(save.equippedGear).reduce(
    (sum, g) => sum + g.hpBonus,
    0,
  );
  return {
    maxHp: BASE_PLAYER_HP + skinHpBonus + shieldHpBonus + gearHpBonus,
    skinHpBonus,
    shieldHpBonus,
    gearHpBonus,
    shieldBlockReduction: shield?.blockReduction ?? 0,
    petDamageMultiplier: mult.petDamageMultiplier,
  };
}

export function hashPasscode(code: string, salt: string): string {
  const input = `${salt}::bv-vault::${code.trim()}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < input.length; i++) {
      const ch = input.charCodeAt(i);
      h1 ^= ch + pass * 31;
      h1 = Math.imul(h1, 0x01000193) >>> 0;
      h2 ^= (ch << (pass % 5)) ^ h1;
      h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
    }
  }
  return `${h1.toString(36)}-${h2.toString(36)}`;
}

// Precomputed hash for '202707869' with 'bv-creator-root'
const CREATOR_CODE_HASH = hashPasscode('202707869', 'bv-creator-root');

export function verifyCreatorCode(code: string): boolean {
  const clean = code.trim();
  if (!clean) return false;
  return hashPasscode(clean, 'bv-creator-root') === CREATOR_CODE_HASH;
}

export function createCreatorVipAccount(
  save: PlayerSaveData,
  now = Date.now(),
  customPin?: string,
): PlayerSaveData {
  const allPets: OwnedPet[] = PET_CATALOG.map((p) => ({
    uid: `vip-pet-${p.id}`,
    petId: p.id,
    obtainedAt: now,
    level: 5,
  }));
  const vipEquippedPetIds = [
    'blood_seraph',
    'void_leviathan',
    'celestial_unicorn',
    'astral_dragon',
    'abyssal_reaper',
    'crimson_wyvern',
  ]
    .map((id) => `vip-pet-${id}`)
    .filter((uid) => allPets.some((p) => p.uid === uid));

  const levelStars: Record<number, number> = {};
  for (let lv = 1; lv <= 50; lv++) {
    levelStars[lv] = 3;
  }

  const topSkin = SKIN_MAP['immortal_eclipse'] ?? SKIN_MAP['void_emperor'] ?? SKIN_CATALOG[0];
  const allWeaponIds = WEAPON_CATALOG.map((w) => w.id);
  const allDaggerIds = Object.keys(DAGGER_MAP);
  const allSkinIds = SKIN_CATALOG.map((s) => s.id);
  const allGearIds = GEAR_CATALOG.map((g) => g.id);
  const allShieldIds = SHIELD_CATALOG.map((s) => s.id);
  const allIslandIds = ISLAND_CATALOG.map((i) => i.id);
  const vipGear: EquippedCharacterGear = {
    helmId: 'god_aether_diadem',
    cloakId: 'seraph_eclipse_wings',
    relicId: 'eclipse_eternal_core',
  };

  const cleanCustomPin = customPin?.trim() ?? '';
  const playerId = 'creator-vip-1';

  return {
    ...save,
    introSeen: true,
    profileCreated: true,
    isCreatorVip: true,
    pinHash:
      cleanCustomPin.length >= 4
        ? hashPasscode(cleanCustomPin, playerId)
        : undefined,
    playerId,
    displayName: 'CREATOR VIP',
    coins: 999999999,
    gems: 999999,
    xp: 0,
    level: 99,
    maxEquippedPets: 6,
    highestCampaignLevel: 51,
    selectedCampaignLevel: 1,
    levelStars,
    appearance: {
      skinColor: topSkin.headColor,
      shirtColor: topSkin.torsoColor,
      pantsColor: topSkin.legsColor,
      equippedSkinId: topSkin.id,
      badgeId: 'immortal',
      equippedGear: vipGear,
    },
    ownedPets: allPets,
    equippedPetUids: vipEquippedPetIds,
    ownedSkins: allSkinIds,
    ownedGear: allGearIds,
    equippedGear: vipGear,
    ownedShields: allShieldIds,
    equippedShieldId: 'aether_god_bulwark',
    ownedDaggers: allDaggerIds,
    equippedDaggerId: 'aether_god_dagger',
    ownedWeapons: allWeaponIds,
    equippedWeaponId: 'void_vortex_railgun',
    inventoryItems: {
      golden_magnet: 1,
      pet_slot_charm: 3,
    },
    unlockedIslands: allIslandIds,
    questStats: {
      ...save.questStats,
      islands_unlocked: allIslandIds.length,
      shields_owned: allShieldIds.length,
      skins_owned: allSkinIds.length,
      weapons_owned: allWeaponIds.length,
    },
    updatedAt: now,
  };
}

export function createExplorerAccount(
  save: PlayerSaveData,
  displayName: string,
  skinColor: string,
  shirtColor: string,
  pantsColor: string,
  badgeId = 'slayer',
  now = Date.now(),
  accountPin = '1234',
  existingAccountsCount = 0,
): { ok: boolean; error?: string; save: PlayerSaveData } {
  if (existingAccountsCount >= MAX_PLAYER_ACCOUNTS) {
    return {
      ok: false,
      error: `Maksimal ${MAX_PLAYER_ACCOUNTS} ta akkaunt ochish mumkin!`,
      save,
    };
  }
  const trimmed = displayName.trim();
  if (trimmed.length < 2) {
    return {
      ok: false,
      error: 'Ism kamida 2 ta harfdan iborat bo‘lishi kerak.',
      save,
    };
  }
  const cleanPin = accountPin.trim();
  if (cleanPin.length < 4) {
    return {
      ok: false,
      error: 'Akkaunt kodi kamida 4 ta belgidan iborat bo‘lishi kerak.',
      save,
    };
  }
  const cleanName = trimmed.slice(0, 20);
  const fresh = createInitialSaveData(now);
  const uniqueId = `acc-${now}-${Math.random().toString(36).slice(2, 6)}`;
  return {
    ok: true,
    save: {
      ...fresh,
      introSeen: true,
      language: save.language,
      settings: save.settings,
      profileCreated: true,
      isCreatorVip: false,
      pinHash: hashPasscode(cleanPin, uniqueId),
      playerId: uniqueId,
      displayName: cleanName,
      appearance: {
        ...fresh.appearance,
        skinColor,
        shirtColor,
        pantsColor,
        equippedSkinId: '',
        badgeId,
      },
      updatedAt: now,
    },
  };
}

export function verifyAccountPin(
  account: PlayerSaveData,
  enteredPin: string,
): boolean {
  const attempt = enteredPin.trim();
  if (!attempt) return false;
  if (account.isCreatorVip) {
    if (account.pinHash) {
      return hashPasscode(attempt, account.playerId) === account.pinHash;
    }
    return verifyCreatorCode(attempt);
  }
  if (!account.pinHash) return false;
  return hashPasscode(attempt, account.playerId) === account.pinHash;
}

export function upsertAccountInVault(
  vault: PlayerSaveData[],
  account: PlayerSaveData,
  maxAccounts = MAX_PLAYER_ACCOUNTS,
): { ok: boolean; error?: string; vault: PlayerSaveData[] } {
  if (!account.profileCreated) {
    return { ok: true, vault };
  }
  const cleanAccount: PlayerSaveData = {
    ...account,
    profileCreated: true,
  };
  const existingIdx = vault.findIndex((a) => a.playerId === cleanAccount.playerId);
  if (existingIdx >= 0) {
    const next = [...vault];
    next[existingIdx] = cleanAccount;
    return { ok: true, vault: next };
  }
  if (vault.length >= maxAccounts) {
    return {
      ok: false,
      error: `Maksimal ${maxAccounts} ta akkaunt ochish mumkin!`,
      vault,
    };
  }
  return { ok: true, vault: [...vault, cleanAccount] };
}

export function unlockAccountFromVault(
  vault: PlayerSaveData[],
  playerId: string,
  enteredPin: string,
): { ok: boolean; error?: string; account?: PlayerSaveData } {
  const target = vault.find((a) => a.playerId === playerId);
  if (!target) {
    return { ok: false, error: 'Akkaunt topilmadi.' };
  }
  if (!verifyAccountPin(target, enteredPin)) {
    return { ok: false, error: 'Kod noto‘g‘ri! Qaytadan kiriting.' };
  }
  return {
    ok: true,
    account: {
      ...target,
      introSeen: true,
      profileCreated: true,
    },
  };
}

export function removeAccountFromVault(
  vault: PlayerSaveData[],
  playerId: string,
  enteredPin: string,
): { ok: boolean; error?: string; vault: PlayerSaveData[] } {
  const target = vault.find((a) => a.playerId === playerId);
  if (!target) {
    return { ok: false, error: 'Akkaunt topilmadi.', vault };
  }
  if (!verifyAccountPin(target, enteredPin)) {
    return { ok: false, error: 'O‘chirish uchun akkaunt kodi noto‘g‘ri!', vault };
  }
  return {
    ok: true,
    vault: vault.filter((a) => a.playerId !== playerId),
  };
}

export function updatePlayerProfile(
  save: PlayerSaveData,
  updates: {
    displayName?: string;
    skinColor?: string;
    shirtColor?: string;
    pantsColor?: string;
    badgeId?: string;
  },
  now = Date.now(),
): { ok: boolean; error?: string; save: PlayerSaveData } {
  const nextName =
    updates.displayName !== undefined
      ? updates.displayName.trim().slice(0, 20)
      : save.displayName;
  if (nextName.length < 2) {
    return {
      ok: false,
      error: 'Ism kamida 2 ta harfdan iborat bo‘lishi kerak.',
      save,
    };
  }
  return {
    ok: true,
    save: {
      ...save,
      displayName: nextName,
      appearance: {
        ...save.appearance,
        skinColor: updates.skinColor ?? save.appearance.skinColor,
        shirtColor: updates.shirtColor ?? save.appearance.shirtColor,
        pantsColor: updates.pantsColor ?? save.appearance.pantsColor,
        badgeId: updates.badgeId ?? save.appearance.badgeId,
      },
      updatedAt: now,
    },
  };
}

export function logoutAccount(
  save: PlayerSaveData,
  now = Date.now(),
): PlayerSaveData {
  const fresh = createInitialSaveData(now);
  return {
    ...fresh,
    introSeen: true,
    language: save.language,
    settings: save.settings,
    profileCreated: false,
    isCreatorVip: false,
    updatedAt: now,
  };
}

export function applyXpAndLevel(
  save: PlayerSaveData,
  gainedXp: number,
): { save: PlayerSaveData; leveledUp: boolean; levelsGained: number } {
  let xp = save.xp + Math.max(0, Math.round(gainedXp));
  let level = save.level;
  let levelsGained = 0;

  while (xp >= xpRequiredForLevel(level)) {
    xp -= xpRequiredForLevel(level);
    level += 1;
    levelsGained += 1;
  }

  return {
    save: {
      ...save,
      xp,
      level,
    },
    leveledUp: levelsGained > 0,
    levelsGained,
  };
}

export function awardCurrency(
  save: PlayerSaveData,
  baseCoins: number,
  baseGems: number,
  baseXp: number,
  now = Date.now(),
  applyMultipliers = true,
): {
  save: PlayerSaveData;
  coinsAwarded: number;
  gemsAwarded: number;
  xpAwarded: number;
  leveledUp: boolean;
} {
  const mult = applyMultipliers
    ? computeMultipliers(save, now)
    : {
        coinMultiplier: 1,
        xpMultiplier: 1,
        speedMultiplier: 1,
        pickupRadiusBonus: 0,
        petDamageMultiplier: 1,
      };

  const coinsAwarded = Math.round(baseCoins * mult.coinMultiplier);
  const gemsAwarded = Math.round(baseGems);
  const xpAwarded = Math.round(baseXp * mult.xpMultiplier);

  const withCoins: PlayerSaveData = {
    ...save,
    coins: save.coins + coinsAwarded,
    gems: save.gems + gemsAwarded,
    questStats: {
      ...save.questStats,
      coins_earned: (save.questStats.coins_earned ?? 0) + coinsAwarded,
      gems_earned: (save.questStats.gems_earned ?? 0) + gemsAwarded,
    },
    updatedAt: now,
  };

  const leveled = applyXpAndLevel(withCoins, xpAwarded);
  return {
    save: leveled.save,
    coinsAwarded,
    gemsAwarded,
    xpAwarded,
    leveledUp: leveled.leveledUp,
  };
}

export function completeCampaignLevel(
  save: PlayerSaveData,
  levelNumber: number,
  hpRatio = 1,
  now = Date.now(),
): {
  save: PlayerSaveData;
  coinsAwarded: number;
  gemsAwarded: number;
  xpAwarded: number;
  unlockedNextLevel: number;
  starsEarned: 1 | 2 | 3;
} {
  const cfg = getCampaignLevelConfig(levelNumber);
  const starsEarned = computeLevelStars(hpRatio);
  const awarded = awardCurrency(
    save,
    cfg.clearCoins,
    cfg.clearGems,
    cfg.clearXp,
    now,
    false,
  );
  const nextHighest = Math.max(save.highestCampaignLevel, levelNumber + 1);
  const prevStars = awarded.save.levelStars?.[levelNumber] ?? 0;
  return {
    save: {
      ...awarded.save,
      highestCampaignLevel: nextHighest,
      selectedCampaignLevel: nextHighest,
      levelStars: {
        ...awarded.save.levelStars,
        [levelNumber]: Math.max(prevStars, starsEarned),
      },
      questStats: {
        ...awarded.save.questStats,
        levels_cleared: (awarded.save.questStats.levels_cleared ?? 0) + 1,
      },
      updatedAt: now,
    },
    coinsAwarded: awarded.coinsAwarded,
    gemsAwarded: awarded.gemsAwarded,
    xpAwarded: awarded.xpAwarded,
    unlockedNextLevel: nextHighest,
    starsEarned,
  };
}

export function rollPetFromEgg(
  egg: EggDefinition,
  rng: () => number = Math.random,
): PetDefinition {
  const totalWeight = egg.pool.reduce((acc, entry) => acc + entry.weight, 0);
  let roll = rng() * totalWeight;
  for (const entry of egg.pool) {
    roll -= entry.weight;
    if (roll <= 0) {
      return PET_MAP[entry.petId];
    }
  }
  return PET_MAP[egg.pool[0].petId];
}

export function purchaseAndHatchEgg(
  save: PlayerSaveData,
  eggId: string,
  rng: () => number = Math.random,
  now = Date.now(),
): {
  ok: boolean;
  error?: string;
  save: PlayerSaveData;
  hatchedPet?: PetDefinition;
  ownedPet?: OwnedPet;
} {
  const egg = EGG_CATALOG.find((e) => e.id === eggId);
  if (!egg) {
    return { ok: false, error: 'Egg not found.', save };
  }

  if (!save.isCreatorVip) {
    if (egg.currency === 'coins' && save.coins < egg.price) {
      return { ok: false, error: `Need ${egg.price.toLocaleString()} Coins.`, save };
    }
    if (egg.currency === 'gems' && save.gems < egg.price) {
      return { ok: false, error: `Need ${egg.price.toLocaleString()} Gems.`, save };
    }
  }

  const hatchedPet = rollPetFromEgg(egg, rng);
  const uid = `pet-${now}-${Math.floor(rng() * 100000)}`;
  const ownedPet: OwnedPet = {
    uid,
    petId: hatchedPet.id,
    obtainedAt: now,
    level: 1,
  };

  const autoEquip =
    save.equippedPetUids.length < save.maxEquippedPets
      ? [...save.equippedPetUids, uid]
      : save.equippedPetUids;

  const updated: PlayerSaveData = {
    ...save,
    coins:
      !save.isCreatorVip && egg.currency === 'coins'
        ? save.coins - egg.price
        : save.coins,
    gems:
      !save.isCreatorVip && egg.currency === 'gems'
        ? save.gems - egg.price
        : save.gems,
    ownedPets: [ownedPet, ...save.ownedPets],
    equippedPetUids: autoEquip,
    questStats: {
      ...save.questStats,
      eggs_hatched: (save.questStats.eggs_hatched ?? 0) + 1,
    },
    updatedAt: now,
  };

  const leveled = applyXpAndLevel(updated, 25);
  return {
    ok: true,
    save: leveled.save,
    hatchedPet,
    ownedPet,
  };
}

export function toggleEquipPet(
  save: PlayerSaveData,
  petUid: string,
): { ok: boolean; error?: string; save: PlayerSaveData } {
  const exists = save.ownedPets.some((p) => p.uid === petUid);
  if (!exists) return { ok: false, error: 'Pet not owned.', save };

  const isEquipped = save.equippedPetUids.includes(petUid);
  if (isEquipped) {
    return {
      ok: true,
      save: {
        ...save,
        equippedPetUids: save.equippedPetUids.filter((id) => id !== petUid),
      },
    };
  }

  if (save.equippedPetUids.length >= save.maxEquippedPets) {
    return {
      ok: false,
      error: `Pet Squad full (${save.maxEquippedPets}/${save.maxEquippedPets}). Unequip one first!`,
      save,
    };
  }

  return {
    ok: true,
    save: {
      ...save,
      equippedPetUids: [...save.equippedPetUids, petUid],
    },
  };
}

export function purchaseSkin(
  save: PlayerSaveData,
  skinId: string,
  now = Date.now(),
): { ok: boolean; error?: string; save: PlayerSaveData } {
  const skin = SKIN_CATALOG.find((s) => s.id === skinId);
  if (!skin) return { ok: false, error: 'Skin not found.', save };
  if (save.ownedSkins.includes(skinId)) {
    return equipSkin(save, skinId);
  }
  if (!save.isCreatorVip) {
    if (skin.currency === 'coins' && save.coins < skin.price) {
      return { ok: false, error: `Need ${skin.price.toLocaleString()} Coins.`, save };
    }
    if (skin.currency === 'gems' && save.gems < skin.price) {
      return { ok: false, error: `Need ${skin.price.toLocaleString()} Gems.`, save };
    }
  }

  const nextSkins = [...save.ownedSkins, skinId];
  return {
    ok: true,
    save: {
      ...save,
      coins:
        !save.isCreatorVip && skin.currency === 'coins'
          ? save.coins - skin.price
          : save.coins,
      gems:
        !save.isCreatorVip && skin.currency === 'gems'
          ? save.gems - skin.price
          : save.gems,
      ownedSkins: nextSkins,
      appearance: {
        ...save.appearance,
        skinColor: skin.headColor,
        shirtColor: skin.torsoColor,
        pantsColor: skin.legsColor,
        equippedSkinId: skin.id,
      },
      questStats: {
        ...save.questStats,
        skins_owned: nextSkins.length,
      },
      updatedAt: now,
    },
  };
}

export function equipSkin(
  save: PlayerSaveData,
  skinId: string,
): { ok: boolean; error?: string; save: PlayerSaveData } {
  if (!save.ownedSkins.includes(skinId)) {
    return { ok: false, error: 'Skin not owned.', save };
  }
  const skin = SKIN_CATALOG.find((s) => s.id === skinId);
  if (!skin) return { ok: false, error: 'Skin not found.', save };

  return {
    ok: true,
    save: {
      ...save,
      appearance: {
        ...save.appearance,
        skinColor: skin.headColor,
        shirtColor: skin.torsoColor,
        pantsColor: skin.legsColor,
        equippedSkinId: skin.id,
      },
    },
  };
}

function gearSlotField(slot: GearSlot): keyof EquippedCharacterGear {
  return slot === 'helm' ? 'helmId' : slot === 'cloak' ? 'cloakId' : 'relicId';
}

export function purchaseGear(
  save: PlayerSaveData,
  gearId: string,
  now = Date.now(),
): { ok: boolean; error?: string; save: PlayerSaveData } {
  const gear = GEAR_MAP[gearId];
  if (!gear) return { ok: false, error: 'Jihoz topilmadi.', save };
  if (save.ownedGear.includes(gearId)) {
    return equipGear(save, gearId);
  }
  if (!save.isCreatorVip) {
    if (gear.currency === 'coins' && save.coins < gear.price) {
      return { ok: false, error: `${gear.price.toLocaleString()} Coins kerak!`, save };
    }
    if (gear.currency === 'gems' && save.gems < gear.price) {
      return { ok: false, error: `${gear.price.toLocaleString()} Gems kerak!`, save };
    }
  }

  const nextOwned = [...save.ownedGear, gearId];
  const field = gearSlotField(gear.slot);
  const nextEquippedGear: EquippedCharacterGear = {
    ...save.equippedGear,
    [field]: gearId,
  };

  return {
    ok: true,
    save: {
      ...save,
      coins:
        !save.isCreatorVip && gear.currency === 'coins'
          ? save.coins - gear.price
          : save.coins,
      gems:
        !save.isCreatorVip && gear.currency === 'gems'
          ? save.gems - gear.price
          : save.gems,
      ownedGear: nextOwned,
      equippedGear: nextEquippedGear,
      appearance: {
        ...save.appearance,
        equippedGear: nextEquippedGear,
      },
      updatedAt: now,
    },
  };
}

export function equipGear(
  save: PlayerSaveData,
  gearId: string,
): { ok: boolean; error?: string; save: PlayerSaveData } {
  if (!save.ownedGear.includes(gearId)) {
    return { ok: false, error: 'Jihoz sotib olinmagan.', save };
  }
  const gear = GEAR_MAP[gearId];
  if (!gear) return { ok: false, error: 'Jihoz topilmadi.', save };

  const field = gearSlotField(gear.slot);
  const currentlyEquipped = save.equippedGear[field] === gearId;
  const nextEquippedGear: EquippedCharacterGear = {
    ...save.equippedGear,
    [field]: currentlyEquipped ? null : gearId,
  };

  return {
    ok: true,
    save: {
      ...save,
      equippedGear: nextEquippedGear,
      appearance: {
        ...save.appearance,
        equippedGear: nextEquippedGear,
      },
    },
  };
}

export function purchaseShield(
  save: PlayerSaveData,
  shieldId: string,
  now = Date.now(),
): { ok: boolean; error?: string; save: PlayerSaveData } {
  const shield = SHIELD_MAP[shieldId];
  if (!shield) return { ok: false, error: 'Shield not found.', save };
  if (save.ownedShields.includes(shieldId)) {
    return equipShield(save, shieldId);
  }
  if (!save.isCreatorVip && save.coins < shield.price) {
    return {
      ok: false,
      error: `Need ${shield.price.toLocaleString()} Coins.`,
      save,
    };
  }

  const nextShields = [...save.ownedShields, shieldId];
  return {
    ok: true,
    save: {
      ...save,
      coins: !save.isCreatorVip ? save.coins - shield.price : save.coins,
      ownedShields: nextShields,
      equippedShieldId: shieldId,
      questStats: {
        ...save.questStats,
        shields_owned: nextShields.length,
      },
      updatedAt: now,
    },
  };
}

export function equipShield(
  save: PlayerSaveData,
  shieldId: string,
): { ok: boolean; error?: string; save: PlayerSaveData } {
  if (!save.ownedShields.includes(shieldId)) {
    return { ok: false, error: 'Shield not owned.', save };
  }
  if (!SHIELD_MAP[shieldId]) {
    return { ok: false, error: 'Shield not found.', save };
  }
  return {
    ok: true,
    save: {
      ...save,
      equippedShieldId: shieldId,
    },
  };
}

export function purchaseShopItem(
  save: PlayerSaveData,
  itemId: string,
  now = Date.now(),
): { ok: boolean; error?: string; save: PlayerSaveData } {
  const item = SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item) return { ok: false, error: 'Item not found.', save };

  const currentQty = save.inventoryItems[itemId] ?? 0;
  if (item.maxStack !== undefined && currentQty >= item.maxStack) {
    return { ok: false, error: 'Maximum owned.', save };
  }

  if (!save.isCreatorVip) {
    if (item.currency === 'coins' && save.coins < item.price) {
      return { ok: false, error: `Need ${item.price} Coins.`, save };
    }
    if (item.currency === 'gems' && save.gems < item.price) {
      return { ok: false, error: `Need ${item.price} Gems.`, save };
    }
  }

  let nextSave: PlayerSaveData = {
    ...save,
    coins:
      !save.isCreatorVip && item.currency === 'coins'
        ? save.coins - item.price
        : save.coins,
    gems:
      !save.isCreatorVip && item.currency === 'gems'
        ? save.gems - item.price
        : save.gems,
    inventoryItems: {
      ...save.inventoryItems,
      [itemId]: currentQty + 1,
    },
    updatedAt: now,
  };

  if (item.petSlotIncrease) {
    nextSave = {
      ...nextSave,
      maxEquippedPets: Math.min(6, nextSave.maxEquippedPets + item.petSlotIncrease),
    };
  }

  if (item.category === 'booster' && item.durationSec) {
    const filtered = nextSave.activeBoosters.filter(
      (b) => b.itemId !== item.id && b.expiresAt > now,
    );
    nextSave = {
      ...nextSave,
      activeBoosters: [
        ...filtered,
        { itemId: item.id, expiresAt: now + item.durationSec * 1000 },
      ],
    };
  }

  return { ok: true, save: nextSave };
}

export function unlockIsland(
  save: PlayerSaveData,
  islandId: string,
  now = Date.now(),
): { ok: boolean; error?: string; save: PlayerSaveData } {
  const island = ISLAND_CATALOG.find((i) => i.id === islandId);
  if (!island) return { ok: false, error: 'Island not found.', save };
  if (save.unlockedIslands.includes(islandId)) {
    return { ok: false, error: 'Already unlocked.', save };
  }
  if (save.level < island.requiredLevel) {
    return {
      ok: false,
      error: `Reach Level ${island.requiredLevel} first.`,
      save,
    };
  }
  if (island.currency === 'coins' && save.coins < island.price) {
    return { ok: false, error: `Need ${island.price} Coins.`, save };
  }
  if (island.currency === 'gems' && save.gems < island.price) {
    return { ok: false, error: `Need ${island.price} Gems.`, save };
  }

  const nextUnlocked = [...save.unlockedIslands, islandId];
  const updated: PlayerSaveData = {
    ...save,
    coins: island.currency === 'coins' ? save.coins - island.price : save.coins,
    gems: island.currency === 'gems' ? save.gems - island.price : save.gems,
    unlockedIslands: nextUnlocked,
    questStats: {
      ...save.questStats,
      islands_unlocked: nextUnlocked.length,
    },
    updatedAt: now,
  };

  const leveled = applyXpAndLevel(updated, 60);
  return { ok: true, save: leveled.save };
}

export function getQuestProgressValue(
  save: PlayerSaveData,
  metric: QuestMetric,
): number {
  if (metric === 'islands_unlocked') {
    return save.unlockedIslands.length;
  }
  if (metric === 'shields_owned') {
    return save.ownedShields.length;
  }
  if (metric === 'skins_owned') {
    return save.ownedSkins.length;
  }
  if (metric === 'weapons_owned') {
    return save.ownedWeapons.length;
  }
  return Math.floor(save.questStats[metric] ?? 0);
}

export function claimQuestReward(
  save: PlayerSaveData,
  questId: string,
  now = Date.now(),
): { ok: boolean; error?: string; save: PlayerSaveData } {
  const quest = QUEST_CATALOG.find((q) => q.id === questId);
  if (!quest) return { ok: false, error: 'Quest not found.', save };
  if (save.questState[questId]?.claimed) {
    return { ok: false, error: 'Already claimed.', save };
  }

  const currentVal = getQuestProgressValue(save, quest.metric);
  if (currentVal < quest.target) {
    return { ok: false, error: 'Quest not complete yet.', save };
  }

  const awarded = awardCurrency(
    save,
    quest.rewardCoins,
    quest.rewardGems,
    quest.rewardXp,
    now,
    false,
  );

  return {
    ok: true,
    save: {
      ...awarded.save,
      questState: {
        ...awarded.save.questState,
        [questId]: {
          progress: currentVal,
          claimed: true,
        },
      },
    },
  };
}

export function canClaimDailyReward(
  save: PlayerSaveData,
  now = Date.now(),
): boolean {
  if (!save.lastDailyClaimAt) return true;
  return now - save.lastDailyClaimAt >= DAILY_REWARD_COOLDOWN_MS;
}

export function claimDailyReward(
  save: PlayerSaveData,
  now = Date.now(),
): {
  ok: boolean;
  error?: string;
  save: PlayerSaveData;
  coins: number;
  gems: number;
} {
  if (!canClaimDailyReward(save, now)) {
    return {
      ok: false,
      error: 'Daily reward already claimed today.',
      save,
      coins: 0,
      gems: 0,
    };
  }

  const nextStreak = save.dailyStreak + 1;
  const coins = 500 + Math.min(nextStreak, 7) * 250;
  const gems = 15 + Math.min(nextStreak, 7) * 8;

  const awarded = awardCurrency(save, coins, gems, 75, now, false);
  return {
    ok: true,
    coins,
    gems,
    save: {
      ...awarded.save,
      lastDailyClaimAt: now,
      dailyStreak: nextStreak,
    },
  };
}

export type PetSortMode = 'rarity' | 'bonus' | 'name' | 'newest';

export function sortOwnedPets(
  pets: OwnedPet[],
  mode: PetSortMode,
): OwnedPet[] {
  return [...pets].sort((a, b) => {
    const defA = PET_MAP[a.petId];
    const defB = PET_MAP[b.petId];
    if (!defA || !defB) return 0;

    if (mode === 'rarity') {
      const diff = RARITY_ORDER[defB.rarity] - RARITY_ORDER[defA.rarity];
      return diff !== 0 ? diff : defB.coinMultiplier - defA.coinMultiplier;
    }
    if (mode === 'bonus') {
      return defB.coinMultiplier - defA.coinMultiplier;
    }
    if (mode === 'name') {
      return defA.name.localeCompare(defB.name);
    }
    return b.obtainedAt - a.obtainedAt;
  });
}

export function purchaseWeapon(
  save: PlayerSaveData,
  weaponId: string,
  now = Date.now(),
): { ok: boolean; error?: string; save: PlayerSaveData } {
  const weapon = WEAPON_MAP[weaponId];
  if (!weapon) return { ok: false, error: 'Weapon not found.', save };
  if (save.ownedWeapons.includes(weaponId)) {
    return equipWeapon(save, weaponId);
  }
  if (!meetsLevelRequirement(save, weapon.requiredLevel)) {
    return {
      ok: false,
      error: `Lv.${weapon.requiredLevel}+ talab qilinadi! (Hozirgi daraja: ${save.level})`,
      save,
    };
  }
  if (!save.isCreatorVip) {
    if (weapon.currency === 'gems' && save.gems < weapon.price) {
      return {
        ok: false,
        error: `${weapon.price.toLocaleString()} Gems kerak!`,
        save,
      };
    }
    if (weapon.currency === 'coins' && save.coins < weapon.price) {
      return {
        ok: false,
        error: `${weapon.price.toLocaleString()} Coins kerak!`,
        save,
      };
    }
  }

  const nextWeapons = [...save.ownedWeapons, weaponId];
  const isDagger = weapon.category === 'dagger';
  const nextDaggers =
    isDagger && !save.ownedDaggers.includes(weaponId)
      ? [...save.ownedDaggers, weaponId]
      : save.ownedDaggers;

  const nextCoins =
    !save.isCreatorVip && weapon.currency === 'coins'
      ? save.coins - weapon.price
      : save.coins;
  const nextGems =
    !save.isCreatorVip && weapon.currency === 'gems'
      ? save.gems - weapon.price
      : save.gems;

  return {
    ok: true,
    save: {
      ...save,
      coins: nextCoins,
      gems: nextGems,
      ownedWeapons: nextWeapons,
      equippedWeaponId: weaponId,
      ownedDaggers: nextDaggers,
      equippedDaggerId: isDagger ? weaponId : save.equippedDaggerId,
      questStats: {
        ...save.questStats,
        weapons_owned: nextWeapons.length,
      },
      updatedAt: now,
    },
  };
}

export function equipWeapon(
  save: PlayerSaveData,
  weaponId: string,
): { ok: boolean; error?: string; save: PlayerSaveData } {
  if (!save.ownedWeapons.includes(weaponId)) {
    return { ok: false, error: 'Weapon not owned.', save };
  }
  const weapon = WEAPON_MAP[weaponId];
  if (!weapon) {
    return { ok: false, error: 'Weapon not found.', save };
  }
  if (!meetsLevelRequirement(save, weapon.requiredLevel)) {
    return {
      ok: false,
      error: `Lv.${weapon.requiredLevel}+ talab qilinadi!`,
      save,
    };
  }
  return {
    ok: true,
    save: {
      ...save,
      equippedWeaponId: weaponId,
      equippedDaggerId:
        weapon.category === 'dagger' ? weaponId : save.equippedDaggerId,
    },
  };
}

export function purchaseDagger(
  save: PlayerSaveData,
  daggerId: string,
  now = Date.now(),
): { ok: boolean; error?: string; save: PlayerSaveData } {
  if (!DAGGER_MAP[daggerId]) {
    return { ok: false, error: 'Dagger not found.', save };
  }
  return purchaseWeapon(save, daggerId, now);
}

export function equipDagger(
  save: PlayerSaveData,
  daggerId: string,
): { ok: boolean; error?: string; save: PlayerSaveData } {
  if (!DAGGER_MAP[daggerId]) {
    return { ok: false, error: 'Dagger not found.', save };
  }
  return equipWeapon(save, daggerId);
}

export interface IncomingGiftPayload {
  kind: 'coins' | 'gems' | 'weapon' | 'skin' | 'gear' | 'shield' | 'pet';
  itemId: string;
  amount: number;
}

export function receiveOwnerGift(
  save: PlayerSaveData,
  gift: IncomingGiftPayload,
  now = Date.now(),
): { ok: boolean; error?: string; save: PlayerSaveData; summary: string } {
  const safeAmount = Math.max(1, Math.floor(gift.amount || 1));

  if (gift.kind === 'coins') {
    const awarded = awardCurrency(save, safeAmount, 0, 0, now, false);
    return {
      ok: true,
      save: awarded.save,
      summary: `+${safeAmount.toLocaleString()} Coins`,
    };
  }

  if (gift.kind === 'gems') {
    const awarded = awardCurrency(save, 0, safeAmount, 0, now, false);
    return {
      ok: true,
      save: awarded.save,
      summary: `+${safeAmount.toLocaleString()} Gems`,
    };
  }

  if (gift.kind === 'weapon') {
    const weapon = WEAPON_MAP[gift.itemId];
    if (!weapon) return { ok: false, error: 'Qurol topilmadi.', save, summary: '' };
    const nextWeapons = save.ownedWeapons.includes(weapon.id)
      ? save.ownedWeapons
      : [...save.ownedWeapons, weapon.id];
    const nextDaggers =
      weapon.category === 'dagger' && !save.ownedDaggers.includes(weapon.id)
        ? [...save.ownedDaggers, weapon.id]
        : save.ownedDaggers;
    return {
      ok: true,
      save: {
        ...save,
        ownedWeapons: nextWeapons,
        ownedDaggers: nextDaggers,
        questStats: {
          ...save.questStats,
          weapons_owned: nextWeapons.length,
        },
        updatedAt: now,
      },
      summary: weapon.name,
    };
  }

  if (gift.kind === 'skin') {
    const skin = SKIN_MAP[gift.itemId];
    if (!skin) return { ok: false, error: 'Skin topilmadi.', save, summary: '' };
    const nextSkins = save.ownedSkins.includes(skin.id)
      ? save.ownedSkins
      : [...save.ownedSkins, skin.id];
    return {
      ok: true,
      save: {
        ...save,
        ownedSkins: nextSkins,
        questStats: {
          ...save.questStats,
          skins_owned: nextSkins.length,
        },
        updatedAt: now,
      },
      summary: skin.name,
    };
  }

  if (gift.kind === 'gear') {
    const gear = GEAR_MAP[gift.itemId];
    if (!gear) return { ok: false, error: 'Jihoz topilmadi.', save, summary: '' };
    const nextGear = save.ownedGear.includes(gear.id)
      ? save.ownedGear
      : [...save.ownedGear, gear.id];
    return {
      ok: true,
      save: {
        ...save,
        ownedGear: nextGear,
        updatedAt: now,
      },
      summary: gear.name,
    };
  }

  if (gift.kind === 'shield') {
    const shield = SHIELD_MAP[gift.itemId];
    if (!shield) return { ok: false, error: 'Qalqon topilmadi.', save, summary: '' };
    const nextShields = save.ownedShields.includes(shield.id)
      ? save.ownedShields
      : [...save.ownedShields, shield.id];
    return {
      ok: true,
      save: {
        ...save,
        ownedShields: nextShields,
        questStats: {
          ...save.questStats,
          shields_owned: nextShields.length,
        },
        updatedAt: now,
      },
      summary: shield.name,
    };
  }

  if (gift.kind === 'pet') {
    const pet = PET_MAP[gift.itemId];
    if (!pet) return { ok: false, error: 'Pet topilmadi.', save, summary: '' };
    const uid = `gift-pet-${now}-${Math.floor(Math.random() * 100000)}`;
    const newPet: OwnedPet = {
      uid,
      petId: pet.id,
      obtainedAt: now,
      level: 1,
    };
    const autoEquip =
      save.equippedPetUids.length < save.maxEquippedPets
        ? [...save.equippedPetUids, uid]
        : save.equippedPetUids;
    return {
      ok: true,
      save: {
        ...save,
        ownedPets: [newPet, ...save.ownedPets],
        equippedPetUids: autoEquip,
        updatedAt: now,
      },
      summary: pet.name,
    };
  }

  return { ok: false, error: 'Noma’lum sovg‘a turi.', save, summary: '' };
}
