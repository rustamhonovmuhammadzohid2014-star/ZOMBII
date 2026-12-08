import type { CharacterAppearance, ZombieSizeTier } from './types';

export type MultiplayerMode = 'duel' | 'coop';

export type GameInviteStatus =
  | 'pending'
  | 'accepted'
  | 'declined'
  | 'cancelled'
  | 'finished';

export interface GameInviteRecord {
  id: string;
  roomId: string;
  mode: MultiplayerMode;
  fromUid: string;
  fromName: string;
  fromIsVip: boolean;
  toUid: string;
  toName: string;
  status: GameInviteStatus;
  levelNumber: number;
}

export interface MultiplayerSession {
  inviteId?: string;
  roomId: string;
  mode: MultiplayerMode;
  levelNumber: number;
  myUid: string;
  peerUid: string;
  peerName: string;
  peerIsVip: boolean;
}

export interface RoomPlayerSnapshot {
  uid: string;
  displayName: string;
  isCreatorVip: boolean;
  slotIndex: 0 | 1;
  appearance: CharacterAppearance;
  weaponId: string;
  shieldId: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  grounded: boolean;
  vy: number;
  shieldBlocking: boolean;
  hp: number;
  maxHp: number;
  alive: boolean;
  kills: number;
  slashSeq: number;
}

export interface RoomZombieSnapshot {
  id: string;
  tier: ZombieSizeTier;
  isBoss: boolean;
  bossName?: string;
  scale: number;
  x: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  frozen: boolean;
  chilled: boolean;
  poisoned: boolean;
  windingUp: boolean;
  hitSeq: number;
}

export interface RoomFxEvent {
  seq: number;
  fromUid: string;
  kind: 'melee' | 'projectile' | 'ability' | 'hit' | 'zombie_slain';
  weaponId?: string;
  abilityId?: string;
  projectileKind?: 'arrow' | 'bullet' | 'boulder';
  x: number;
  y: number;
  z: number;
  dirX: number;
  dirZ: number;
  colorHex: number;
  splashRadius?: number;
  projectileSpeed?: number;
  scale?: number;
  targetUid?: string;
  damage?: number;
  blocked?: boolean;
  tier?: ZombieSizeTier;
  isBoss?: boolean;
  coinCount?: number;
  xpReward?: number;
}

export interface RoomSnapshotPayload {
  roomId: string;
  mode: MultiplayerMode;
  levelNumber: number;
  waveStage: 1 | 2 | 3;
  waveLabel: string;
  players: RoomPlayerSnapshot[];
  zombies: RoomZombieSnapshot[];
  ended: boolean;
  winnerUid: string | null;
  outcome: 'none' | 'duel_ko' | 'coop_victory' | 'coop_defeat' | 'peer_left';
  rematchReadyUids: string[];
}

export type ClientWsMessage =
  | {
      type: 'join';
      roomId: string;
      mode: MultiplayerMode;
      levelNumber: number;
      uid: string;
      displayName: string;
      isCreatorVip: boolean;
      appearance: CharacterAppearance;
      weaponId: string;
      shieldId: string;
      maxHp: number;
      shieldBlockReduction: number;
      damageMultiplier: number;
    }
  | {
      type: 'move';
      x: number;
      y: number;
      z: number;
      yaw: number;
      speed: number;
      grounded: boolean;
      vy: number;
      shieldBlocking: boolean;
      weaponId?: string;
    }
  | {
      type: 'attack';
      kind: 'melee' | 'projectile' | 'ability';
      weaponId: string;
      abilityId?: string;
      x: number;
      y: number;
      z: number;
      dirX: number;
      dirZ: number;
      dmg: number;
      range: number;
      splashRadius?: number;
      projectileKind?: 'arrow' | 'bullet' | 'boulder';
      projectileSpeed?: number;
      vy?: number;
      gravity?: number;
      colorHex: number;
      scale?: number;
      chillOnHit?: boolean;
      poisonOnHit?: boolean;
      freezeOnHit?: boolean;
      healSelfAmount?: number;
      lungeToX?: number;
      lungeToZ?: number;
    }
  | { type: 'rematch' }
  | { type: 'leave' };

export type ServerWsMessage =
  | {
      type: 'joined';
      slotIndex: 0 | 1;
      spawn: { x: number; y: number; z: number; yaw: number };
      snapshot: RoomSnapshotPayload;
    }
  | {
      type: 'snapshot';
      snapshot: RoomSnapshotPayload;
    }
  | {
      type: 'fx';
      event: RoomFxEvent;
    }
  | {
      type: 'error';
      message: string;
    };

export function getMultiplayerSpawnPoint(
  mode: MultiplayerMode,
  slotIndex: 0 | 1,
): { x: number; y: number; z: number; yaw: number } {
  if (mode === 'duel') {
    return slotIndex === 0
      ? { x: -15, y: 0, z: 0, yaw: Math.PI / 2 }
      : { x: 15, y: 0, z: 0, yaw: -Math.PI / 2 };
  }
  return slotIndex === 0
    ? { x: -3.4, y: 0, z: 10, yaw: Math.PI }
    : { x: 3.4, y: 0, z: 10, yaw: Math.PI };
}

export function canSendGameInvite(params: {
  myUid: string | null;
  targetUid: string;
  isAcceptedFriend: boolean;
  targetOnline: boolean;
}): { ok: boolean; reason?: string } {
  if (!params.myUid) {
    return { ok: false, reason: 'Avval Google akkaunt bilan kiring.' };
  }
  if (params.targetUid === params.myUid) {
    return { ok: false, reason: 'O‘zingizga taklif yuborib bo‘lmaydi.' };
  }
  if (!params.isAcceptedFriend) {
    return { ok: false, reason: 'Faqat tasdiqlangan do‘stga taklif yuboriladi.' };
  }
  if (!params.targetOnline) {
    return {
      ok: false,
      reason: 'O‘ynash uchun do‘stingiz ham Online bo‘lishi kerak.',
    };
  }
  return { ok: true };
}

export interface DuelHitInput {
  attackerX: number;
  attackerY: number;
  attackerZ: number;
  dirX: number;
  dirZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  range: number;
  coneMinDot: number;
  requireCone: boolean;
  rawDamage: number;
  targetBlocking: boolean;
  targetBlockReduction: number;
  targetHp: number;
  targetAlive: boolean;
}

export interface DuelHitResult {
  hit: boolean;
  finalDamage: number;
  blocked: boolean;
  nextHp: number;
  ko: boolean;
}

export function computeDuelHitResult(input: DuelHitInput): DuelHitResult {
  if (!input.targetAlive || input.targetHp <= 0) {
    return { hit: false, finalDamage: 0, blocked: false, nextHp: 0, ko: false };
  }
  const dx = input.targetX - input.attackerX;
  const dy = Math.abs(input.targetY - input.attackerY);
  const dz = input.targetZ - input.attackerZ;
  const dist = Math.hypot(dx, dz);

  if (dy > 3.0 || dist > input.range) {
    return {
      hit: false,
      finalDamage: 0,
      blocked: false,
      nextHp: input.targetHp,
      ko: false,
    };
  }

  if (input.requireCone && dist > 2.2) {
    const dirLen = Math.hypot(input.dirX, input.dirZ) || 1;
    const dot =
      (dx * (input.dirX / dirLen) + dz * (input.dirZ / dirLen)) /
      Math.max(0.01, dist);
    if (dot < input.coneMinDot) {
      return {
        hit: false,
        finalDamage: 0,
        blocked: false,
        nextHp: input.targetHp,
        ko: false,
      };
    }
  }

  const reduction = input.targetBlocking
    ? Math.max(0, Math.min(0.85, input.targetBlockReduction))
    : 0;
  const finalDamage = Math.max(1, Math.round(input.rawDamage * (1 - reduction)));
  const nextHp = Math.max(0, Math.round(input.targetHp - finalDamage));

  return {
    hit: true,
    finalDamage,
    blocked: input.targetBlocking && reduction > 0,
    nextHp,
    ko: nextHp <= 0,
  };
}

export function pickNearestAlivePlayer<
  T extends { uid: string; x: number; y: number; z: number; alive: boolean },
>(zx: number, zz: number, players: T[]): T | null {
  let best: T | null = null;
  let bestDist = Infinity;
  for (const p of players) {
    if (!p.alive) continue;
    // Ignore players perched high on secret roofs outside the plaza combat floor
    if (p.y >= 4.2) continue;
    const d = Math.hypot(p.x - zx, p.z - zz);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  if (best) return best;
  for (const p of players) {
    if (!p.alive) continue;
    const d = Math.hypot(p.x - zx, p.z - zz);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

export function areAllPlayersDefeated(
  players: ReadonlyArray<{ alive: boolean; hp: number }>,
): boolean {
  if (players.length === 0) return false;
  return players.every((p) => !p.alive || p.hp <= 0);
}
