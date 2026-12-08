import test from 'node:test';
import assert from 'node:assert/strict';
import { computeSmartZombieStep } from './zombieAi';

test('smart zombie dodges active spike traps positioned directly on its path', () => {
  const step = computeSmartZombieStep({
    zombieId: 'z1',
    index: 1,
    x: 0,
    z: -10,
    scale: 1,
    tier: 'medium',
    policy: 'stalker',
    baseSpeed: 5,
    chilled: false,
    charging: false,
    playerX: 0,
    playerZ: 0,
    playerVx: 0,
    playerVz: 0,
    elapsed: 1.5,
    activeSpikes: [{ x: 0, z: -8.5 }],
    obstacles: [],
    peers: [],
  });

  // Pure direct path would have vx ~= 0; smart AI steers laterally around the spike trap
  assert.ok(Math.abs(step.vx) > 1.0, `Expected lateral spike dodge, got vx=${step.vx}`);
});

test('smart zombie applies velocity-lead prediction for moving player targets', () => {
  const stillStep = computeSmartZombieStep({
    zombieId: 'z_boss',
    index: 0,
    x: 0,
    z: -15,
    scale: 2.2,
    tier: 'giant',
    policy: 'boss',
    baseSpeed: 5,
    chilled: false,
    charging: false,
    playerX: 0,
    playerZ: 0,
    playerVx: 0,
    playerVz: 0,
    elapsed: 0,
    activeSpikes: [],
    obstacles: [],
    peers: [],
  });

  const movingRightStep = computeSmartZombieStep({
    zombieId: 'z_boss',
    index: 0,
    x: 0,
    z: -15,
    scale: 2.2,
    tier: 'giant',
    policy: 'boss',
    baseSpeed: 5,
    chilled: false,
    charging: false,
    playerX: 0,
    playerZ: 0,
    playerVx: 8,
    playerVz: 0,
    elapsed: 0,
    activeSpikes: [],
    obstacles: [],
    peers: [],
  });

  assert.ok(movingRightStep.vx > stillStep.vx + 0.5);
});

test('smart zombies separate from overlapping peers and avoid courtyard obstacles', () => {
  const crowded = computeSmartZombieStep({
    zombieId: 'z_a',
    index: 0,
    x: 1.0,
    z: -5.0,
    scale: 1,
    tier: 'small',
    policy: 'sprinter',
    baseSpeed: 6,
    chilled: false,
    charging: false,
    playerX: 0,
    playerZ: 5,
    playerVx: 0,
    playerVz: 0,
    elapsed: 2.0,
    activeSpikes: [],
    obstacles: [{ x: 0, z: 0, radius: 2.6 }],
    peers: [
      { id: 'z_a', x: 1.0, z: -5.0, scale: 1 },
      { id: 'z_b', x: 0.4, z: -5.0, scale: 1 },
    ],
  });

  // Should steer outward (+x) away from both peer z_b at x=0.4 and fountain at x=0
  assert.ok(crowded.vx > 0.5, `Expected rightward separation, got vx=${crowded.vx}`);
});
