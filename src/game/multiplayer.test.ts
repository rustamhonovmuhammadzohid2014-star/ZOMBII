import assert from 'node:assert/strict';
import test from 'node:test';
import {
  areAllPlayersDefeated,
  canSendGameInvite,
  computeDuelHitResult,
  getMultiplayerSpawnPoint,
  pickNearestAlivePlayer,
} from './multiplayer';

test('getMultiplayerSpawnPoint places duel players on opposite sides and coop players side by side', () => {
  const duel0 = getMultiplayerSpawnPoint('duel', 0);
  const duel1 = getMultiplayerSpawnPoint('duel', 1);
  assert.ok(duel0.x < 0 && duel1.x > 0);
  assert.ok(Math.hypot(duel1.x - duel0.x, duel1.z - duel0.z) >= 24);
  assert.notEqual(duel0.yaw, duel1.yaw);

  const coop0 = getMultiplayerSpawnPoint('coop', 0);
  const coop1 = getMultiplayerSpawnPoint('coop', 1);
  assert.ok(Math.abs(coop0.z - coop1.z) < 1);
  assert.ok(Math.abs(coop0.x - coop1.x) >= 5);
});

test('canSendGameInvite requires auth, accepted friend, and online status', () => {
  assert.equal(
    canSendGameInvite({
      myUid: null,
      targetUid: 'u2',
      isAcceptedFriend: true,
      targetOnline: true,
    }).ok,
    false,
  );
  assert.equal(
    canSendGameInvite({
      myUid: 'u1',
      targetUid: 'u2',
      isAcceptedFriend: true,
      targetOnline: false,
    }).ok,
    false,
  );
  assert.equal(
    canSendGameInvite({
      myUid: 'u1',
      targetUid: 'u2',
      isAcceptedFriend: false,
      targetOnline: true,
    }).ok,
    false,
  );
  assert.equal(
    canSendGameInvite({
      myUid: 'u1',
      targetUid: 'u1',
      isAcceptedFriend: true,
      targetOnline: true,
    }).ok,
    false,
  );
  assert.equal(
    canSendGameInvite({
      myUid: 'u1',
      targetUid: 'u2',
      isAcceptedFriend: true,
      targetOnline: true,
    }).ok,
    true,
  );
});

test('computeDuelHitResult validates range, forward cone, shield mitigation, and KO', () => {
  const missBehind = computeDuelHitResult({
    attackerX: 0,
    attackerY: 0,
    attackerZ: 0,
    dirX: 1,
    dirZ: 0,
    targetX: -3.0,
    targetY: 0,
    targetZ: 0,
    range: 4.0,
    coneMinDot: 0.1,
    requireCone: true,
    rawDamage: 50,
    targetBlocking: false,
    targetBlockReduction: 0.5,
    targetHp: 100,
    targetAlive: true,
  });
  assert.equal(missBehind.hit, false);
  assert.equal(missBehind.nextHp, 100);

  const blockedHit = computeDuelHitResult({
    attackerX: 0,
    attackerY: 0,
    attackerZ: 0,
    dirX: 1,
    dirZ: 0,
    targetX: 2.8,
    targetY: 0,
    targetZ: 0,
    range: 4.0,
    coneMinDot: 0.1,
    requireCone: true,
    rawDamage: 50,
    targetBlocking: true,
    targetBlockReduction: 0.6,
    targetHp: 100,
    targetAlive: true,
  });
  assert.equal(blockedHit.hit, true);
  assert.equal(blockedHit.blocked, true);
  assert.equal(blockedHit.finalDamage, 20);
  assert.equal(blockedHit.nextHp, 80);
  assert.equal(blockedHit.ko, false);

  const lethalHit = computeDuelHitResult({
    attackerX: 0,
    attackerY: 0,
    attackerZ: 0,
    dirX: 1,
    dirZ: 0,
    targetX: 1.5,
    targetY: 0,
    targetZ: 0,
    range: 4.0,
    coneMinDot: 0.1,
    requireCone: true,
    rawDamage: 90,
    targetBlocking: false,
    targetBlockReduction: 0,
    targetHp: 80,
    targetAlive: true,
  });
  assert.equal(lethalHit.hit, true);
  assert.equal(lethalHit.nextHp, 0);
  assert.equal(lethalHit.ko, true);
});

test('pickNearestAlivePlayer targets closest alive floor player and areAllPlayersDefeated detects team wipe', () => {
  const players = [
    { uid: 'p1', x: -12, y: 0, z: 0, alive: false, hp: 0 },
    { uid: 'p2', x: 8, y: 0, z: 2, alive: true, hp: 60 },
    { uid: 'p3', x: 18, y: 0, z: -10, alive: true, hp: 90 },
  ];
  const chosen = pickNearestAlivePlayer(5, 0, players);
  assert.equal(chosen?.uid, 'p2');
  assert.equal(areAllPlayersDefeated(players), false);
  assert.equal(
    areAllPlayersDefeated([
      { alive: false, hp: 0 },
      { alive: false, hp: 0 },
    ]),
    true,
  );
});
