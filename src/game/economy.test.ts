import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EGG_CATALOG,
  GEAR_CATALOG,
  ISLAND_CATALOG,
  PET_CATALOG,
  QUEST_CATALOG,
  SHIELD_CATALOG,
  SKIN_CATALOG,
  WEAPON_CATALOG,
} from './catalog';
import { computeZombieCoinDropCount } from './combat';
import {
  awardCurrency,
  claimDailyReward,
  claimQuestReward,
  completeCampaignLevel,
  computeMultipliers,
  computePlayerCombatStats,
  createCreatorVipAccount,
  createExplorerAccount,
  createInitialSaveData,
  equipGear,
  getInitialGamePhase,
  logoutAccount,
  MAX_PLAYER_ACCOUNTS,
  purchaseAndHatchEgg,
  purchaseGear,
  purchaseShopItem,
  purchaseSkin,
  receiveOwnerGift,
  removeAccountFromVault,
  sortOwnedPets,
  toggleEquipPet,
  unlockAccountFromVault,
  unlockIsland,
  updatePlayerProfile,
  upsertAccountInVault,
  verifyAccountPin,
  verifyCreatorCode,
} from './economy';
import { LANGUAGES_33, t } from './i18n';

test('catalog contains 28 original pets across all 6 rarities and 24 quests', () => {
  assert.ok(PET_CATALOG.length >= 28);
  assert.ok(QUEST_CATALOG.length >= 24);
  const rarities = new Set(PET_CATALOG.map((p) => p.rarity));
  for (const r of ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic']) {
    assert.ok(rarities.has(r as never), `Missing rarity ${r}`);
  }
});

test('33-language catalog provides distinct translations', () => {
  assert.equal(LANGUAGES_33.length, 33);
  const codes = new Set(LANGUAGES_33.map((l) => l.code));
  assert.equal(codes.size, 33);
  assert.equal(t('uz', 'friends'), 'Do‘stlar');
  assert.equal(t('en', 'friends'), 'Friends');
  assert.equal(t('ru', 'friends'), 'Друзья');
  // Fallback for codes sharing base language pack still resolves cleanly
  assert.ok(t('ja', 'ownerGift').length > 0);
});

test('createInitialSaveData starts with everything zero and empty inventory; getInitialGamePhase enforces Creator-only passcode on launch', () => {
  const initial = createInitialSaveData(1000);
  assert.equal(initial.profileCreated, false);
  assert.equal(initial.coins, 0);
  assert.equal(initial.gems, 0);
  assert.equal(initial.level, 1);
  assert.equal(initial.ownedWeapons.length, 0);
  assert.equal(initial.ownedShields.length, 0);
  assert.equal(initial.ownedSkins.length, 0);
  assert.equal(initial.ownedGear.length, 0);
  assert.equal(initial.ownedPets.length, 0);
  assert.equal(initial.equippedWeaponId, '');
  assert.equal(initial.equippedShieldId, '');
  assert.equal(initial.appearance.equippedSkinId, '');
  assert.equal(initial.introSeen, false);
  assert.equal(getInitialGamePhase(initial), 'intro');
  assert.equal(getInitialGamePhase({ ...initial, introSeen: true }), 'account');

  const acc = createExplorerAccount(initial, 'Temur', '#fcd34d', '#991b1b', '#1e293b', 'slayer', 1100);
  assert.equal(acc.ok, true);
  assert.equal(acc.save.introSeen, true);
  assert.equal(acc.save.profileCreated, true);
  assert.equal(acc.save.isCreatorVip, false);
  assert.equal(acc.save.displayName, 'Temur');
  assert.equal(acc.save.coins, 0);
  assert.equal(acc.save.gems, 0);
  assert.equal(acc.save.ownedWeapons.length, 0);
  assert.equal(getInitialGamePhase(acc.save), 'title');
  assert.equal(getInitialGamePhase(acc.save, true), 'playing');

  // Update profile saves name & colors
  const edited = updatePlayerProfile(acc.save, {
    displayName: 'TemurPro',
    shirtColor: '#e11d48',
  });
  assert.equal(edited.ok, true);
  assert.equal(edited.save.displayName, 'TemurPro');
  assert.equal(edited.save.appearance.shirtColor, '#e11d48');

  // Logging out clears active profile & resets to account screen while preserving introSeen
  const loggedOut = logoutAccount(edited.save, 1140);
  assert.equal(loggedOut.profileCreated, false);
  assert.equal(loggedOut.isCreatorVip, false);
  assert.equal(loggedOut.introSeen, true);
  assert.equal(getInitialGamePhase(loggedOut), 'account');

  // Switching from Creator VIP to a new regular explorer wipes everything back to 0
  const vip = createCreatorVipAccount(acc.save, 1150);
  assert.equal(getInitialGamePhase(vip), 'account');
  const downgraded = createExplorerAccount(vip, 'Ali', '#fcd34d', '#2563eb', '#1e293b', 'warden', 1180);
  assert.equal(downgraded.ok, true);
  assert.equal(downgraded.save.isCreatorVip, false);
  assert.equal(downgraded.save.coins, 0);
  assert.equal(downgraded.save.gems, 0);
  assert.equal(downgraded.save.ownedWeapons.length, 0);
  assert.equal(downgraded.save.ownedSkins.length, 0);
  assert.equal(downgraded.save.ownedPets.length, 0);

  const cleared = completeCampaignLevel(acc.save, 1, 0.9, 1200);
  assert.equal(cleared.unlockedNextLevel, 2);
  assert.equal(cleared.starsEarned, 3);
  assert.equal(cleared.gemsAwarded, 1);
  assert.equal(cleared.save.levelStars[1], 3);
  assert.equal(cleared.save.highestCampaignLevel, 2);
  assert.equal(cleared.save.questStats.levels_cleared, 1);
  assert.equal(cleared.coinsAwarded, 10);

  // Strict +1 coin per regular zombie, +10 coins per boss zombie, and no coin inflation with pets equipped
  assert.equal(computeZombieCoinDropCount('small', false), 1);
  assert.equal(computeZombieCoinDropCount('medium', false), 1);
  assert.equal(computeZombieCoinDropCount('large', false), 1);
  assert.equal(computeZombieCoinDropCount('giant', true), 10);

  const hatchedBeforeClear = purchaseAndHatchEgg({ ...acc.save, coins: 1200 }, 'meadow_egg', () => 0.1, 1190);
  const clearedWithPet = completeCampaignLevel(hatchedBeforeClear.save, 1, 0.9, 1250);
  assert.equal(clearedWithPet.coinsAwarded, 10);
});

test('equipped pets and boosters increase coin & XP multipliers and award scaled currency', () => {
  const initial = createInitialSaveData(1000);
  const hatched = purchaseAndHatchEgg({ ...initial, coins: 1200 }, 'meadow_egg', () => 0.1, 1000);
  assert.equal(hatched.ok, true);
  const mult = computeMultipliers(hatched.save, 1000);
  assert.equal(mult.coinMultiplier, 1.15);
  assert.equal(mult.xpMultiplier, 1.1);

  const res = awardCurrency(hatched.save, 100, 5, 100, 1000, true);
  assert.equal(res.coinsAwarded, 115);
  assert.equal(res.gemsAwarded, 5);
  assert.equal(res.save.coins, hatched.save.coins + 115);
  assert.equal(res.save.level, 2);
});

test('egg purchase deducts currency, hatches pet, increments quest stats, and respects max equip limit', () => {
  assert.equal(EGG_CATALOG.length, 10);
  let save = createInitialSaveData(2000);
  save = { ...save, coins: 10000 };

  const hatch1 = purchaseAndHatchEgg(save, 'meadow_egg', () => 0.1, 2100);
  assert.equal(hatch1.ok, true);
  assert.equal(hatch1.save.coins, 8800);
  assert.equal(hatch1.save.ownedPets.length, 1);
  assert.equal(hatch1.save.equippedPetUids.length, 1);
  assert.equal(hatch1.save.questStats.eggs_hatched, 1);

  const hatch2 = purchaseAndHatchEgg(hatch1.save, 'meadow_egg', () => 0.4, 2200);
  const hatch3 = purchaseAndHatchEgg(hatch2.save, 'meadow_egg', () => 0.6, 2300);
  const hatch4 = purchaseAndHatchEgg(hatch3.save, 'meadow_egg', () => 0.7, 2350);
  assert.equal(hatch4.save.ownedPets.length, 4);
  assert.equal(hatch4.save.equippedPetUids.length, 3);

  const unequippedUid = hatch4.save.ownedPets.find(
    (p) => !hatch4.save.equippedPetUids.includes(p.uid),
  )!.uid;
  const equipAttempt = toggleEquipPet(hatch4.save, unequippedUid);
  assert.equal(equipAttempt.ok, false);
});

test('shop items, skins, gear, island unlocks, quests, and daily rewards update state accurately', () => {
  assert.equal(GEAR_CATALOG.length, 15);
  let save = createInitialSaveData(5000);
  save = { ...save, coins: 500000, gems: 200, level: 5 };

  const charmRes = purchaseShopItem(save, 'pet_slot_charm', 5100);
  assert.equal(charmRes.ok, true);
  assert.equal(charmRes.save.maxEquippedPets, 4);
  assert.equal(charmRes.save.gems, 80);

  // Buy Verdant Shadow Stalker skin (25,000 Coins)
  const skinRes = purchaseSkin(charmRes.save, 'emerald_ranger', 5200);
  assert.equal(skinRes.ok, true);
  assert.equal(skinRes.save.appearance.equippedSkinId, 'emerald_ranger');
  assert.ok(skinRes.save.ownedSkins.includes('emerald_ranger'));

  // Buy & equip Shadow Horned Helm (120,000 Coins)
  const gearRes = purchaseGear(skinRes.save, 'shadow_horned_helm', 5250);
  assert.equal(gearRes.ok, true);
  assert.equal(gearRes.save.equippedGear.helmId, 'shadow_horned_helm');
  assert.equal(gearRes.save.appearance.equippedGear?.helmId, 'shadow_horned_helm');
  const statsWithGear = computePlayerCombatStats(gearRes.save, 5250);
  assert.equal(statsWithGear.gearHpBonus, 180);
  assert.ok(statsWithGear.petDamageMultiplier > 1.0);

  const unequipGearRes = equipGear(gearRes.save, 'shadow_horned_helm');
  assert.equal(unequipGearRes.ok, true);
  assert.equal(unequipGearRes.save.equippedGear.helmId, null);

  const islandRes = unlockIsland(skinRes.save, 'emerald_timberlands', 5300);
  assert.equal(islandRes.ok, true);
  assert.ok(islandRes.save.unlockedIslands.includes('emerald_timberlands'));

  const coinsStarter = QUEST_CATALOG.find((q) => q.id === 'coins_starter')!;
  assert.ok(coinsStarter.target >= 1000, 'Quests should have challenging targets');
  const withProgress = {
    ...islandRes.save,
    questStats: { ...islandRes.save.questStats, coins_earned: coinsStarter.target },
  };
  const claimRes = claimQuestReward(withProgress, coinsStarter.id, 5400);
  assert.equal(claimRes.ok, true);
  assert.equal(claimRes.save.questState[coinsStarter.id].claimed, true);

  const daily1 = claimDailyReward(claimRes.save, 5500);
  assert.equal(daily1.ok, true);
  assert.equal(daily1.save.dailyStreak, 1);
  const daily2 = claimDailyReward(daily1.save, 5600);
  assert.equal(daily2.ok, false);
});

test('receiveOwnerGift grants coins, gems, weapons, skins, gear, shields, and pets into recipient save', () => {
  let save = createInitialSaveData(4000);

  const coinGift = receiveOwnerGift(save, { kind: 'coins', itemId: 'coins', amount: 50000 }, 4010);
  assert.equal(coinGift.ok, true);
  assert.equal(coinGift.save.coins, save.coins + 50000);

  const gemGift = receiveOwnerGift(coinGift.save, { kind: 'gems', itemId: 'gems', amount: 1500 }, 4020);
  assert.equal(gemGift.ok, true);
  assert.equal(gemGift.save.gems, save.gems + 1500);

  const weaponGift = receiveOwnerGift(gemGift.save, { kind: 'weapon', itemId: 'void_vortex_railgun', amount: 1 }, 4030);
  assert.equal(weaponGift.ok, true);
  assert.ok(weaponGift.save.ownedWeapons.includes('void_vortex_railgun'));

  const skinGift = receiveOwnerGift(weaponGift.save, { kind: 'skin', itemId: 'immortal_eclipse', amount: 1 }, 4040);
  assert.equal(skinGift.ok, true);
  assert.ok(skinGift.save.ownedSkins.includes('immortal_eclipse'));

  const gearGift = receiveOwnerGift(skinGift.save, { kind: 'gear', itemId: 'god_aether_diadem', amount: 1 }, 4050);
  assert.equal(gearGift.ok, true);
  assert.ok(gearGift.save.ownedGear.includes('god_aether_diadem'));

  const shieldGift = receiveOwnerGift(gearGift.save, { kind: 'shield', itemId: 'aether_god_bulwark', amount: 1 }, 4060);
  assert.equal(shieldGift.ok, true);
  assert.ok(shieldGift.save.ownedShields.includes('aether_god_bulwark'));

  const petGift = receiveOwnerGift(shieldGift.save, { kind: 'pet', itemId: 'blood_seraph', amount: 1 }, 4070);
  assert.equal(petGift.ok, true);
  assert.ok(petGift.save.ownedPets.some((p) => p.petId === 'blood_seraph'));
});

test('inventory pet sorting orders by rarity descending', () => {
  const sorted = sortOwnedPets(
    [
      { uid: '1', petId: 'meadow_pup', obtainedAt: 1, level: 1 },
      { uid: '2', petId: 'astral_dragon', obtainedAt: 2, level: 1 },
      { uid: '3', petId: 'granite_golem', obtainedAt: 3, level: 1 },
    ],
    'rarity',
  );
  assert.equal(sorted[0].petId, 'astral_dragon');
  assert.equal(sorted[1].petId, 'granite_golem');
  assert.equal(sorted[2].petId, 'meadow_pup');
});

test('Creator account passcode 202707869 unlocks VIP everything', () => {
  assert.equal(verifyCreatorCode('123456'), false);
  assert.equal(verifyCreatorCode('202707869'), true);

  const initial = createInitialSaveData(3000);
  const vip = createCreatorVipAccount(initial, 3100);
  assert.equal(vip.profileCreated, true);
  assert.equal(vip.isCreatorVip, true);
  assert.equal(vip.displayName, 'CREATOR VIP');
  assert.equal(vip.coins, 999999999);
  assert.equal(vip.gems, 999999);
  assert.equal(vip.level, 99);
  assert.equal(vip.highestCampaignLevel, 51);
  assert.equal(vip.levelStars[50], 3);
  assert.equal(vip.ownedWeapons.length, WEAPON_CATALOG.length);
  assert.equal(vip.ownedPets.length, PET_CATALOG.length);
  assert.equal(vip.ownedSkins.length, SKIN_CATALOG.length);
  assert.equal(vip.ownedGear.length, GEAR_CATALOG.length);
  assert.equal(vip.ownedShields.length, SHIELD_CATALOG.length);
  assert.equal(vip.unlockedIslands.length, ISLAND_CATALOG.length);
  assert.equal(vip.maxEquippedPets, 6);
  assert.equal(vip.equippedPetUids.length, 6);
  assert.equal(vip.pinHash, undefined);
});

test('multi-account vault stores only hashed PINs, includes Creator VIP with passcode lock, and enforces 5-account limit', () => {
  assert.equal(MAX_PLAYER_ACCOUNTS, 5);
  const base = createInitialSaveData(5000);
  let vault = [] as ReturnType<typeof createInitialSaveData>[];

  // Create 4 regular PIN-locked accounts + 1 Creator VIP with custom passcode
  for (let i = 1; i <= 4; i++) {
    const res = createExplorerAccount(
      base,
      `Agent${i}`,
      '#cbd5e1',
      '#1e293b',
      '#0f172a',
      'slayer',
      5000 + i,
      `100${i}`,
      vault.length,
    );
    assert.equal(res.ok, true);
    assert.ok(res.save.pinHash && !res.save.pinHash.includes(`100${i}`));
    const up = upsertAccountInVault(vault, res.save);
    assert.equal(up.ok, true);
    vault = up.vault;
  }

  // Add Creator VIP with custom PIN to the roster (total 5)
  const vipWithPin = createCreatorVipAccount(base, 5020, '7788');
  assert.ok(vipWithPin.pinHash && !vipWithPin.pinHash.includes('7788'));
  const vipUp = upsertAccountInVault(vault, vipWithPin);
  assert.equal(vipUp.ok, true);
  vault = vipUp.vault;
  assert.equal(vault.length, 5);
  assert.equal(vault.some((a) => a.isCreatorVip), true);
  assert.equal(getInitialGamePhase(vipWithPin), 'account');

  // 6th account creation must be blocked
  const sixth = createExplorerAccount(
    base,
    'Agent6',
    '#cbd5e1',
    '#1e293b',
    '#0f172a',
    'slayer',
    5010,
    '9999',
    vault.length,
  );
  assert.equal(sixth.ok, false);
  assert.ok(sixth.error?.includes('5'));

  // Switching to Agent2 with wrong PIN fails; right PIN unlocks Agent2 cleanly
  const target = vault[1];
  assert.equal(verifyAccountPin(target, 'wrong'), false);
  assert.equal(verifyAccountPin(target, '1002'), true);

  const wrongUnlock = unlockAccountFromVault(vault, target.playerId, '0000');
  assert.equal(wrongUnlock.ok, false);

  const rightUnlock = unlockAccountFromVault(vault, target.playerId, '1002');
  assert.equal(rightUnlock.ok, true);
  assert.equal(rightUnlock.account?.displayName, 'Agent2');

  // Unlocking Creator VIP from roster requires its passcode
  const vipEntry = vault.find((a) => a.isCreatorVip)!;
  assert.equal(unlockAccountFromVault(vault, vipEntry.playerId, '0000').ok, false);
  assert.equal(unlockAccountFromVault(vault, vipEntry.playerId, '7788').ok, true);

  // Creator VIP without custom PIN verifies via 202707869 without storing pinHash
  const vipNoCustom = createCreatorVipAccount(base, 5030);
  assert.equal(vipNoCustom.pinHash, undefined);
  assert.equal(verifyAccountPin(vipNoCustom, '202707869'), true);
  assert.equal(verifyAccountPin(vipNoCustom, '1111'), false);

  // Deleting an account requires matching PIN
  const badDel = removeAccountFromVault(vault, target.playerId, '0000');
  assert.equal(badDel.ok, false);
  assert.equal(badDel.vault.length, 5);

  const goodDel = removeAccountFromVault(vault, target.playerId, '1002');
  assert.equal(goodDel.ok, true);
  assert.equal(goodDel.vault.length, 4);
});
