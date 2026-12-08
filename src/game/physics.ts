export interface BoxCollider {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  topY: number;
  kind: 'building' | 'tree' | 'rock' | 'gate';
  requiredIslandId?: string;
}

export interface IslandPlate {
  id: string;
  centerX: number;
  centerZ: number;
  halfWidth: number;
  halfDepth: number;
  surfaceY: number;
}

export interface BridgeSpan {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  surfaceY: number;
  requiredIslandId: string;
}

export interface CollectibleNodeDef {
  id: string;
  kind: 'coin' | 'gem';
  islandId: string;
  x: number;
  y: number;
  z: number;
  value: number;
  xp: number;
}

export interface TreasureChestDef {
  id: string;
  islandId: string;
  name: string;
  x: number;
  y: number;
  z: number;
  rewardCoins: number;
  rewardGems: number;
  rewardXp: number;
}

export interface InteractZone {
  id: 'hatchery' | 'shop' | 'north_gate' | 'east_gate';
  label: string;
  x: number;
  z: number;
  radius: number;
  islandId?: string;
}

export const ISLAND_PLATES: IslandPlate[] = [
  {
    id: 'sunbeam_plaza',
    centerX: 0,
    centerZ: 0,
    halfWidth: 30,
    halfDepth: 30,
    surfaceY: 0,
  },
  {
    id: 'emerald_timberlands',
    centerX: 0,
    centerZ: -64,
    halfWidth: 23,
    halfDepth: 23,
    surfaceY: 0,
  },
  {
    id: 'crystal_citadel',
    centerX: 64,
    centerZ: 0,
    halfWidth: 23,
    halfDepth: 23,
    surfaceY: 0,
  },
];

export const BRIDGE_SPANS: BridgeSpan[] = [
  // North Bridge: Sunbeam Plaza (z=-30) -> Emerald Timberlands (z=-41)
  {
    id: 'north_bridge',
    minX: -3.2,
    maxX: 3.2,
    minZ: -41.5,
    maxZ: -29.5,
    surfaceY: 0.15,
    requiredIslandId: 'emerald_timberlands',
  },
  // East Bridge: Sunbeam Plaza (x=30) -> Crystal Citadel (x=41)
  {
    id: 'east_bridge',
    minX: 29.5,
    maxX: 41.5,
    minZ: -3.2,
    maxZ: 3.2,
    surfaceY: 0.15,
    requiredIslandId: 'crystal_citadel',
  },
];

export const WORLD_COLLIDERS: BoxCollider[] = [
  // Pet Hatchery Pavilion (Northwest Plaza)
  {
    id: 'hatchery_building',
    minX: -19,
    maxX: -10,
    minZ: -17,
    maxZ: -8,
    topY: 7,
    kind: 'building',
  },
  // Blockshop Pavilion (Northeast Plaza)
  {
    id: 'shop_building',
    minX: 10,
    maxX: 19,
    minZ: -17,
    maxZ: -8,
    topY: 7,
    kind: 'building',
  },
  // Cozy Cottage 1 (Southwest)
  {
    id: 'cottage_sw',
    minX: -22,
    maxX: -14,
    minZ: 11,
    maxZ: 18,
    topY: 6,
    kind: 'building',
  },
  // Cozy Cottage 2 (Southeast)
  {
    id: 'cottage_se',
    minX: 14,
    maxX: 22,
    minZ: 11,
    maxZ: 18,
    topY: 6,
    kind: 'building',
  },
  // Central Fountain Monument Pedestal (Center of Plaza)
  {
    id: 'plaza_fountain',
    minX: -2.4,
    maxX: 2.4,
    minZ: -2.4,
    maxZ: 2.4,
    topY: 2.5,
    kind: 'building',
  },
  // Locked Bridge Gates
  {
    id: 'north_gate_barrier',
    minX: -3.5,
    maxX: 3.5,
    minZ: -30.5,
    maxZ: -29.2,
    topY: 5,
    kind: 'gate',
    requiredIslandId: 'emerald_timberlands',
  },
  {
    id: 'east_gate_barrier',
    minX: 29.2,
    maxX: 30.5,
    minZ: -3.5,
    maxZ: 3.5,
    topY: 5,
    kind: 'gate',
    requiredIslandId: 'crystal_citadel',
  },
  // Trees on Sunbeam Plaza (perimeter & park)
  { id: 'tree_1', minX: -25.5, maxX: -23.5, minZ: -24.5, maxZ: -22.5, topY: 6, kind: 'tree' },
  { id: 'tree_2', minX: 23.5, maxX: 25.5, minZ: -24.5, maxZ: -22.5, topY: 6, kind: 'tree' },
  { id: 'tree_3', minX: -26, maxX: -24, minZ: 1.5, maxZ: 3.5, topY: 6, kind: 'tree' },
  { id: 'tree_4', minX: -25.5, maxX: -23.5, minZ: 22.5, maxZ: 24.5, topY: 6, kind: 'tree' },
  { id: 'tree_5', minX: 23.5, maxX: 25.5, minZ: 22.5, maxZ: 24.5, topY: 6, kind: 'tree' },
  { id: 'tree_6', minX: 8.5, maxX: 10.5, minZ: 22.5, maxZ: 24.5, topY: 6, kind: 'tree' },
  { id: 'tree_7', minX: -10.5, maxX: -8.5, minZ: 22.5, maxZ: 24.5, topY: 6, kind: 'tree' },
  // Emerald Timberlands Lookout Lodge & Pines
  { id: 'timber_lodge', minX: -4, maxX: 4, minZ: -81, maxZ: -74, topY: 7, kind: 'building' },
  { id: 'timber_tree_1', minX: -16, maxX: -14, minZ: -76, maxZ: -74, topY: 7, kind: 'tree' },
  { id: 'timber_tree_2', minX: 14, maxX: 16, minZ: -76, maxZ: -74, topY: 7, kind: 'tree' },
  { id: 'timber_tree_3', minX: -17, maxX: -15, minZ: -54, maxZ: -52, topY: 7, kind: 'tree' },
  { id: 'timber_tree_4', minX: 15, maxX: 17, minZ: -54, maxZ: -52, topY: 7, kind: 'tree' },
  // Crystal Citadel Shrine
  { id: 'citadel_shrine', minX: 73, maxX: 80, minZ: -4, maxZ: 4, topY: 8, kind: 'building' },
  { id: 'citadel_pillar_1', minX: 54, maxX: 56, minZ: -14, maxZ: -12, topY: 6, kind: 'rock' },
  { id: 'citadel_pillar_2', minX: 54, maxX: 56, minZ: 12, maxZ: 14, topY: 6, kind: 'rock' },
];

export const INTERACT_ZONES: InteractZone[] = [
  {
    id: 'hatchery',
    label: 'Press E · Pet Hatchery',
    x: -14.5,
    z: -5.5,
    radius: 4.5,
  },
  {
    id: 'shop',
    label: 'Press E · Blockshop',
    x: 14.5,
    z: -5.5,
    radius: 4.5,
  },
  {
    id: 'north_gate',
    label: 'Press E · Unlock Emerald Timberlands',
    x: 0,
    z: -27,
    radius: 4.2,
    islandId: 'emerald_timberlands',
  },
  {
    id: 'east_gate',
    label: 'Press E · Unlock Crystal Citadel',
    x: 27,
    z: 0,
    radius: 4.2,
    islandId: 'crystal_citadel',
  },
];

export const TREASURE_CHESTS: TreasureChestDef[] = [
  {
    id: 'chest_plaza_garden',
    islandId: 'sunbeam_plaza',
    name: 'Garden Stash',
    x: -24,
    y: 0,
    z: 20,
    rewardCoins: 90,
    rewardGems: 5,
    rewardXp: 45,
  },
  {
    id: 'chest_plaza_alley',
    islandId: 'sunbeam_plaza',
    name: 'Cottage Rooftop Vault',
    x: 24,
    y: 0,
    z: -19,
    rewardCoins: 110,
    rewardGems: 6,
    rewardXp: 55,
  },
  {
    id: 'chest_timber_grove',
    islandId: 'emerald_timberlands',
    name: 'Ancient Pine Chest',
    x: -17,
    y: 0,
    z: -70,
    rewardCoins: 240,
    rewardGems: 12,
    rewardXp: 100,
  },
  {
    id: 'chest_citadel_prism',
    islandId: 'crystal_citadel',
    name: 'Citadel Prism Coffer',
    x: 70,
    y: 0,
    z: 16,
    rewardCoins: 450,
    rewardGems: 25,
    rewardXp: 180,
  },
];

export const INITIAL_COLLECTIBLE_NODES: CollectibleNodeDef[] = [
  // Sunbeam Plaza Gems (3) — coins strictly drop from zombies (1 per zombie, 10 per boss)
  { id: 'g_p1', kind: 'gem', islandId: 'sunbeam_plaza', x: -22, y: 0.85, z: -21, value: 3, xp: 20 },
  { id: 'g_p2', kind: 'gem', islandId: 'sunbeam_plaza', x: 21, y: 0.85, z: 21, value: 3, xp: 20 },
  { id: 'g_p3', kind: 'gem', islandId: 'sunbeam_plaza', x: -16, y: 0.85, z: 22, value: 3, xp: 20 },

  // Emerald Timberlands Coins & Gems
  { id: 'c_t1', kind: 'coin', islandId: 'emerald_timberlands', x: 0, y: 0.7, z: -50, value: 1, xp: 18 },
  { id: 'c_t2', kind: 'coin', islandId: 'emerald_timberlands', x: -10, y: 0.7, z: -58, value: 1, xp: 18 },
  { id: 'c_t3', kind: 'coin', islandId: 'emerald_timberlands', x: 10, y: 0.7, z: -58, value: 1, xp: 18 },
  { id: 'c_t4', kind: 'coin', islandId: 'emerald_timberlands', x: -12, y: 0.7, z: -68, value: 1, xp: 20 },
  { id: 'c_t5', kind: 'coin', islandId: 'emerald_timberlands', x: 12, y: 0.7, z: -68, value: 1, xp: 20 },
  { id: 'g_t1', kind: 'gem', islandId: 'emerald_timberlands', x: 0, y: 0.85, z: -64, value: 5, xp: 30 },
  { id: 'g_t2', kind: 'gem', islandId: 'emerald_timberlands', x: 17, y: 0.85, z: -72, value: 5, xp: 30 },

  // Crystal Citadel Coins & Gems
  { id: 'c_c1', kind: 'coin', islandId: 'crystal_citadel', x: 50, y: 0.7, z: 0, value: 1, xp: 30 },
  { id: 'c_c2', kind: 'coin', islandId: 'crystal_citadel', x: 60, y: 0.7, z: -10, value: 1, xp: 30 },
  { id: 'c_c3', kind: 'coin', islandId: 'crystal_citadel', x: 60, y: 0.7, z: 10, value: 1, xp: 30 },
  { id: 'g_c1', kind: 'gem', islandId: 'crystal_citadel', x: 64, y: 0.85, z: 0, value: 8, xp: 45 },
  { id: 'g_c2', kind: 'gem', islandId: 'crystal_citadel', x: 70, y: 0.85, z: -14, value: 8, xp: 45 },
];

export interface SecretWorldAccess {
  hatcheryRoof: boolean;
  pinkBorder: boolean;
  shopRoof?: boolean;
  timberRoof?: boolean;
  citadelTop?: boolean;
}

export type SecretInteractKind =
  | 'hatchery_roof'
  | 'shop_roof'
  | 'pink_border'
  | 'timber_lodge_roof'
  | 'citadel_shrine_top';

export interface SecretInteractZone {
  kind: SecretInteractKind;
  label: string;
  alreadyUnlocked: boolean;
}

export const HATCHERY_ROOF_BOUNDS = {
  minX: -19,
  maxX: -10,
  minZ: -17,
  maxZ: -8,
  roofY: 5.5,
};

export const SHOP_ROOF_BOUNDS = {
  minX: 10,
  maxX: 19,
  minZ: -17,
  maxZ: -8,
  roofY: 5.5,
};

export const TIMBER_ROOF_BOUNDS = {
  minX: -4,
  maxX: 4,
  minZ: -81,
  maxZ: -74,
  roofY: 4.8,
};

export const CITADEL_TOP_BOUNDS = {
  minX: 73,
  maxX: 80,
  minZ: -4,
  maxZ: 4,
  roofY: 5.0,
};

export function getNearestSecretInteractable(
  x: number,
  y: number,
  z: number,
  secretAccess: SecretWorldAccess,
): SecretInteractZone | null {
  if (y < 4.5) {
    const hdx = Math.max(0, Math.abs(x - -14.5) - 4.5);
    const hdz = Math.max(0, Math.abs(z - -12.5) - 4.5);
    if (Math.hypot(hdx, hdz) <= 4.5) {
      return {
        kind: 'hatchery_roof',
        label: secretAccess.hatcheryRoof
          ? 'Tomga chiqish [E]'
          : 'Tomga chiqish [E] · Kod',
        alreadyUnlocked: secretAccess.hatcheryRoof,
      };
    }

    const sdx = Math.max(0, Math.abs(x - 14.5) - 4.5);
    const sdz = Math.max(0, Math.abs(z - -12.5) - 4.5);
    if (Math.hypot(sdx, sdz) <= 4.5) {
      return {
        kind: 'shop_roof',
        label: secretAccess.shopRoof
          ? 'Do‘kon tomiga chiqish [E]'
          : 'Do‘kon tomiga chiqish [E] · Kod',
        alreadyUnlocked: Boolean(secretAccess.shopRoof),
      };
    }

    const tdx = Math.max(0, Math.abs(x - 0) - 4.0);
    const tdz = Math.max(0, Math.abs(z - -77.5) - 3.5);
    if (Math.hypot(tdx, tdz) <= 4.5) {
      return {
        kind: 'timber_lodge_roof',
        label: secretAccess.timberRoof
          ? 'O‘rmon minora tomi [E]'
          : 'O‘rmon minora tomi [E] · Kod',
        alreadyUnlocked: Boolean(secretAccess.timberRoof),
      };
    }

    const cdx = Math.max(0, Math.abs(x - 76.5) - 3.5);
    const cdz = Math.max(0, Math.abs(z - 0) - 4.0);
    if (Math.hypot(cdx, cdz) <= 4.5) {
      return {
        kind: 'citadel_shrine_top',
        label: secretAccess.citadelTop
          ? 'Qal’a cho‘qqisiga chiqish [E]'
          : 'Qal’a cho‘qqisiga chiqish [E] · Kod',
        alreadyUnlocked: Boolean(secretAccess.citadelTop),
      };
    }
  }

  if (
    Math.abs(x) <= 30.5 &&
    Math.abs(z) <= 30.5 &&
    (Math.abs(x) >= 24.5 || Math.abs(z) >= 24.5)
  ) {
    return {
      kind: 'pink_border',
      label: secretAccess.pinkBorder
        ? 'Chegaradan o‘tish [E]'
        : 'Chegaradan o‘tish [E] · Kod',
      alreadyUnlocked: secretAccess.pinkBorder,
    };
  }

  return null;
}

export function computeSecretTeleportTarget(
  kind: SecretInteractKind,
  x: number,
  z: number,
): { x: number; y: number; z: number; yaw?: number } {
  if (kind === 'hatchery_roof') {
    return {
      x: -14.5,
      y: 5.85,
      z: -9.5,
      yaw: Math.PI,
    };
  }
  if (kind === 'shop_roof') {
    return {
      x: 14.5,
      y: 5.85,
      z: -9.5,
      yaw: Math.PI,
    };
  }
  if (kind === 'timber_lodge_roof') {
    return {
      x: 0,
      y: 5.2,
      z: -77.5,
      yaw: Math.PI,
    };
  }
  if (kind === 'citadel_shrine_top') {
    return {
      x: 76.5,
      y: 5.35,
      z: 0,
      yaw: -Math.PI / 2,
    };
  }

  // Cross beyond pink border onto solid north or east island approach
  if (z <= -22) {
    return {
      x: Math.max(-21, Math.min(21, x)),
      y: 1.1,
      z: -33.5,
      yaw: Math.PI,
    };
  }
  if (x >= 22) {
    return {
      x: 33.5,
      y: 1.1,
      z: Math.max(-21, Math.min(21, z)),
      yaw: -Math.PI / 2,
    };
  }
  return {
    x: 0,
    y: 1.1,
    z: -33.5,
    yaw: Math.PI,
  };
}

export function groundHeightAt(
  x: number,
  z: number,
  unlockedIslands: string[],
  playerY = 0,
  secretAccess?: SecretWorldAccess,
): number | null {
  if (
    (secretAccess?.hatcheryRoof || playerY >= HATCHERY_ROOF_BOUNDS.roofY - 0.5) &&
    x >= HATCHERY_ROOF_BOUNDS.minX - 0.3 &&
    x <= HATCHERY_ROOF_BOUNDS.maxX + 0.3 &&
    z >= HATCHERY_ROOF_BOUNDS.minZ - 0.3 &&
    z <= HATCHERY_ROOF_BOUNDS.maxZ + 0.3
  ) {
    return HATCHERY_ROOF_BOUNDS.roofY;
  }

  if (
    (secretAccess?.shopRoof || playerY >= SHOP_ROOF_BOUNDS.roofY - 0.5) &&
    x >= SHOP_ROOF_BOUNDS.minX - 0.3 &&
    x <= SHOP_ROOF_BOUNDS.maxX + 0.3 &&
    z >= SHOP_ROOF_BOUNDS.minZ - 0.3 &&
    z <= SHOP_ROOF_BOUNDS.maxZ + 0.3
  ) {
    return SHOP_ROOF_BOUNDS.roofY;
  }

  if (
    (secretAccess?.timberRoof || playerY >= TIMBER_ROOF_BOUNDS.roofY - 0.5) &&
    x >= TIMBER_ROOF_BOUNDS.minX - 0.3 &&
    x <= TIMBER_ROOF_BOUNDS.maxX + 0.3 &&
    z >= TIMBER_ROOF_BOUNDS.minZ - 0.3 &&
    z <= TIMBER_ROOF_BOUNDS.maxZ + 0.3
  ) {
    return TIMBER_ROOF_BOUNDS.roofY;
  }

  if (
    (secretAccess?.citadelTop || playerY >= CITADEL_TOP_BOUNDS.roofY - 0.5) &&
    x >= CITADEL_TOP_BOUNDS.minX - 0.3 &&
    x <= CITADEL_TOP_BOUNDS.maxX + 0.3 &&
    z >= CITADEL_TOP_BOUNDS.minZ - 0.3 &&
    z <= CITADEL_TOP_BOUNDS.maxZ + 0.3
  ) {
    return CITADEL_TOP_BOUNDS.roofY;
  }

  const effectiveIslands = secretAccess?.pinkBorder
    ? [...unlockedIslands, 'emerald_timberlands', 'crystal_citadel']
    : unlockedIslands;

  for (const plate of ISLAND_PLATES) {
    if (!effectiveIslands.includes(plate.id)) continue;
    if (
      Math.abs(x - plate.centerX) <= plate.halfWidth &&
      Math.abs(z - plate.centerZ) <= plate.halfDepth
    ) {
      return plate.surfaceY;
    }
  }
  for (const bridge of BRIDGE_SPANS) {
    if (!effectiveIslands.includes(bridge.requiredIslandId)) continue;
    if (
      x >= bridge.minX &&
      x <= bridge.maxX &&
      z >= bridge.minZ &&
      z <= bridge.maxZ
    ) {
      return bridge.surfaceY;
    }
  }
  if (secretAccess?.pinkBorder) {
    if (x >= -23 && x <= 23 && z >= -41.5 && z <= -29.5) {
      return 0;
    }
    if (z >= -23 && z <= 23 && x >= 29.5 && x <= 41.5) {
      return 0;
    }
  }
  return null;
}

interface WalkableRect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

function getWalkableRects(
  radius: number,
  unlockedIslands: string[],
  secretAccess?: SecretWorldAccess,
): WalkableRect[] {
  const effectiveIslands = secretAccess?.pinkBorder
    ? [...unlockedIslands, 'emerald_timberlands', 'crystal_citadel']
    : unlockedIslands;

  const rects: WalkableRect[] = [
    {
      minX: -30 + radius,
      maxX: 30 - radius,
      minZ: -30 + radius,
      maxZ: 30 - radius,
    },
  ];

  if (effectiveIslands.includes('emerald_timberlands')) {
    rects.push({
      minX: secretAccess?.pinkBorder ? -23 + radius : -3.2 + radius,
      maxX: secretAccess?.pinkBorder ? 23 - radius : 3.2 - radius,
      minZ: -42.0,
      maxZ: -29.0,
    });
    rects.push({
      minX: -23 + radius,
      maxX: 23 - radius,
      minZ: -87 + radius,
      maxZ: -41 - radius,
    });
  }

  if (effectiveIslands.includes('crystal_citadel')) {
    rects.push({
      minX: 29.0,
      maxX: 42.0,
      minZ: secretAccess?.pinkBorder ? -23 + radius : -3.2 + radius,
      maxZ: secretAccess?.pinkBorder ? 23 - radius : 3.2 - radius,
    });
    rects.push({
      minX: 41 + radius,
      maxX: 87 - radius,
      minZ: -23 + radius,
      maxZ: 23 - radius,
    });
  }

  return rects;
}

function clampToWalkableArea(
  x: number,
  z: number,
  radius: number,
  unlockedIslands: string[],
  secretAccess?: SecretWorldAccess,
): { x: number; z: number } {
  const rects = getWalkableRects(radius, unlockedIslands, secretAccess);
  for (const r of rects) {
    if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
      return { x, z };
    }
  }
  let bestX = x;
  let bestZ = z;
  let bestDistSq = Infinity;
  for (const r of rects) {
    const cx = Math.max(r.minX, Math.min(r.maxX, x));
    const cz = Math.max(r.minZ, Math.min(r.maxZ, z));
    const dx = x - cx;
    const dz = z - cz;
    const d2 = dx * dx + dz * dz;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      bestX = cx;
      bestZ = cz;
    }
  }
  return { x: bestX, z: bestZ };
}

export function resolveCircleCollisions(
  x: number,
  z: number,
  radius: number,
  unlockedIslands: string[],
  playerY = 0,
  secretAccess?: SecretWorldAccess,
): { x: number; z: number } {
  let rx = x;
  let rz = z;

  for (const box of WORLD_COLLIDERS) {
    // Allow standing & walking atop unlocked rooftops/summits
    if (
      (box.id === 'hatchery_building' && playerY >= HATCHERY_ROOF_BOUNDS.roofY - 0.5) ||
      (box.id === 'shop_building' && playerY >= SHOP_ROOF_BOUNDS.roofY - 0.5) ||
      (box.id === 'timber_lodge' && playerY >= TIMBER_ROOF_BOUNDS.roofY - 0.5) ||
      (box.id === 'citadel_shrine' && playerY >= CITADEL_TOP_BOUNDS.roofY - 0.5)
    ) {
      continue;
    }

    // Locked gate blocks unless island is unlocked or secret pink-border crossing is active
    if (box.kind === 'gate' && box.requiredIslandId) {
      if (
        unlockedIslands.includes(box.requiredIslandId) ||
        secretAccess?.pinkBorder
      ) {
        continue;
      }
    }

    const closestX = Math.max(box.minX, Math.min(rx, box.maxX));
    const closestZ = Math.max(box.minZ, Math.min(rz, box.maxZ));
    const dx = rx - closestX;
    const dz = rz - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < radius * radius) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const push = radius - dist;
        rx += (dx / dist) * push;
        rz += (dz / dist) * push;
      } else {
        // Inside AABB: push out along shallowest axis
        const penLeft = Math.abs(rx - box.minX);
        const penRight = Math.abs(box.maxX - rx);
        const penTop = Math.abs(rz - box.minZ);
        const penBottom = Math.abs(box.maxZ - rz);
        const minPen = Math.min(penLeft, penRight, penTop, penBottom);
        if (minPen === penLeft) rx = box.minX - radius;
        else if (minPen === penRight) rx = box.maxX + radius;
        else if (minPen === penTop) rz = box.minZ - radius;
        else rz = box.maxZ + radius;
      }
    }
  }

  return clampToWalkableArea(rx, rz, radius, unlockedIslands, secretAccess);
}

export interface PlayerSimState {
  x: number;
  y: number;
  z: number;
  vy: number;
  yaw: number;
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
}

export function stepPlayerPhysics(
  state: PlayerSimState,
  inputMoveX: number,
  inputMoveZ: number,
  cameraYaw: number,
  running: boolean,
  jumpJustPressed: boolean,
  speedMultiplier: number,
  unlockedIslands: string[],
  dt: number,
  secretAccess?: SecretWorldAccess,
): { state: PlayerSimState; speed: number; jumped: boolean; fellOut: boolean } {
  const clampedDt = Math.min(dt, 0.05);
  const baseSpeed = (running ? 13.5 : 8.5) * speedMultiplier;

  // Transform local input (W/S/A/D) by camera yaw
  const sinY = Math.sin(cameraYaw);
  const cosY = Math.cos(cameraYaw);
  // Camera looks along (-sinY, -cosY); right vector is (cosY, -sinY)
  const worldDx = inputMoveX * cosY + inputMoveZ * sinY;
  const worldDz = -inputMoveX * sinY + inputMoveZ * cosY;

  const mag = Math.hypot(worldDx, worldDz);
  const normX = mag > 0.001 ? worldDx / mag : 0;
  const normZ = mag > 0.001 ? worldDz / mag : 0;
  const moveFactor = Math.min(1, mag);

  let nextX = state.x + normX * baseSpeed * moveFactor * clampedDt;
  let nextZ = state.z + normZ * baseSpeed * moveFactor * clampedDt;

  const resolved = resolveCircleCollisions(
    nextX,
    nextZ,
    0.65,
    unlockedIslands,
    state.y,
    secretAccess,
  );
  nextX = resolved.x;
  nextZ = resolved.z;

  // Coyote time & jump buffering
  let coyoteTimer = state.grounded ? 0.1 : Math.max(0, state.coyoteTimer - clampedDt);
  let jumpBufferTimer = jumpJustPressed
    ? 0.12
    : Math.max(0, state.jumpBufferTimer - clampedDt);

  let vy = state.vy;
  let jumped = false;
  if (jumpBufferTimer > 0 && coyoteTimer > 0) {
    vy = 11.2;
    coyoteTimer = 0;
    jumpBufferTimer = 0;
    jumped = true;
  }

  vy -= 28 * clampedDt; // Gravity
  let nextY = state.y + vy * clampedDt;
  let grounded = false;

  const groundY = groundHeightAt(
    nextX,
    nextZ,
    unlockedIslands,
    state.y,
    secretAccess,
  );
  if (groundY !== null && state.y >= groundY - 2.0 && nextY <= groundY && vy <= 0) {
    nextY = groundY;
    vy = 0;
    grounded = true;
  }

  // Smooth character facing yaw toward movement direction
  let nextYaw = state.yaw;
  if (moveFactor > 0.05) {
    const targetYaw = Math.atan2(normX, normZ);
    let diff = targetYaw - nextYaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    nextYaw += diff * (1 - Math.exp(-14 * clampedDt));
  }

  // Respawn safely on Sunbeam Plaza if player ever goes below world kill-plane
  let fellOut = false;
  if (nextY < -14) {
    nextX = 0;
    nextY = 1.5;
    nextZ = 10;
    vy = 0;
    grounded = false;
    fellOut = true;
  }

  return {
    state: {
      x: nextX,
      y: nextY,
      z: nextZ,
      vy,
      yaw: nextYaw,
      grounded,
      coyoteTimer,
      jumpBufferTimer,
    },
    speed: baseSpeed * moveFactor,
    jumped,
    fellOut,
  };
}
