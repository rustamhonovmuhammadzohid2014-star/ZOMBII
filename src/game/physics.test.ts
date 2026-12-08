import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSecretTeleportTarget,
  getNearestSecretInteractable,
  groundHeightAt,
  resolveCircleCollisions,
  stepPlayerPhysics,
} from './physics';

test('groundHeightAt respects unlocked islands and bridge spans', () => {
  const starterOnly = ['sunbeam_plaza'];
  assert.equal(groundHeightAt(0, 10, starterOnly), 0);
  // North bridge locked until emerald_timberlands is unlocked
  assert.equal(groundHeightAt(0, -35, starterOnly), null);
  assert.equal(groundHeightAt(0, -60, starterOnly), null);

  const withTimber = ['sunbeam_plaza', 'emerald_timberlands'];
  assert.equal(groundHeightAt(0, -35, withTimber), 0.15);
  assert.equal(groundHeightAt(0, -60, withTimber), 0);
});

test('resolveCircleCollisions blocks buildings and locked bridge gates, then allows passage when unlocked', () => {
  // Plaza fountain occupies [-2.4, 2.4] x [-2.4, 2.4]
  const pushed = resolveCircleCollisions(0, 2.2, 0.65, ['sunbeam_plaza']);
  assert.ok(pushed.z >= 3.0, `Expected player pushed outside fountain, got z=${pushed.z}`);

  // Locked north gate at z = -30.5..-29.2 blocks passage
  const blocked = resolveCircleCollisions(0, -29.8, 0.65, ['sunbeam_plaza']);
  assert.ok(blocked.z > -29.2, `Expected locked gate to block passage, got z=${blocked.z}`);

  // Unlocked north gate permits passage onto bridge
  const free = resolveCircleCollisions(0, -29.8, 0.65, [
    'sunbeam_plaza',
    'emerald_timberlands',
  ]);
  assert.equal(free.z, -29.8);
});

test('stepPlayerPhysics handles movement, jump, gravity, and fall respawn', () => {
  const start = {
    x: 0,
    y: 0,
    z: 10,
    vy: 0,
    yaw: Math.PI,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
  };

  // Walk forward (W -> inputMoveZ = -1) with cameraYaw = 0
  const moved = stepPlayerPhysics(
    start,
    0,
    -1,
    0,
    false,
    true,
    1,
    ['sunbeam_plaza'],
    0.016,
  );
  assert.ok(moved.state.z < 10);
  assert.equal(moved.jumped, true);
  assert.ok(moved.state.y > 0);

  // Fall below -14 respawns at plaza spawn point
  const falling = stepPlayerPhysics(
    { ...start, x: 50, y: -15, z: 50, vy: -5, grounded: false },
    0,
    0,
    0,
    false,
    false,
    1,
    ['sunbeam_plaza'],
    0.016,
  );
  assert.equal(falling.fellOut, true);
  assert.equal(falling.state.x, 0);
  assert.equal(falling.state.z, 10);
});

test('SecretWorldAccess grants Hatchery rooftop height and pink border island passage', () => {
  const starterOnly = ['sunbeam_plaza'];
  // Without secret access, Hatchery footprint is blocked and north border is blocked
  assert.equal(
    groundHeightAt(-14.5, -12.5, starterOnly, 0, {
      hatcheryRoof: false,
      pinkBorder: false,
    }),
    0,
  );
  assert.equal(
    groundHeightAt(0, -35, starterOnly, 0, {
      hatcheryRoof: false,
      pinkBorder: false,
    }),
    null,
  );

  // With hatcheryRoof secret access, player can stand at y=5.5 on the Hatchery roof
  assert.equal(
    groundHeightAt(-14.5, -12.5, starterOnly, 0, {
      hatcheryRoof: true,
      pinkBorder: false,
    }),
    5.5,
  );

  // With pinkBorder secret access, player crosses north/east pink gates onto islands without unlocking them
  assert.equal(
    groundHeightAt(0, -35, starterOnly, 0, {
      hatcheryRoof: false,
      pinkBorder: true,
    }),
    0.15,
  );
  assert.equal(
    groundHeightAt(0, -60, starterOnly, 0, {
      hatcheryRoof: false,
      pinkBorder: true,
    }),
    0,
  );
  const passGate = resolveCircleCollisions(0, -29.8, 0.65, starterOnly, 0, {
    hatcheryRoof: false,
    pinkBorder: true,
  });
  assert.equal(passGate.z, -29.8);
});

test('getNearestSecretInteractable and computeSecretTeleportTarget detect Hatchery roof & pink borders for [E] code prompt', () => {
  const locked = { hatcheryRoof: false, pinkBorder: false };

  // Center plaza has no secret interactable
  assert.equal(getNearestSecretInteractable(0, 0, 10, locked), null);

  // Near Hatchery front at ground level detects hatchery_roof
  const nearHatchery = getNearestSecretInteractable(-14.5, 0, -5.5, locked);
  assert.ok(nearHatchery);
  assert.equal(nearHatchery.kind, 'hatchery_roof');
  assert.equal(nearHatchery.alreadyUnlocked, false);

  // Teleporting to hatchery roof lands on rooftop height
  const roofTarget = computeSecretTeleportTarget('hatchery_roof', -14.5, -5.5);
  assert.ok(roofTarget.y >= 5.5);

  // Near pink north border detects pink_border and teleports across north gate
  const nearNorthBorder = getNearestSecretInteractable(0, 0, -27, locked);
  assert.ok(nearNorthBorder);
  assert.equal(nearNorthBorder.kind, 'pink_border');
  const northTarget = computeSecretTeleportTarget('pink_border', 0, -27);
  assert.ok(northTarget.z < -30.5);

  // Near pink east border detects pink_border and teleports across east gate
  const nearEastBorder = getNearestSecretInteractable(27, 0, 0, {
    hatcheryRoof: false,
    pinkBorder: true,
  });
  assert.ok(nearEastBorder);
  assert.equal(nearEastBorder.kind, 'pink_border');
  assert.equal(nearEastBorder.alreadyUnlocked, true);
  const eastTarget = computeSecretTeleportTarget('pink_border', 27, 0);
  assert.ok(eastTarget.x > 30.5);

  // Near Shop front detects shop_roof and grants rooftop height
  const nearShop = getNearestSecretInteractable(14.5, 0, -5.5, locked);
  assert.ok(nearShop);
  assert.equal(nearShop.kind, 'shop_roof');
  const shopRoofTarget = computeSecretTeleportTarget('shop_roof', 14.5, -5.5);
  assert.ok(shopRoofTarget.y >= 5.5);
  assert.equal(
    groundHeightAt(14.5, -12.5, ['sunbeam_plaza'], 0, {
      hatcheryRoof: false,
      pinkBorder: false,
      shopRoof: true,
    }),
    5.5,
  );

  // Outer-zone secret spots: Timberlands Lodge (z=-77.5) & Crystal Citadel Shrine (x=76.5)
  const nearTimberLodge = getNearestSecretInteractable(-5, 0, -71.5, locked);
  assert.ok(nearTimberLodge);
  assert.equal(nearTimberLodge.kind, 'timber_lodge_roof');
  const timberTarget = computeSecretTeleportTarget('timber_lodge_roof', -5, -71.5);
  assert.ok(timberTarget.y >= 4.8);

  const nearCitadel = getNearestSecretInteractable(71, 0, 0, locked);
  assert.ok(nearCitadel);
  assert.equal(nearCitadel.kind, 'citadel_shrine_top');
  const citadelTarget = computeSecretTeleportTarget('citadel_shrine_top', 71, 0);
  assert.ok(citadelTarget.y >= 5.0);
});

test('Anti-fall border clamp keeps player inside arena edges and prevents falling off borders', () => {
  // Walking right into the South or West edge clamps inside [-29.35, 29.35]
  const clampedSouth = resolveCircleCollisions(5, 31.5, 0.65, ['sunbeam_plaza']);
  assert.ok(clampedSouth.z <= 29.5, `Expected south edge clamp <= 29.5, got ${clampedSouth.z}`);

  const clampedWest = resolveCircleCollisions(-31.5, 0, 0.65, ['sunbeam_plaza']);
  assert.ok(clampedWest.x >= -29.5, `Expected west edge clamp >= -29.5, got ${clampedWest.x}`);

  // Repeated steps walking continuously South from near the border never cause fellOut
  let state = {
    x: 0,
    y: 0,
    z: 27,
    vy: 0,
    yaw: 0,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
  };
  for (let i = 0; i < 60; i++) {
    const res = stepPlayerPhysics(
      state,
      0,
      1, // move South (+Z)
      0,
      true,
      false,
      1,
      ['sunbeam_plaza'],
      1 / 30,
    );
    assert.equal(res.fellOut, false);
    state = res.state;
  }
  assert.ok(state.z <= 29.5 && state.z >= 26);
});
