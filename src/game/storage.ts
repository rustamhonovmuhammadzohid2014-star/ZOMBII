import {
  createInitialSaveData,
  hashPasscode,
  MAX_PLAYER_ACCOUNTS,
  SAVE_SCHEMA_VERSION,
} from './economy';
import type {
  ActionIntent,
  NetworkSyncEnvelope,
  PlayerSaveData,
  TradeOfferPayload,
} from './types';

export const STORAGE_KEY = 'blockverse_save_v1';
export const ACCOUNTS_STORAGE_KEY = 'blockverse_accounts_v1';

export function normalizePlayerSave(
  parsed: (Partial<PlayerSaveData> & { accountPin?: string }) | null | undefined,
): PlayerSaveData {
  const base = createInitialSaveData();
  if (!parsed || typeof parsed !== 'object') {
    return base;
  }
  const mergedGear = {
    ...base.equippedGear,
    ...(parsed.equippedGear ?? {}),
  };
  const isVip =
    typeof parsed.isCreatorVip === 'boolean'
      ? parsed.isCreatorVip
      : base.isCreatorVip;

  const playerId =
    typeof parsed.playerId === 'string' && parsed.playerId
      ? parsed.playerId
      : base.playerId;

  // Never keep legacy plaintext accountPin; migrate one-way to pinHash if present
  const legacyPin =
    typeof parsed.accountPin === 'string' && parsed.accountPin.trim().length > 0
      ? parsed.accountPin.trim()
      : '';
  const resolvedPinHash =
    typeof parsed.pinHash === 'string' && parsed.pinHash.length > 0
      ? parsed.pinHash
      : !isVip && legacyPin
      ? hashPasscode(legacyPin, playerId)
      : undefined;

  const cleaned: PlayerSaveData & { accountPin?: unknown } = {
    ...base,
    ...parsed,
    playerId,
    schemaVersion: SAVE_SCHEMA_VERSION,
    pinHash: resolvedPinHash,
    position: {
      ...base.position,
      ...(parsed.position ?? {}),
    },
    appearance: {
      ...base.appearance,
      ...(parsed.appearance ?? {}),
      equippedGear: mergedGear,
    },
    equippedGear: mergedGear,
    ownedGear: Array.isArray(parsed.ownedGear) ? parsed.ownedGear : base.ownedGear,
    questStats: {
      ...base.questStats,
      ...(parsed.questStats ?? {}),
    },
    questState: {
      ...base.questState,
      ...(parsed.questState ?? {}),
    },
    inventoryItems: {
      ...base.inventoryItems,
      ...(parsed.inventoryItems ?? {}),
    },
    settings: {
      ...base.settings,
      ...(parsed.settings ?? {}),
      touchControlsMode:
        parsed.settings?.touchControlsMode === 'on' ||
        parsed.settings?.touchControlsMode === 'off' ||
        parsed.settings?.touchControlsMode === 'auto'
          ? parsed.settings.touchControlsMode
          : 'auto',
    },
    language:
      typeof parsed.language === 'string' && parsed.language
        ? parsed.language
        : base.language,
    introSeen:
      typeof parsed.introSeen === 'boolean'
        ? parsed.introSeen
        : Boolean(parsed.profileCreated),
    profileCreated:
      typeof parsed.profileCreated === 'boolean'
        ? parsed.profileCreated
        : base.profileCreated,
    isCreatorVip: isVip,
    highestCampaignLevel:
      typeof parsed.highestCampaignLevel === 'number' && parsed.highestCampaignLevel >= 1
        ? parsed.highestCampaignLevel
        : base.highestCampaignLevel,
    selectedCampaignLevel:
      typeof parsed.selectedCampaignLevel === 'number' && parsed.selectedCampaignLevel >= 1
        ? parsed.selectedCampaignLevel
        : base.selectedCampaignLevel,
    ownedPets: Array.isArray(parsed.ownedPets) ? parsed.ownedPets : base.ownedPets,
    equippedPetUids: Array.isArray(parsed.equippedPetUids)
      ? parsed.equippedPetUids
      : base.equippedPetUids,
    ownedSkins: Array.isArray(parsed.ownedSkins)
      ? parsed.ownedSkins
      : base.ownedSkins,
    ownedShields: Array.isArray(parsed.ownedShields)
      ? parsed.ownedShields
      : base.ownedShields,
    equippedShieldId:
      typeof parsed.equippedShieldId === 'string'
        ? parsed.equippedShieldId
        : base.equippedShieldId,
    ownedDaggers: Array.isArray(parsed.ownedDaggers)
      ? parsed.ownedDaggers
      : base.ownedDaggers,
    equippedDaggerId:
      typeof parsed.equippedDaggerId === 'string'
        ? parsed.equippedDaggerId
        : base.equippedDaggerId,
    ownedWeapons: Array.isArray(parsed.ownedWeapons)
      ? parsed.ownedWeapons
      : Array.isArray(parsed.ownedDaggers)
      ? parsed.ownedDaggers
      : base.ownedWeapons,
    equippedWeaponId:
      typeof parsed.equippedWeaponId === 'string'
        ? parsed.equippedWeaponId
        : typeof parsed.equippedDaggerId === 'string'
        ? parsed.equippedDaggerId
        : base.equippedWeaponId,
    levelStars:
      parsed.levelStars && typeof parsed.levelStars === 'object'
        ? parsed.levelStars
        : base.levelStars,
    unlockedIslands: Array.isArray(parsed.unlockedIslands)
      ? parsed.unlockedIslands
      : base.unlockedIslands,
    openedChests: Array.isArray(parsed.openedChests)
      ? parsed.openedChests
      : base.openedChests,
    activeBoosters: Array.isArray(parsed.activeBoosters)
      ? parsed.activeBoosters
      : base.activeBoosters,
  };
  delete cleaned.accountPin;
  return cleaned;
}

export interface GameStateAdapter {
  load(): PlayerSaveData;
  save(data: PlayerSaveData): void;
  reset(): PlayerSaveData;
  loadAccounts(): PlayerSaveData[];
  saveAccounts(accounts: PlayerSaveData[]): void;
  submitIntent?(intent: ActionIntent): Promise<void>;
  createSyncEnvelope?(data: PlayerSaveData): NetworkSyncEnvelope;
  createTradeDraft?(
    data: PlayerSaveData,
    recipientId: string,
    petUids: string[],
    coins: number,
  ): TradeOfferPayload;
}

export class LocalStorageGameAdapter implements GameStateAdapter {
  load(): PlayerSaveData {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return createInitialSaveData();
      }
      const parsed = JSON.parse(raw) as Partial<PlayerSaveData>;
      return normalizePlayerSave(parsed);
    } catch {
      return createInitialSaveData();
    }
  }

  save(data: PlayerSaveData): void {
    try {
      const payload: PlayerSaveData & { accountPin?: unknown } = {
        ...data,
        schemaVersion: SAVE_SCHEMA_VERSION,
        updatedAt: Date.now(),
      };
      delete payload.accountPin;
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }

  loadAccounts(): PlayerSaveData[] {
    try {
      const raw = window.localStorage.getItem(ACCOUNTS_STORAGE_KEY);
      let list: PlayerSaveData[] = [];
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          list = parsed
            .map((item) => normalizePlayerSave(item as Partial<PlayerSaveData>))
            .filter((acc) => acc.profileCreated);
        }
      }
      if (list.length === 0) {
        const active = this.load();
        if (active.profileCreated) {
          list = [active];
          this.saveAccounts(list);
        }
      }
      return list.slice(0, MAX_PLAYER_ACCOUNTS);
    } catch {
      return [];
    }
  }

  saveAccounts(accounts: PlayerSaveData[]): void {
    try {
      const sanitized = accounts
        .filter((acc) => acc.profileCreated)
        .slice(0, MAX_PLAYER_ACCOUNTS)
        .map((acc) => {
          const item: PlayerSaveData & { accountPin?: unknown } = {
            ...acc,
            schemaVersion: SAVE_SCHEMA_VERSION,
          };
          delete item.accountPin;
          return item;
        });
      window.localStorage.setItem(
        ACCOUNTS_STORAGE_KEY,
        JSON.stringify(sanitized),
      );
    } catch {
      // Ignore storage quota errors gracefully
    }
  }

  reset(): PlayerSaveData {
    const fresh = createInitialSaveData();
    this.save(fresh);
    return fresh;
  }

  createSyncEnvelope(data: PlayerSaveData): NetworkSyncEnvelope {
    return {
      protocolVersion: 1,
      playerId: data.playerId,
      serverTimestamp: data.updatedAt,
      authoritativeStateHash: `${data.level}:${data.coins}:${data.gems}:${data.ownedPets.length}`,
      position: { ...data.position },
      equippedPetIds: data.equippedPetUids
        .map((uid) => data.ownedPets.find((p) => p.uid === uid)?.petId ?? '')
        .filter(Boolean),
      skinId: data.appearance.equippedSkinId,
    };
  }

  createTradeDraft(
    data: PlayerSaveData,
    recipientId: string,
    petUids: string[],
    coins: number,
  ): TradeOfferPayload {
    return {
      tradeId: `trade-draft-${Date.now()}`,
      fromPlayerId: data.playerId,
      toPlayerId: recipientId,
      offeredPetUids: petUids.filter((id) =>
        data.ownedPets.some((p) => p.uid === id),
      ),
      offeredCoins: Math.max(0, Math.min(coins, data.coins)),
      acceptedBySender: false,
      acceptedByRecipient: false,
    };
  }
}

export const gameStorage = new LocalStorageGameAdapter();
