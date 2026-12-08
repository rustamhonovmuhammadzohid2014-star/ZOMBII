import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DAGGER_CATALOG,
  RANGED_WEAPON_CATALOG,
  SHIELD_CATALOG,
  SKIN_CATALOG,
  WEAPON_CATALOG,
} from './catalog';
import {
  BARE_HANDS_WEAPON,
  CAMPAIGN_LEVELS,
  computeDaggerStrikeDamage,
  computeLevelStars,
  computeWeaponStrikeDamage,
  computeZombieCoinDropCount,
  getCampaignLevelConfig,
  resolveActiveWeapon,
} from './combat';
import {
  computePlayerCombatStats,
  createInitialSaveData,
  equipDagger,
  equipWeapon,
  purchaseDagger,
  purchaseShield,
  purchaseSkin,
  purchaseWeapon,
} from './economy';

test('Magazin daggers include 14 blades from 250 to 25,000,000 coins and bare-hands unarmed fallback works', () => {
  assert.equal(DAGGER_CATALOG.length, 14);
  const shopDaggers = DAGGER_CATALOG.filter((d) => d.price > 0);
  assert.equal(shopDaggers.length, 14);
  const minPrice = Math.min(...shopDaggers.map((d) => d.price));
  assert.equal(minPrice, 250);
  const maxPrice = Math.max(...shopDaggers.map((d) => d.price));
  assert.equal(maxPrice, 25000000);

  assert.equal(resolveActiveWeapon('').id, BARE_HANDS_WEAPON.id);
  assert.equal(resolveActiveWeapon(null).id, BARE_HANDS_WEAPON.id);
  assert.ok(computeWeaponStrikeDamage(BARE_HANDS_WEAPON, false, 1) > 0);

  const abilities = new Set(WEAPON_CATALOG.map((w) => w.abilityId));
  assert.equal(abilities.size, WEAPON_CATALOG.length);
  assert.equal(WEAPON_CATALOG.length, 34);

  for (const w of WEAPON_CATALOG) {
    assert.ok(
      computeWeaponStrikeDamage(w, true, 1) > computeWeaponStrikeDamage(w, false, 1),
      `Expected ability damage multiplier > 1 for ${w.id}`,
    );
  }
});

test('All 20 Kamon, Avtomat, Chozma weapons require Lv.50+ and cost expensive Gems up to 50,000', () => {
  assert.equal(RANGED_WEAPON_CATALOG.length, 20);
  const categories = new Set(RANGED_WEAPON_CATALOG.map((w) => w.category));
  assert.ok(categories.has('bow'));
  assert.ok(categories.has('rifle'));
  assert.ok(categories.has('slingshot'));

  for (const w of RANGED_WEAPON_CATALOG) {
    assert.equal(w.requiredLevel, 50);
    assert.equal(w.currency, 'gems');
    assert.ok(w.price >= 1500);
  }
  assert.equal(
    Math.max(...RANGED_WEAPON_CATALOG.map((w) => w.price)),
    50000,
  );

  // Lv.1 player cannot buy Lv.50+ weapons even with gems
  let save = createInitialSaveData(1000);
  save = { ...save, coins: 500000, gems: 5000 };
  const blockedBow = purchaseWeapon(save, 'shadow_hunter_bow', 1100);
  assert.equal(blockedBow.ok, false);

  // Lv.50 player with coins only (0 gems) cannot buy Gems weapon
  save = { ...save, level: 50, gems: 0 };
  const noGems = purchaseWeapon(save, 'shadow_ak_rifle', 1150);
  assert.equal(noGems.ok, false);

  // Lv.50 player with sufficient Gems can buy and equip rifle (1800 Gems) and slingshot (1600 Gems)
  save = { ...save, gems: 5000 };
  const boughtRifle = purchaseWeapon(save, 'shadow_ak_rifle', 1200);
  assert.equal(boughtRifle.ok, true);
  assert.equal(boughtRifle.save.equippedWeaponId, 'shadow_ak_rifle');
  assert.equal(boughtRifle.save.gems, 5000 - 1800);
  assert.equal(boughtRifle.save.coins, 500000);

  const boughtSlingshot = purchaseWeapon(
    boughtRifle.save,
    'titan_stone_slingshot',
    1400,
  );
  assert.equal(boughtSlingshot.ok, true);
  assert.equal(boughtSlingshot.save.gems, 5000 - 1800 - 1600);
  const switchedRifle = equipWeapon(boughtSlingshot.save, 'shadow_ak_rifle');
  assert.equal(switchedRifle.ok, true);
  assert.equal(switchedRifle.save.equippedWeaponId, 'shadow_ak_rifle');

  const rifle = RANGED_WEAPON_CATALOG.find((w) => w.id === 'shadow_ak_rifle')!;
  assert.ok(
    computeWeaponStrikeDamage(rifle, true, 1) >
      computeWeaponStrikeDamage(rifle, false, 1),
  );
});

test('50 Spider-Spiky campaign levels award exactly 1 Gem per clear and include 5 themes, spikes from Lv.2, and Endless mode', () => {
  assert.equal(CAMPAIGN_LEVELS.length, 50);
  const lvl1 = getCampaignLevelConfig(1);
  assert.equal(lvl1.wave1.length + lvl1.wave2.length, 10);
  assert.equal(lvl1.hasSpikes, false);
  assert.equal(lvl1.clearGems, 1);
  assert.ok(lvl1.bossHp >= 300);

  const lvl2 = getCampaignLevelConfig(2);
  assert.equal(lvl2.hasSpikes, true);
  assert.equal(lvl2.clearGems, 1);
  assert.ok(lvl2.spikeCount >= 3);

  const lvl5 = getCampaignLevelConfig(5);
  assert.equal(lvl5.isMajorBoss, true);
  assert.equal(lvl5.clearGems, 1);

  const themes = new Set(CAMPAIGN_LEVELS.map((l) => l.propTheme));
  assert.equal(themes.size, 10);

  const skies = new Set(CAMPAIGN_LEVELS.map((l) => l.skyHex));
  assert.ok(skies.size >= 45, `Expected unique sky colors per level, got ${skies.size}`);

  const endless51 = getCampaignLevelConfig(51);
  assert.equal(endless51.levelNumber, 51);
  assert.equal(endless51.hasSpikes, true);
  assert.equal(endless51.isMajorBoss, true);
  assert.equal(endless51.clearGems, 1);
  assert.ok(endless51.bossHp > CAMPAIGN_LEVELS[49].bossHp);

  assert.equal(computeLevelStars(0.95), 3);
  assert.equal(computeLevelStars(0.55), 2);
  assert.equal(computeLevelStars(0.15), 1);
});

test('18 skins with portraitKey scale Max HP monotonically with animated Coin prices up to 45M', () => {
  assert.equal(SKIN_CATALOG.length, 18);
  for (const s of SKIN_CATALOG) {
    assert.ok(s.portraitKey, `Missing portraitKey on skin ${s.id}`);
  }
  const animatedCoinSkins = SKIN_CATALOG.filter(
    (s) => s.currency === 'coins' && s.animationStyle !== 'none',
  );
  assert.ok(animatedCoinSkins.length >= 10);
  const minAnimPrice = Math.min(...animatedCoinSkins.map((s) => s.price));
  assert.equal(minAnimPrice, 10000);
  assert.equal(
    Math.max(...animatedCoinSkins.map((s) => s.price)),
    45000000,
  );

  for (let i = 1; i < animatedCoinSkins.length; i++) {
    assert.ok(animatedCoinSkins[i].price > animatedCoinSkins[i - 1].price);
    assert.ok(animatedCoinSkins[i].hpBonus > animatedCoinSkins[i - 1].hpBonus);
  }
});

test('purchasing shields and expensive skins increases player Max HP from 100 base', () => {
  let save = createInitialSaveData(1000);
  const baseStats = computePlayerCombatStats(save, 1000);
  assert.equal(baseStats.maxHp, 100);
  assert.equal(baseStats.shieldBlockReduction, 0);

  save = { ...save, coins: 200000 };
  const boughtSkin = purchaseSkin(save, 'inferno_warden', 1100);
  assert.equal(boughtSkin.ok, true);
  const boughtShield = purchaseShield(boughtSkin.save, 'flame_aegis_shield', 1200);
  assert.equal(boughtShield.ok, true);

  const upgradedStats = computePlayerCombatStats(boughtShield.save, 1200);
  assert.equal(upgradedStats.maxHp, 100 + 140 + 190);
  assert.ok(upgradedStats.shieldBlockReduction >= 0.5);
  assert.equal(SHIELD_CATALOG.length, 12);
});

test('regular zombies drop 1 coin and boss zombies drop 10 coins', () => {
  for (const tier of ['small', 'medium', 'large'] as const) {
    assert.equal(computeZombieCoinDropCount(tier, false), 1);
    assert.equal(computeZombieCoinDropCount(tier, true), 10);
  }
  assert.equal(computeZombieCoinDropCount('giant', false), 10);
  assert.equal(computeZombieCoinDropCount('giant', true), 10);
});

test('purchasing and equipping daggers updates player save data and computes ability burst damage', () => {
  let save = createInitialSaveData(1000);
  const cantAfford = purchaseDagger(save, 'flame_dragon_dagger', 1100);
  assert.equal(cantAfford.ok, false);

  save = { ...save, coins: 6000 };
  const boughtStarter = purchaseDagger(save, 'starter_iron_dagger', 1150);
  assert.equal(boughtStarter.ok, true);
  assert.equal(boughtStarter.save.coins, 5750);

  const bought = purchaseDagger(boughtStarter.save, 'flame_dragon_dagger', 1200);
  assert.equal(bought.ok, true);
  assert.equal(bought.save.coins, 750);
  assert.equal(bought.save.equippedDaggerId, 'flame_dragon_dagger');
  assert.equal(bought.save.equippedWeaponId, 'flame_dragon_dagger');
  assert.ok(bought.save.ownedDaggers.includes('flame_dragon_dagger'));

  const switchedBack = equipDagger(bought.save, 'starter_iron_dagger');
  assert.equal(switchedBack.ok, true);
  assert.equal(switchedBack.save.equippedDaggerId, 'starter_iron_dagger');

  const flame = DAGGER_CATALOG.find((d) => d.id === 'flame_dragon_dagger')!;
  assert.ok(
    computeDaggerStrikeDamage(flame, true) >
      computeDaggerStrikeDamage(flame, false),
  );
});
