import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocket, WebSocketServer } from 'ws';
import {
  areAllPlayersDefeated,
  computeDuelHitResult,
  getMultiplayerSpawnPoint,
  pickNearestAlivePlayer,
  type ClientWsMessage,
  type MultiplayerMode,
  type RoomFxEvent,
  type RoomPlayerSnapshot,
  type RoomSnapshotPayload,
  type RoomZombieSnapshot,
  type ServerWsMessage,
} from './src/game/multiplayer.ts';
import type { CharacterAppearance, ZombieSizeTier } from './src/game/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface ServerPlayer extends RoomPlayerSnapshot {
  ws: WebSocket;
  shieldBlockReduction: number;
  damageMultiplier: number;
  lastHurtAtMs: number;
}

interface ServerZombie extends RoomZombieSnapshot {
  attackDamage: number;
  speed: number;
  vx: number;
  vz: number;
  freezeTimer: number;
  chillTimer: number;
  poisonTimer: number;
  poisonTickTimer: number;
  windupTimer: number;
  attackCooldown: number;
}

interface ServerProjectile {
  fromUid: string;
  kind: 'arrow' | 'bullet' | 'boulder';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  damage: number;
  splashRadius: number;
  colorHex: number;
  life: number;
  chillOnHit: boolean;
}

interface GameRoom {
  roomId: string;
  mode: MultiplayerMode;
  levelNumber: number;
  waveStage: 1 | 2 | 3;
  waveLabel: string;
  waveTransitionTimer: number;
  players: Map<string, ServerPlayer>;
  zombies: ServerZombie[];
  projectiles: ServerProjectile[];
  ended: boolean;
  winnerUid: string | null;
  outcome: RoomSnapshotPayload['outcome'];
  rematchReadyUids: Set<string>;
  fxSeq: number;
  hitSeq: number;
}

const TIER_STATS: Record<
  ZombieSizeTier,
  { scale: number; maxHp: number; speed: number; dmg: number; xp: number; label: string }
> = {
  small: { scale: 0.74, maxHp: 38, speed: 5.1, dmg: 7, xp: 18, label: 'Crypt Crawler' },
  medium: { scale: 1.0, maxHp: 72, speed: 3.9, dmg: 12, xp: 34, label: 'Rotten Walker' },
  large: { scale: 1.46, maxHp: 145, speed: 3.2, dmg: 19, xp: 60, label: 'Plague Brute' },
  giant: { scale: 2.15, maxHp: 320, speed: 2.7, dmg: 28, xp: 130, label: 'Dread Boss' },
};

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function buildCoopWaveZombies(
  levelNumber: number,
  stage: 1 | 2 | 3,
): ServerZombie[] {
  const lv = Math.max(1, Math.floor(levelNumber));
  const hpMult = 1 + (lv - 1) * 0.24;
  const dmgMult = 1 + (lv - 1) * 0.11;
  const isMajorBoss = lv % 5 === 0;
  const bossHp = Math.round(320 * Math.pow(1.13, lv - 1) * (isMajorBoss ? 1.3 : 1));
  const bossDmg = Math.round(22 + (lv - 1) * 2.4 + (isMajorBoss ? 6 : 0));
  const bossScale = Number(Math.min(3.15, 2.05 + ((lv - 1) % 5) * 0.14 + (isMajorBoss ? 0.22 : 0)).toFixed(2));

  let tiers: { tier: ZombieSizeTier; isBoss: boolean }[];
  if (stage === 3) {
    tiers = [{ tier: 'giant', isBoss: true }];
  } else {
    const count = Math.min(10, 5 + Math.floor((lv - 1) / 6) + (stage === 2 ? 1 : 0));
    tiers = Array.from({ length: count }, (_, idx) => {
      let tier: ZombieSizeTier = 'medium';
      if (lv === 1) {
        tier = stage === 1 ? (idx < 3 ? 'small' : 'medium') : idx === count - 1 ? 'large' : idx === 0 ? 'small' : 'medium';
      } else if (idx % 3 === 2 || (stage === 2 && idx === count - 1)) {
        tier = 'large';
      } else if (lv < 8 && idx % 2 === 0) {
        tier = 'small';
      }
      return { tier, isBoss: false };
    });
  }

  return tiers.map((entry, idx) => {
    const cfg = TIER_STATS[entry.tier];
    const scale = entry.isBoss ? bossScale : cfg.scale;
    const maxHp = entry.isBoss ? Math.round(bossHp * 1.35) : Math.round(cfg.maxHp * hpMult * 1.25);
    const attackDamage = entry.isBoss ? bossDmg : Math.round(cfg.dmg * dmgMult);
    const angle = entry.isBoss ? -Math.PI / 2 : (idx / Math.max(1, tiers.length)) * Math.PI * 2 + 0.35;
    const r = entry.isBoss ? 22 : 18 + (idx % 3) * 2.5;
    const x = clamp(entry.isBoss ? 0 : Math.cos(angle) * r, -26, 26);
    const z = clamp(entry.isBoss ? -22 : Math.sin(angle) * r, -26, 26);
    return {
      id: `coop_w${stage}_${idx}`,
      tier: entry.tier,
      isBoss: entry.isBoss,
      bossName: entry.isBoss ? `Co-op Boss Lv.${lv}` : undefined,
      scale,
      x,
      z,
      yaw: 0,
      hp: maxHp,
      maxHp,
      alive: true,
      frozen: false,
      chilled: false,
      poisoned: false,
      windingUp: false,
      hitSeq: 0,
      attackDamage,
      speed: cfg.speed,
      vx: 0,
      vz: 0,
      freezeTimer: 0,
      chillTimer: 0,
      poisonTimer: 0,
      poisonTickTimer: 0,
      windupTimer: 0,
      attackCooldown: 0.4,
    };
  });
}

function serializeRoomSnapshot(room: GameRoom): RoomSnapshotPayload {
  const players: RoomPlayerSnapshot[] = Array.from(room.players.values()).map(
    (p) => ({
      uid: p.uid,
      displayName: p.displayName,
      isCreatorVip: p.isCreatorVip,
      slotIndex: p.slotIndex,
      appearance: p.appearance,
      weaponId: p.weaponId,
      shieldId: p.shieldId,
      x: Number(p.x.toFixed(3)),
      y: Number(p.y.toFixed(3)),
      z: Number(p.z.toFixed(3)),
      yaw: Number(p.yaw.toFixed(3)),
      speed: Number(p.speed.toFixed(2)),
      grounded: p.grounded,
      vy: Number(p.vy.toFixed(2)),
      shieldBlocking: p.shieldBlocking,
      hp: Math.round(p.hp),
      maxHp: Math.round(p.maxHp),
      alive: p.alive,
      kills: p.kills,
      slashSeq: p.slashSeq,
    }),
  );

  const zombies: RoomZombieSnapshot[] =
    room.mode === 'duel'
      ? []
      : room.zombies.map((z) => ({
          id: z.id,
          tier: z.tier,
          isBoss: z.isBoss,
          bossName: z.bossName,
          scale: z.scale,
          x: Number(z.x.toFixed(3)),
          z: Number(z.z.toFixed(3)),
          yaw: Number(z.yaw.toFixed(3)),
          hp: Math.round(z.hp),
          maxHp: Math.round(z.maxHp),
          alive: z.alive,
          frozen: z.freezeTimer > 0,
          chilled: z.chillTimer > 0,
          poisoned: z.poisonTimer > 0,
          windingUp: z.windupTimer > 0,
          hitSeq: z.hitSeq,
        }));

  return {
    roomId: room.roomId,
    mode: room.mode,
    levelNumber: room.levelNumber,
    waveStage: room.waveStage,
    waveLabel: room.mode === 'duel' ? '1 vs 1 DUEL' : room.waveLabel,
    players,
    zombies,
    ended: room.ended,
    winnerUid: room.winnerUid,
    outcome: room.outcome,
    rematchReadyUids: Array.from(room.rematchReadyUids),
  };
}

function sendJson(ws: WebSocket, payload: ServerWsMessage) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastRoom(room: GameRoom, payload: ServerWsMessage) {
  const serialized = JSON.stringify(payload);
  for (const p of room.players.values()) {
    if (p.ws.readyState === WebSocket.OPEN) {
      p.ws.send(serialized);
    }
  }
}

function emitFx(room: GameRoom, fx: Omit<RoomFxEvent, 'seq'>) {
  room.fxSeq += 1;
  broadcastRoom(room, {
    type: 'fx',
    event: {
      ...fx,
      seq: room.fxSeq,
    },
  });
}

function damageCoopZombie(
  room: GameRoom,
  z: ServerZombie,
  attackerUid: string,
  dmg: number,
  knockX: number,
  knockZ: number,
  chillOnHit?: boolean,
  poisonOnHit?: boolean,
  freezeOnHit?: boolean,
) {
  if (!z.alive || room.mode !== 'coop' || room.ended) return;
  z.hp = Math.max(0, z.hp - Math.max(1, Math.round(dmg)));
  z.hitSeq += 1;
  z.vx += knockX * (z.isBoss ? 2.5 : 5.5);
  z.vz += knockZ * (z.isBoss ? 2.5 : 5.5);
  if (chillOnHit) z.chillTimer = Math.max(z.chillTimer, 3.0);
  if (poisonOnHit) {
    z.poisonTimer = Math.max(z.poisonTimer, 3.2);
    z.poisonTickTimer = 0.5;
  }
  if (freezeOnHit) {
    z.freezeTimer = Math.max(z.freezeTimer, 3.0);
    z.windupTimer = 0;
  }

  if (z.hp <= 0) {
    z.alive = false;
    const killer = room.players.get(attackerUid);
    if (killer) {
      killer.kills += 1;
    }
    const cfg = TIER_STATS[z.tier];
    emitFx(room, {
      fromUid: attackerUid,
      kind: 'zombie_slain',
      x: z.x,
      y: 0.7,
      z: z.z,
      dirX: 0,
      dirZ: 1,
      colorHex: z.isBoss ? 0xfacc15 : 0x38bdf8,
      tier: z.tier,
      isBoss: z.isBoss,
      coinCount: z.isBoss ? 10 : 1,
      xpReward: z.isBoss ? cfg.xp * 2 : cfg.xp,
    });
  }
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });
  const rooms = new Map<string, GameRoom>();

  function resetRoomRound(room: GameRoom) {
    room.ended = false;
    room.winnerUid = null;
    room.outcome = 'none';
    room.projectiles = [];
    room.rematchReadyUids.clear();
    room.waveStage = 1;
    room.waveTransitionTimer = 0;
    for (const p of room.players.values()) {
      const spawn = getMultiplayerSpawnPoint(room.mode, p.slotIndex);
      p.x = spawn.x;
      p.y = spawn.y;
      p.z = spawn.z;
      p.yaw = spawn.yaw;
      p.hp = p.maxHp;
      p.alive = true;
      p.shieldBlocking = false;
      p.kills = 0;
    }
    if (room.mode === 'duel') {
      room.zombies = [];
      room.waveLabel = '1 vs 1 DUEL';
    } else {
      room.zombies = buildCoopWaveZombies(room.levelNumber, 1);
      room.waveLabel = 'Co-op · 1-Mashq';
    }
  }

  server.on('upgrade', (request, socket, head) => {
    const reqUrl = request.url || '';
    const pathname = reqUrl.split('?')[0];
    if (pathname !== '/ws/multiplayer') {
      return;
    }
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  });

  wss.on('connection', (ws: WebSocket) => {
    let joinedRoomId: string | null = null;
    let joinedUid: string | null = null;

    const cleanupPlayer = () => {
      if (!joinedRoomId || !joinedUid) return;
      const room = rooms.get(joinedRoomId);
      if (!room) return;
      const leaving = room.players.get(joinedUid);
      if (leaving && leaving.ws === ws) {
        room.players.delete(joinedUid);
        if (room.players.size === 0) {
          rooms.delete(joinedRoomId);
        } else {
          if (!room.ended) {
            const survivor = Array.from(room.players.values())[0];
            room.ended = true;
            room.outcome = 'peer_left';
            room.winnerUid = survivor ? survivor.uid : null;
          }
          broadcastRoom(room, {
            type: 'snapshot',
            snapshot: serializeRoomSnapshot(room),
          });
        }
      }
      joinedRoomId = null;
      joinedUid = null;
    };

    ws.on('message', (raw) => {
      let msg: ClientWsMessage;
      try {
        msg = JSON.parse(raw.toString()) as ClientWsMessage;
      } catch {
        return;
      }

      if (msg.type === 'join') {
        const cleanRoomId = String(msg.roomId || '').slice(0, 128);
        const cleanUid = String(msg.uid || '').slice(0, 128);
        if (!cleanRoomId || !cleanUid) {
          sendJson(ws, { type: 'error', message: 'Noto‘g‘ri xona ID.' });
          return;
        }

        let room = rooms.get(cleanRoomId);
        if (!room) {
          const mode: MultiplayerMode = msg.mode === 'coop' ? 'coop' : 'duel';
          const levelNumber = clamp(Math.floor(msg.levelNumber || 1), 1, 999);
          room = {
            roomId: cleanRoomId,
            mode,
            levelNumber,
            waveStage: 1,
            waveLabel: mode === 'duel' ? '1 vs 1 DUEL' : 'Co-op · 1-Mashq',
            waveTransitionTimer: 0,
            players: new Map(),
            zombies: mode === 'coop' ? buildCoopWaveZombies(levelNumber, 1) : [],
            projectiles: [],
            ended: false,
            winnerUid: null,
            outcome: 'none',
            rematchReadyUids: new Set(),
            fxSeq: 0,
            hitSeq: 0,
          };
          rooms.set(cleanRoomId, room);
        }

        const existing = room.players.get(cleanUid);
        let slotIndex: 0 | 1 = 0;
        if (existing) {
          slotIndex = existing.slotIndex;
        } else {
          if (room.players.size >= 2) {
            sendJson(ws, { type: 'error', message: 'Xona to‘la (maksimal 2 o‘yinchi).' });
            return;
          }
          const takenSlots = new Set(Array.from(room.players.values()).map((p) => p.slotIndex));
          slotIndex = takenSlots.has(0) ? 1 : 0;
        }

        const spawn = getMultiplayerSpawnPoint(room.mode, slotIndex);
        const maxHp = Math.max(50, Math.min(500000, Math.round(msg.maxHp || 120)));
        const player: ServerPlayer = {
          ws,
          uid: cleanUid,
          displayName: String(msg.displayName || 'Player').slice(0, 24),
          isCreatorVip: Boolean(msg.isCreatorVip),
          slotIndex,
          appearance: msg.appearance,
          weaponId: String(msg.weaponId || '').slice(0, 64),
          shieldId: String(msg.shieldId || '').slice(0, 64),
          x: existing ? existing.x : spawn.x,
          y: existing ? existing.y : spawn.y,
          z: existing ? existing.z : spawn.z,
          yaw: existing ? existing.yaw : spawn.yaw,
          speed: 0,
          grounded: true,
          vy: 0,
          shieldBlocking: false,
          hp: existing ? existing.hp : maxHp,
          maxHp,
          alive: existing ? existing.alive : true,
          kills: existing ? existing.kills : 0,
          slashSeq: existing ? existing.slashSeq : 0,
          shieldBlockReduction: clamp(Number(msg.shieldBlockReduction || 0), 0, 0.85),
          damageMultiplier: clamp(Number(msg.damageMultiplier || 1), 1, 50),
          lastHurtAtMs: Date.now(),
        };

        room.players.set(cleanUid, player);
        joinedRoomId = cleanRoomId;
        joinedUid = cleanUid;

        const snapshot = serializeRoomSnapshot(room);
        sendJson(ws, {
          type: 'joined',
          slotIndex,
          spawn,
          snapshot,
        });
        broadcastRoom(room, { type: 'snapshot', snapshot });
        return;
      }

      if (!joinedRoomId || !joinedUid) return;
      const room = rooms.get(joinedRoomId);
      const actor = room?.players.get(joinedUid);
      if (!room || !actor) return;

      if (msg.type === 'move') {
        if (!actor.alive || room.ended) return;
        actor.x = clamp(Number(msg.x) || 0, -92, 92);
        actor.y = clamp(Number(msg.y) || 0, -5, 30);
        actor.z = clamp(Number(msg.z) || 0, -92, 92);
        actor.yaw = Number(msg.yaw) || 0;
        actor.speed = clamp(Number(msg.speed) || 0, 0, 35);
        actor.grounded = Boolean(msg.grounded);
        actor.vy = Number(msg.vy) || 0;
        actor.shieldBlocking = Boolean(msg.shieldBlocking);
        if (typeof msg.weaponId === 'string') {
          actor.weaponId = msg.weaponId.slice(0, 64);
        }
        return;
      }

      if (msg.type === 'attack') {
        if (!actor.alive || room.ended) return;
        actor.slashSeq += 1;

        if (typeof msg.lungeToX === 'number' && typeof msg.lungeToZ === 'number') {
          actor.x = clamp(msg.lungeToX, -92, 92);
          actor.z = clamp(msg.lungeToZ, -92, 92);
        }

        if (msg.healSelfAmount && msg.healSelfAmount > 0) {
          actor.hp = Math.min(actor.maxHp, actor.hp + Math.round(msg.healSelfAmount));
        }

        const dirLen = Math.hypot(msg.dirX, msg.dirZ) || 1;
        const dirX = msg.dirX / dirLen;
        const dirZ = msg.dirZ / dirLen;

        emitFx(room, {
          fromUid: actor.uid,
          kind: msg.kind,
          weaponId: msg.weaponId,
          abilityId: msg.abilityId,
          projectileKind: msg.projectileKind,
          x: msg.x,
          y: msg.y,
          z: msg.z,
          dirX,
          dirZ,
          colorHex: msg.colorHex,
          splashRadius: msg.splashRadius,
          projectileSpeed: msg.projectileSpeed,
          scale: msg.scale,
        });

        if (msg.kind === 'projectile') {
          room.projectiles.push({
            fromUid: actor.uid,
            kind: msg.projectileKind ?? 'bullet',
            x: msg.x,
            y: msg.y,
            z: msg.z,
            vx: dirX * (msg.projectileSpeed ?? 42),
            vy: msg.vy ?? 0,
            vz: dirZ * (msg.projectileSpeed ?? 42),
            gravity: msg.gravity ?? 0,
            damage: Math.max(1, Math.round(msg.dmg || 20)),
            splashRadius: Math.max(0, Number(msg.splashRadius || 0)),
            colorHex: msg.colorHex || 0xfacc15,
            life: msg.projectileKind === 'boulder' ? 1.5 : 1.0,
            chillOnHit: Boolean(msg.chillOnHit),
          });
          return;
        }

        // Melee or AoE Ability
        if (room.mode === 'duel') {
          const isAbility = msg.kind === 'ability';
          for (const target of room.players.values()) {
            if (target.uid === actor.uid) continue;
            const res = computeDuelHitResult({
              attackerX: actor.x,
              attackerY: actor.y,
              attackerZ: actor.z,
              dirX,
              dirZ,
              targetX: target.x,
              targetY: target.y,
              targetZ: target.z,
              range: Math.max(2.5, msg.range || 3.4) + 0.65,
              coneMinDot: 0.05,
              requireCone: !isAbility,
              rawDamage: Math.max(1, Math.round(msg.dmg || 22)),
              targetBlocking: target.shieldBlocking,
              targetBlockReduction: target.shieldBlockReduction,
              targetHp: target.hp,
              targetAlive: target.alive,
            });
            if (res.hit) {
              target.hp = res.nextHp;
              target.lastHurtAtMs = Date.now();
              emitFx(room, {
                fromUid: actor.uid,
                kind: 'hit',
                targetUid: target.uid,
                x: target.x,
                y: target.y + 1.2,
                z: target.z,
                dirX,
                dirZ,
                colorHex: res.blocked ? 0x38bdf8 : 0xef4444,
                damage: res.finalDamage,
                blocked: res.blocked,
              });
              if (res.ko) {
                target.alive = false;
                actor.kills += 1;
                room.ended = true;
                room.winnerUid = actor.uid;
                room.outcome = 'duel_ko';
              }
            }
          }
          broadcastRoom(room, { type: 'snapshot', snapshot: serializeRoomSnapshot(room) });
        } else {
          // Co-op melee / ability against server zombies
          const isAbility = msg.kind === 'ability';
          const range = Math.max(2.6, msg.range || 3.4);
          for (const z of room.zombies) {
            if (!z.alive) continue;
            const dx = z.x - actor.x;
            const dz = z.z - actor.z;
            const dist = Math.hypot(dx, dz);
            if (dist <= range + z.scale * 0.6) {
              const invD = dist > 0.01 ? 1 / dist : 1;
              const dot = dist > 0.05 ? (dx * dirX + dz * dirZ) * invD : 1;
              if (isAbility || dot > 0.08 || dist < 2.3) {
                damageCoopZombie(
                  room,
                  z,
                  actor.uid,
                  msg.dmg,
                  dx * invD,
                  dz * invD,
                  msg.chillOnHit,
                  msg.poisonOnHit,
                  msg.freezeOnHit,
                );
              }
            }
          }
        }
        return;
      }

      if (msg.type === 'rematch') {
        room.rematchReadyUids.add(actor.uid);
        if (room.rematchReadyUids.size >= room.players.size) {
          resetRoomRound(room);
        }
        broadcastRoom(room, {
          type: 'snapshot',
          snapshot: serializeRoomSnapshot(room),
        });
        return;
      }

      if (msg.type === 'leave') {
        cleanupPlayer();
      }
    });

    ws.on('close', cleanupPlayer);
    ws.on('error', cleanupPlayer);
  });

  // Authoritative 20 Hz Simulation Tick for Active Rooms
  const TICK_DT = 0.05;
  setInterval(() => {
    const nowMs = Date.now();
    for (const room of rooms.values()) {
      if (room.players.size === 0 || room.ended) continue;

      const playerList = Array.from(room.players.values());

      // Passive HP regeneration after 4.5s out of combat (matches solo feel in long Co-op/Duel)
      for (const p of playerList) {
        if (p.alive && p.hp < p.maxHp && nowMs - p.lastHurtAtMs > 4500) {
          p.hp = Math.min(p.maxHp, p.hp + Math.max(4.5, p.maxHp * 0.03) * TICK_DT);
        }
      }

      // Step authoritative projectiles (Duel PvP & Co-op Zombies)
      for (let i = room.projectiles.length - 1; i >= 0; i--) {
        const pr = room.projectiles[i];
        pr.life -= TICK_DT;
        if (pr.gravity > 0) pr.vy -= pr.gravity * TICK_DT;
        pr.x += pr.vx * TICK_DT;
        pr.y += pr.vy * TICK_DT;
        pr.z += pr.vz * TICK_DT;

        let removeProj = pr.life <= 0 || pr.y <= 0.25;
        const speedLen = Math.max(0.01, Math.hypot(pr.vx, pr.vz));
        const normX = pr.vx / speedLen;
        const normZ = pr.vz / speedLen;

        if (room.mode === 'duel') {
          for (const target of playerList) {
            if (target.uid === pr.fromUid || !target.alive) continue;
            const hitRadius = (pr.kind === 'boulder' ? 1.15 : 0.95) + (pr.splashRadius > 0 && pr.y <= 0.35 ? pr.splashRadius : 0);
            const dist = Math.hypot(target.x - pr.x, target.z - pr.z);
            const hitDirect = dist <= 1.0 && Math.abs(target.y + 1.1 - pr.y) <= 2.2;
            const hitSplash = pr.splashRadius > 0 && pr.y <= 0.35 && dist <= pr.splashRadius + 0.8;
            if (hitDirect || hitSplash || (pr.splashRadius > 0 && dist <= hitRadius && pr.y <= 1.8)) {
              const res = computeDuelHitResult({
                attackerX: pr.x,
                attackerY: pr.y,
                attackerZ: pr.z,
                dirX: normX,
                dirZ: normZ,
                targetX: target.x,
                targetY: target.y,
                targetZ: target.z,
                range: Math.max(2.0, pr.splashRadius + 1.5),
                coneMinDot: -1,
                requireCone: false,
                rawDamage: pr.damage,
                targetBlocking: target.shieldBlocking,
                targetBlockReduction: target.shieldBlockReduction,
                targetHp: target.hp,
                targetAlive: target.alive,
              });
              if (res.hit) {
                target.hp = res.nextHp;
                target.lastHurtAtMs = nowMs;
                emitFx(room, {
                  fromUid: pr.fromUid,
                  kind: 'hit',
                  targetUid: target.uid,
                  x: target.x,
                  y: target.y + 1.2,
                  z: target.z,
                  dirX: normX,
                  dirZ: normZ,
                  colorHex: res.blocked ? 0x38bdf8 : pr.colorHex,
                  damage: res.finalDamage,
                  blocked: res.blocked,
                });
                if (res.ko) {
                  target.alive = false;
                  const attacker = room.players.get(pr.fromUid);
                  if (attacker) attacker.kills += 1;
                  room.ended = true;
                  room.winnerUid = pr.fromUid;
                  room.outcome = 'duel_ko';
                }
              }
              removeProj = true;
              break;
            }
          }
        } else {
          // Co-op projectiles vs zombies
          let hitZombie: ServerZombie | null = null;
          for (const z of room.zombies) {
            if (!z.alive) continue;
            const hitR = (pr.kind === 'boulder' ? 0.95 : 0.8) + z.scale * 0.6;
            if (Math.hypot(z.x - pr.x, z.z - pr.z) <= hitR) {
              hitZombie = z;
              break;
            }
          }
          if (hitZombie || (pr.y <= 0.25 && pr.splashRadius > 0)) {
            if (pr.splashRadius > 0) {
              for (const z of room.zombies) {
                if (!z.alive) continue;
                const dx = z.x - pr.x;
                const dz = z.z - pr.z;
                const d = Math.hypot(dx, dz);
                if (d <= pr.splashRadius + z.scale * 0.55) {
                  const invD = d > 0.01 ? 1 / d : 1;
                  damageCoopZombie(room, z, pr.fromUid, pr.damage, dx * invD, dz * invD, pr.chillOnHit);
                }
              }
            } else if (hitZombie) {
              damageCoopZombie(room, hitZombie, pr.fromUid, pr.damage, normX, normZ, pr.chillOnHit);
            }
            removeProj = true;
          }
        }

        if (removeProj) {
          room.projectiles.splice(i, 1);
        }
      }

      // Co-op Wave AI & Stage Progression
      if (room.mode === 'coop' && !room.ended) {
        let aliveZombies = 0;
        for (const z of room.zombies) {
          if (!z.alive) continue;
          aliveZombies++;
          z.chillTimer = Math.max(0, z.chillTimer - TICK_DT);

          if (z.poisonTimer > 0) {
            z.poisonTimer = Math.max(0, z.poisonTimer - TICK_DT);
            z.poisonTickTimer -= TICK_DT;
            if (z.poisonTickTimer <= 0) {
              z.poisonTickTimer = 0.6;
              damageCoopZombie(room, z, playerList[0]?.uid ?? 'coop', 14, 0, 0);
              if (!z.alive) continue;
            }
          }

          if (Math.hypot(z.vx, z.vz) > 0.08) {
            z.x += z.vx * TICK_DT;
            z.z += z.vz * TICK_DT;
            const decay = Math.exp(-8 * TICK_DT);
            z.vx *= decay;
            z.vz *= decay;
          }

          if (z.freezeTimer > 0) {
            z.freezeTimer = Math.max(0, z.freezeTimer - TICK_DT);
          } else {
            z.attackCooldown = Math.max(0, z.attackCooldown - TICK_DT);
            const target = pickNearestAlivePlayer(z.x, z.z, playerList);
            if (target) {
              const dx = target.x - z.x;
              const dz = target.z - z.z;
              const dist = Math.hypot(dx, dz);
              const reach = 1.65 + z.scale * 0.55;
              const targetOnRoof = target.y >= 4.2 || target.z < -28.8 || target.x > 28.8;

              if (z.windupTimer > 0) {
                z.windupTimer -= TICK_DT;
                if (z.windupTimer <= 0) {
                  z.attackCooldown = 1.25;
                  if (!targetOnRoof && target.alive && dist <= reach + 0.85) {
                    const reduction = target.shieldBlocking ? target.shieldBlockReduction : 0;
                    const finalDmg = Math.max(1, Math.round(z.attackDamage * (1 - reduction)));
                    target.hp = Math.max(0, target.hp - finalDmg);
                    target.lastHurtAtMs = nowMs;
                    emitFx(room, {
                      fromUid: z.id,
                      kind: 'hit',
                      targetUid: target.uid,
                      x: target.x,
                      y: target.y + 1.2,
                      z: target.z,
                      dirX: 0,
                      dirZ: 1,
                      colorHex: target.shieldBlocking ? 0x38bdf8 : 0xef4444,
                      damage: finalDmg,
                      blocked: target.shieldBlocking && reduction > 0,
                    });
                    if (target.hp <= 0) {
                      target.alive = false;
                    }
                  }
                }
              } else if (!targetOnRoof && dist <= reach && z.attackCooldown <= 0) {
                z.windupTimer = 0.44;
              } else if (dist > 0.4) {
                const spd = z.speed * (z.chillTimer > 0 ? 0.55 : 1);
                z.x += (dx / dist) * spd * TICK_DT;
                z.z += (dz / dist) * spd * TICK_DT;
                z.yaw = Math.atan2(dx, dz);
              }
            }
          }

          const margin = 1.2 * z.scale;
          z.x = clamp(z.x, -27.2 + margin, 27.2 - margin);
          z.z = clamp(z.z, -27.2 + margin, 27.2 - margin);
        }

        if (areAllPlayersDefeated(playerList)) {
          room.ended = true;
          room.outcome = 'coop_defeat';
          room.winnerUid = null;
        } else if (aliveZombies === 0) {
          if (room.waveStage === 1 || room.waveStage === 2) {
            if (room.waveTransitionTimer <= 0) {
              room.waveTransitionTimer = 1.3;
            } else {
              room.waveTransitionTimer = Math.max(0, room.waveTransitionTimer - TICK_DT);
              if (room.waveTransitionTimer === 0) {
                room.waveStage = (room.waveStage + 1) as 2 | 3;
                room.waveLabel = room.waveStage === 2 ? 'Co-op · 2-Mashq' : 'Co-op · 3-Bosqich: BOSS';
                room.zombies = buildCoopWaveZombies(room.levelNumber, room.waveStage);
              }
            }
          } else if (room.waveStage === 3) {
            room.ended = true;
            room.outcome = 'coop_victory';
            room.winnerUid = playerList[0]?.uid ?? null;
          }
        }
      }

      broadcastRoom(room, {
        type: 'snapshot',
        snapshot: serializeRoomSnapshot(room),
      });
    }
  }, 50);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  server.listen(port, '0.0.0.0', () => {
    console.log(`BLOCKVERSE server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start BLOCKVERSE server:', err);
  process.exit(1);
});
