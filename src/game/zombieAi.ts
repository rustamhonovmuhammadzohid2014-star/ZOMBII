import type { ZombieSizeTier } from './types';

export interface ZombieAiInput {
  zombieId: string;
  index: number;
  x: number;
  z: number;
  scale: number;
  tier: ZombieSizeTier;
  policy: 'sprinter' | 'stalker' | 'charger' | 'boss';
  baseSpeed: number;
  chilled: boolean;
  charging: boolean;
  playerX: number;
  playerZ: number;
  playerVx: number;
  playerVz: number;
  elapsed: number;
  activeSpikes: ReadonlyArray<{ x: number; z: number }>;
  obstacles: ReadonlyArray<{ x: number; z: number; radius: number }>;
  peers: ReadonlyArray<{ id: string; x: number; z: number; scale: number }>;
}

export interface ZombieAiStepResult {
  vx: number;
  vz: number;
  yaw: number;
  speed: number;
}

/**
 * Pure tactical zombie steering:
 * 1. Velocity-lead target prediction for stalkers, chargers, and bosses.
 * 2. Alternating flanking angles so packs encircle instead of single-file conga lining.
 * 3. Active spike-trap repulsion + tangential skirt steering so smart zombies dodge spikes.
 * 4. Obstacle tangential avoidance around courtyard pillars/fountain/buildings.
 * 5. Boids neighbor separation so hordes spread cleanly around the player.
 */
export function computeSmartZombieStep(input: ZombieAiInput): ZombieAiStepResult {
  const clampedPlayerX = Math.max(-26.8, Math.min(26.8, input.playerX));
  const clampedPlayerZ = Math.max(-26.8, Math.min(26.8, input.playerZ));

  const toPlayerX = clampedPlayerX - input.x;
  const toPlayerZ = clampedPlayerZ - input.z;
  const distToPlayer = Math.hypot(toPlayerX, toPlayerZ);

  // Target-lead prediction
  const leadSec =
    input.policy === 'boss'
      ? 0.42
      : input.policy === 'charger'
      ? 0.34
      : input.policy === 'stalker'
      ? 0.24
      : 0.14;
  const leadCap = Math.min(3.5, distToPlayer * 0.45);
  const rawLeadX = input.playerVx * leadSec;
  const rawLeadZ = input.playerVz * leadSec;
  const leadMag = Math.hypot(rawLeadX, rawLeadZ);
  const leadScale = leadMag > leadCap && leadMag > 0.01 ? leadCap / leadMag : 1;

  const targetX = Math.max(-26.8, Math.min(26.8, clampedPlayerX + rawLeadX * leadScale));
  const targetZ = Math.max(-26.8, Math.min(26.8, clampedPlayerZ + rawLeadZ * leadScale));

  const dx = targetX - input.x;
  const dz = targetZ - input.z;
  const dist = Math.hypot(dx, dz);
  const dirX = dist > 0.01 ? dx / dist : 0;
  const dirZ = dist > 0.01 ? dz / dist : 1;

  // Role-based flanking when approaching (> 3.2m away)
  let flankAngle = 0;
  if (dist > 3.2) {
    const sign = input.index % 2 === 0 ? 1 : -1;
    if (input.policy === 'sprinter') {
      flankAngle = sign * 0.62;
    } else if (input.policy === 'stalker') {
      flankAngle = Math.sin(input.elapsed * 1.4 + input.index * 1.1) * 0.42;
    } else if (input.policy === 'boss') {
      flankAngle = Math.sin(input.elapsed * 0.9 + input.index) * 0.24;
    }
  }

  const cosF = Math.cos(flankAngle);
  const sinF = Math.sin(flankAngle);
  let steerX = dirX * cosF - dirZ * sinF;
  let steerZ = dirX * sinF + dirZ * cosF;

  // Dodge active Spike Traps (outward push + tangential slide)
  const spikeSafeRadius = 2.75 + input.scale * 0.45;
  for (const spike of input.activeSpikes) {
    const sx = input.x - spike.x;
    const sz = input.z - spike.z;
    const sDist = Math.hypot(sx, sz);
    if (sDist < spikeSafeRadius && sDist > 0.01) {
      const weight = ((spikeSafeRadius - sDist) / spikeSafeRadius) * 2.6;
      const nx = sx / sDist;
      const nz = sz / sDist;
      const tangentSign = nx * dirZ - nz * dirX >= 0 ? 1 : -1;
      const tx = -nz * tangentSign;
      const tz = nx * tangentSign;
      steerX += (nx * 1.15 + tx * 0.9) * weight;
      steerZ += (nz * 1.15 + tz * 0.9) * weight;
    }
  }

  // Tangential avoidance around plaza fountain / obstacles
  for (const obs of input.obstacles) {
    const ox = input.x - obs.x;
    const oz = input.z - obs.z;
    const oDist = Math.hypot(ox, oz);
    const avoidR = obs.radius + 1.2 + input.scale * 0.45;
    if (oDist < avoidR && oDist > 0.01) {
      const weight = ((avoidR - oDist) / avoidR) * 2.1;
      const nx = ox / oDist;
      const nz = oz / oDist;
      const tangentSign = nx * dirZ - nz * dirX >= 0 ? 1 : -1;
      steerX += (nx * 0.7 + -nz * tangentSign * 1.2) * weight;
      steerZ += (nz * 0.7 + nx * tangentSign * 1.2) * weight;
    }
  }

  // Boids peer separation
  const minSep = 1.55 * input.scale;
  for (const peer of input.peers) {
    if (peer.id === input.zombieId) continue;
    const px = input.x - peer.x;
    const pz = input.z - peer.z;
    const pDist = Math.hypot(px, pz);
    const sepR = Math.max(minSep, 1.35 * (input.scale + peer.scale) * 0.5);
    if (pDist < sepR && pDist > 0.01) {
      const push = ((sepR - pDist) / sepR) * 1.35;
      steerX += (px / pDist) * push;
      steerZ += (pz / pDist) * push;
    }
  }

  const steerLen = Math.hypot(steerX, steerZ);
  const normX = steerLen > 0.01 ? steerX / steerLen : dirX;
  const normZ = steerLen > 0.01 ? steerZ / steerLen : dirZ;

  let moveSpd = input.baseSpeed * (input.chilled ? 0.52 : 1.0);
  if (input.charging) {
    moveSpd *= input.policy === 'boss' ? 1.85 : 2.15;
  }

  return {
    vx: normX * moveSpd,
    vz: normZ * moveSpd,
    yaw: Math.atan2(normX, normZ),
    speed: moveSpd,
  };
}
