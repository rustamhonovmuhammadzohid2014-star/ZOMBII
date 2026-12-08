import {
  Crosshair,
  Crown,
  Gem,
  Heart,
  Lock,
  Shield,
  Sparkles,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import {
  DAGGER_CATALOG,
  EGG_CATALOG,
  GEAR_CATALOG,
  PET_CATALOG,
  PET_MAP,
  RANGED_WEAPON_CATALOG,
  RARITY_STYLES,
  SHIELD_CATALOG,
  SKIN_CATALOG,
  WEAPON_CATALOG,
} from '../game/catalog';
import {
  meetsLevelRequirement,
  sortOwnedPets,
  type PetSortMode,
} from '../game/economy';
import type {
  CharacterGearDefinition,
  GearSlot,
  PlayerSaveData,
  ShieldDefinition,
  WeaponCategory,
  WeaponDefinition,
} from '../game/types';
import { SKIN_PORTRAITS } from './skinPortraits';

export type ShopTabId =
  | 'daggers'
  | 'ranged'
  | 'skins'
  | 'gear'
  | 'shields'
  | 'eggs';

const WEAPON_CATEGORY_LABELS: Record<WeaponCategory, string> = {
  dagger: 'Hanjar',
  bow: 'Kamon',
  rifle: 'Avtomat',
  slingshot: 'Cho‘zma',
};

const GEAR_SLOT_LABELS: Record<GearSlot, string> = {
  helm: 'Dubulg‘a & Toj',
  cloak: 'Qanot & Plash',
  relic: 'Jangovar Jihoz',
};

const TIER_BADGE_COLORS: Record<string, { text: string; bg: string; border: string }> = {
  Common: { text: '#cbd5e1', bg: 'rgba(51, 65, 85, 0.45)', border: 'rgba(148, 163, 184, 0.4)' },
  Uncommon: { text: '#4ade80', bg: 'rgba(6, 78, 59, 0.45)', border: 'rgba(74, 222, 128, 0.45)' },
  Rare: { text: '#38bdf8', bg: 'rgba(12, 74, 110, 0.5)', border: 'rgba(56, 189, 248, 0.55)' },
  Epic: { text: '#c084fc', bg: 'rgba(88, 28, 135, 0.5)', border: 'rgba(192, 132, 252, 0.55)' },
  Legendary: { text: '#fbbf24', bg: 'rgba(120, 53, 15, 0.5)', border: 'rgba(251, 191, 36, 0.6)' },
  Mythic: { text: '#fb7185', bg: 'rgba(136, 19, 55, 0.55)', border: 'rgba(251, 113, 133, 0.65)' },
  Astral: { text: '#22d3ee', bg: 'rgba(8, 51, 68, 0.65)', border: 'rgba(34, 211, 238, 0.72)' },
  Immortal: { text: '#fef08a', bg: 'rgba(127, 29, 29, 0.68)', border: 'rgba(251, 191, 36, 0.82)' },
};

function TierBadge({ tier }: { tier?: string }) {
  const label = tier ?? 'Rare';
  const style = TIER_BADGE_COLORS[label] ?? TIER_BADGE_COLORS.Rare;
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider border"
      style={{
        color: style.text,
        backgroundColor: style.bg,
        borderColor: style.border,
      }}
    >
      {label}
    </span>
  );
}

function WeaponIllustration({ weapon }: { weapon: WeaponDefinition }) {
  const primary = weapon.bladeColor;
  const edge = weapon.edgeColor;
  const guard = weapon.guardColor;
  const glow = weapon.glowColor;
  const gradId = `glow-${weapon.id}`;

  const isShadowCrest =
    weapon.style === 'shadow_blade' ||
    weapon.style === 'abyssal_blade' ||
    weapon.style === 'immortal_blade' ||
    weapon.style === 'celestial';

  return (
    <div
      className="bv-slot-frame w-20 h-20 shrink-0 rounded-xl flex items-center justify-center relative overflow-hidden"
      style={{
        borderColor: `${glow}88`,
        boxShadow: `inset 0 0 18px ${glow}2c, inset 0 0 0 2px rgba(4, 7, 15, 0.92)`,
      }}
    >
      <svg viewBox="0 0 80 80" className="w-16 h-16">
        <defs>
          <radialGradient id={gradId} cx="50%" cy="45%" r="50%">
            <stop offset="0%" stopColor={glow} stopOpacity="0.45" />
            <stop offset="100%" stopColor={glow} stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="40" cy="40" r="34" fill={`url(#${gradId})`} />

        {weapon.category === 'bow' ? (
          <g transform="rotate(-22 40 40)">
            <line x1="31" y1="10" x2="23" y2="40" stroke="#e2e8f0" strokeWidth="1.6" />
            <line x1="23" y1="40" x2="31" y2="70" stroke="#e2e8f0" strokeWidth="1.6" />
            <path
              d="M31 10 Q56 26 49 40 Q56 54 31 70"
              fill="none"
              stroke={primary}
              strokeWidth="5.5"
              strokeLinecap="round"
            />
            <path
              d="M31 10 Q56 26 49 40 Q56 54 31 70"
              fill="none"
              stroke={edge}
              strokeWidth="2"
              strokeLinecap="round"
            />
            <rect
              x="44"
              y="34"
              width="7"
              height="12"
              rx="2.5"
              fill={weapon.hiltColor}
              stroke={guard}
              strokeWidth="1.2"
            />
            <line x1="22" y1="40" x2="66" y2="40" stroke={guard} strokeWidth="2.4" />
            <polygon points="72,40 62,34.5 64,40 62,45.5" fill={edge} stroke="#0f172a" strokeWidth="1" />
          </g>
        ) : weapon.category === 'rifle' ? (
          <g transform="rotate(-18 40 40)">
            <polygon points="10,38 22,36 22,46 11,48" fill={weapon.hiltColor} stroke="#0f172a" strokeWidth="1.4" />
            <rect x="21" y="34" width="30" height="10" rx="2" fill={primary} stroke={edge} strokeWidth="1.4" />
            <rect x="51" y="36.5" width="20" height="4.5" rx="1.5" fill={edge} stroke="#0f172a" strokeWidth="1.2" />
            <polygon points="26,44 32,44 29,57 23,57" fill={weapon.hiltColor} stroke="#0f172a" strokeWidth="1.2" />
            <path d="M39 44 L45 44 L49 58 L42 60 Z" fill={guard} stroke="#0f172a" strokeWidth="1.3" />
            <rect x="29" y="28" width="14" height="5" rx="1.5" fill={glow} stroke="#0f172a" strokeWidth="1.2" />
          </g>
        ) : weapon.category === 'slingshot' ? (
          <g transform="rotate(-14 40 40)">
            <line x1="24" y1="20" x2="40" y2="46" stroke={edge} strokeWidth="2.4" />
            <line x1="56" y1="20" x2="40" y2="46" stroke={edge} strokeWidth="2.4" />
            <circle cx="40" cy="46" r="7.5" fill={glow} stroke={guard} strokeWidth="2" />
            <path
              d="M40 68 L40 41 L24 19 M40 41 L56 19"
              fill="none"
              stroke={primary}
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M40 68 L40 41 L24 19 M40 41 L56 19"
              fill="none"
              stroke={guard}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        ) : (
          <g transform="rotate(-36 40 40)">
            <polygon points="40,72 35,66 40,61 45,66" fill={edge} stroke="#0f172a" strokeWidth="1.5" />
            <rect x="37" y="48" width="6" height="14" rx="2" fill={weapon.hiltColor} stroke="#0f172a" strokeWidth="1.5" />
            {weapon.style !== 'iron' && (
              <>
                <polygon points="23,43 36,46 34,50 20,48" fill={guard} stroke="#0f172a" strokeWidth="1.2" />
                <polygon points="57,43 44,46 46,50 60,48" fill={guard} stroke="#0f172a" strokeWidth="1.2" />
              </>
            )}
            <rect x="28" y="45" width="24" height="5" rx="2" fill={guard} stroke="#0f172a" strokeWidth="1.5" />
            {weapon.style === 'venom' ? (
              <path
                d="M40 8 L46 18 L37 26 L46 34 L36 42 L44 45 L36 45 L34 38 L42 30 L34 22 Z"
                fill={primary}
                stroke={edge}
                strokeWidth="1.6"
              />
            ) : weapon.style === 'storm' ? (
              <>
                <polygon points="35,12 39,18 39,45 34,45" fill={primary} stroke={edge} strokeWidth="1.4" />
                <polygon points="45,7 48,18 46,45 41,45 41,16" fill={edge} stroke={glow} strokeWidth="1.2" />
              </>
            ) : isShadowCrest ? (
              <>
                <circle cx="40" cy="33" r="10.5" fill="none" stroke={edge} strokeWidth="2.2" />
                <polygon points="40,6 47,20 44,45 36,45 33,20" fill={primary} stroke={edge} strokeWidth="1.8" />
                <line x1="40" y1="10" x2="40" y2="44" stroke={glow} strokeWidth="2" />
              </>
            ) : (
              <>
                <polygon points="40,7 47,19 45,45 35,45 33,19" fill={primary} stroke={edge} strokeWidth="1.6" />
                <line x1="40" y1="11" x2="40" y2="44" stroke={edge} strokeWidth="2" />
              </>
            )}
            <circle cx="40" cy="47.5" r="2.8" fill={edge} stroke="#0f172a" strokeWidth="1" />
          </g>
        )}
      </svg>
    </div>
  );
}

function ShieldIllustration({ shield }: { shield: ShieldDefinition }) {
  return (
    <div
      className="bv-slot-frame w-20 h-20 shrink-0 rounded-xl flex items-center justify-center relative overflow-hidden"
      style={{
        borderColor: `${shield.glowColor}88`,
        boxShadow: `inset 0 0 18px ${shield.glowColor}2a, inset 0 0 0 2px rgba(4, 7, 15, 0.92)`,
      }}
    >
      <svg viewBox="0 0 80 80" className="w-16 h-16">
        <path
          d="M16 14 H64 V42 C64 56 40 69 40 69 C40 69 16 56 16 42 Z"
          fill={shield.primaryColor}
          stroke={shield.rimColor}
          strokeWidth="4"
        />
        <polygon points="40,24 50,38 40,52 30,38" fill={shield.glowColor} stroke="#0f172a" strokeWidth="2" />
      </svg>
    </div>
  );
}

function GearIllustration({ gear }: { gear: CharacterGearDefinition }) {
  const gradId = `gear-glow-${gear.id}`;
  return (
    <div
      className="bv-slot-frame w-20 h-20 shrink-0 rounded-xl flex items-center justify-center relative overflow-hidden"
      style={{
        borderColor: `${gear.glowColor}88`,
        boxShadow: `inset 0 0 18px ${gear.glowColor}2c, inset 0 0 0 2px rgba(4, 7, 15, 0.92)`,
      }}
    >
      <svg viewBox="0 0 80 80" className="w-16 h-16">
        <defs>
          <radialGradient id={gradId} cx="50%" cy="48%" r="50%">
            <stop offset="0%" stopColor={gear.glowColor} stopOpacity="0.48" />
            <stop offset="100%" stopColor={gear.glowColor} stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="40" cy="40" r="34" fill={`url(#${gradId})`} />

        {gear.slot === 'helm' ? (
          <g>
            {/* Horns / Crown spikes */}
            <polygon points="18,34 11,12 27,24" fill={gear.accentColor} stroke="#090d16" strokeWidth="1.5" />
            <polygon points="62,34 69,12 53,24" fill={gear.accentColor} stroke="#090d16" strokeWidth="1.5" />
            <polygon points="40,11 46,24 34,24" fill={gear.glowColor} stroke="#090d16" strokeWidth="1.3" />
            {/* Helmet Dome */}
            <path
              d="M22 30 C22 18 58 18 58 30 L60 56 L46 62 L34 62 L20 56 Z"
              fill={gear.primaryColor}
              stroke={gear.accentColor}
              strokeWidth="2.2"
            />
            {/* Glowing Visor Slit */}
            <polygon points="27,40 40,45 53,40 51,47 40,51 29,47" fill={gear.glowColor} />
          </g>
        ) : gear.slot === 'cloak' ? (
          <g>
            {/* Left & Right Wings / Mantle */}
            <polygon
              points="38,34 10,16 14,36 22,52 38,44"
              fill={gear.primaryColor}
              stroke={gear.accentColor}
              strokeWidth="2"
            />
            <polygon
              points="42,34 70,16 66,36 58,52 42,44"
              fill={gear.primaryColor}
              stroke={gear.accentColor}
              strokeWidth="2"
            />
            <polygon points="36,36 16,24 22,44" fill={gear.glowColor} opacity="0.6" />
            <polygon points="44,36 64,24 58,44" fill={gear.glowColor} opacity="0.6" />
            <rect x="35" y="28" width="10" height="32" rx="3" fill={gear.primaryColor} stroke={gear.accentColor} strokeWidth="2" />
            <circle cx="40" cy="36" r="4.5" fill={gear.glowColor} />
          </g>
        ) : (
          <g>
            {/* Pauldrons + Orbiting Aether Relic Core */}
            <polygon points="12,34 26,24 30,44 16,48" fill={gear.primaryColor} stroke={gear.accentColor} strokeWidth="2" />
            <polygon points="68,34 54,24 50,44 64,48" fill={gear.primaryColor} stroke={gear.accentColor} strokeWidth="2" />
            <polygon points="40,18 54,40 40,62 26,40" fill={gear.primaryColor} stroke={gear.accentColor} strokeWidth="2.5" />
            <polygon points="40,26 48,40 40,54 32,40" fill={gear.glowColor} />
            <circle cx="20" cy="20" r="4" fill={gear.glowColor} />
            <circle cx="60" cy="20" r="4" fill={gear.glowColor} />
          </g>
        )}
      </svg>
    </div>
  );
}

interface ShopModalProps {
  save: PlayerSaveData;
  initialTab?: ShopTabId;
  onClose: () => void;
  onBuyWeapon: (weaponId: string) => void;
  onBuyGear: (gearId: string) => void;
  onBuyShield: (shieldId: string) => void;
  onBuyEgg: (eggId: string) => void;
  onBuySkin: (skinId: string) => void;
}

export function ShopModal({
  save,
  initialTab = 'daggers',
  onClose,
  onBuyWeapon,
  onBuyGear,
  onBuyShield,
  onBuyEgg,
  onBuySkin,
}: ShopModalProps) {
  const [tab, setTab] = useState<ShopTabId>(initialTab);
  const [rangedFilter, setRangedFilter] = useState<
    'all' | 'bow' | 'rifle' | 'slingshot'
  >('all');
  const [gearFilter, setGearFilter] = useState<'all' | GearSlot>('all');

  const isVip = Boolean(save.isCreatorVip);
  const filteredRanged = RANGED_WEAPON_CATALOG.filter(
    (w) => rangedFilter === 'all' || w.category === rangedFilter,
  );
  const filteredGear = GEAR_CATALOG.filter(
    (g) => gearFilter === 'all' || g.slot === gearFilter,
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Armory and Magazin"
      className="fixed inset-0 z-30 bg-slate-950/88 flex items-center justify-center p-3 sm:p-6"
    >
      <div className="bv-frame-panel bv-view-enter rounded-2xl w-full max-w-5xl max-h-[89vh] flex flex-col overflow-hidden">
        {/* Framed Armory Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b-2 border-slate-800/95 bg-slate-950/90">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                BLOCKVERSE · MAGAZIN
              </h2>
              {isVip && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/60 text-[10px] font-extrabold tracking-wider text-amber-300 uppercase">
                  <Crown className="w-3 h-3" />
                  VIP
                </span>
              )}
            </div>
            <div className="text-xs text-slate-400 flex flex-wrap items-center gap-3 tabular-nums">
              <span className="text-amber-300 font-bold">
                {isVip ? 'VIP · ∞ Coins' : `${save.coins.toLocaleString()} Coins`}
              </span>
              <span aria-hidden="true" className="text-slate-600">
                |
              </span>
              <span className="text-pink-300 font-bold flex items-center gap-1">
                <Gem className="w-3.5 h-3.5 text-pink-400" />
                {isVip ? 'VIP · ∞ Gems' : `${save.gems.toLocaleString()} Gems`}
              </span>
              <span aria-hidden="true" className="text-slate-600">
                |
              </span>
              <span className="text-cyan-300 font-semibold">
                Level {save.level} · Bosqich {save.highestCampaignLevel}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Magazin"
            className="bv-btn-3d bv-forged-btn rounded-xl bg-slate-900 hover:bg-slate-800 p-2.5 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Framed Category Navigation Tabs */}
        <div className="flex items-center gap-1.5 px-6 py-3 bg-slate-950/95 border-b-2 border-slate-800/95 overflow-x-auto">
          {(
            [
              ['daggers', `Hanjarlar (${DAGGER_CATALOG.length})`],
              ['ranged', `Kamon · Avtomat (${RANGED_WEAPON_CATALOG.length})`],
              ['skins', `Skinlar (${SKIN_CATALOG.length})`],
              ['gear', `Odam Jihozlari (${GEAR_CATALOG.length})`],
              ['shields', `Qalqonlar (${SHIELD_CATALOG.length})`],
              ['eggs', `Pet Eggs (${EGG_CATALOG.length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-extrabold tracking-wide whitespace-nowrap shrink-0 cursor-pointer border-2 transition-all ${
                tab === id
                  ? 'bg-cyan-500/15 text-cyan-200 border-cyan-400/80 shadow-[inset_0_0_12px_rgba(34,211,238,0.2)]'
                  : 'bg-slate-900/75 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="p-6 overflow-y-auto bv-scroll grid sm:grid-cols-2 gap-4">
          {tab === 'daggers' &&
            DAGGER_CATALOG.map((dagger) => {
              const owned = save.ownedWeapons.includes(dagger.id);
              const equipped = save.equippedWeaponId === dagger.id;
              const canAfford = isVip || save.coins >= dagger.price;

              return (
                <article
                  key={dagger.id}
                  className="bv-forged-card rounded-xl p-4 flex flex-col justify-between gap-3.5"
                  style={{
                    borderColor: equipped ? dagger.glowColor : undefined,
                  }}
                >
                  <div className="flex items-start gap-3.5">
                    <WeaponIllustration weapon={dagger} />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <TierBadge tier={dagger.tierLabel} />
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Hanjar
                          </span>
                        </div>
                        <span className="font-mono-num text-[11px] font-bold text-amber-300 tabular-nums">
                          {owned
                            ? 'Olingan'
                            : `${dagger.price.toLocaleString()} Coins`}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-extrabold text-white leading-tight">
                        {dagger.name}
                      </h3>
                      <p className="text-xs text-slate-400 leading-snug">
                        {dagger.description}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-mono-num font-bold tabular-nums text-slate-300">
                        <span className="text-rose-400">DMG {dagger.damage}</span>
                        <span className="text-slate-600">·</span>
                        <span className="text-sky-300">RNG {dagger.range}m</span>
                        <span className="text-slate-600">·</span>
                        <span className="text-emerald-300">
                          CD {dagger.abilityCooldown}s
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="bv-slot-frame rounded-lg px-3 py-2 text-xs">
                    <div
                      className="font-display font-bold flex items-center gap-1.5 text-[11px] uppercase tracking-wide"
                      style={{ color: dagger.edgeColor }}
                    >
                      <Swords className="w-3.5 h-3.5 shrink-0" />
                      <span>[Q] {dagger.abilityName}</span>
                    </div>
                    <p className="text-slate-400 text-[11px] mt-0.5 leading-snug">
                      {dagger.abilityDescription}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={!owned && !canAfford}
                    onClick={() => onBuyWeapon(dagger.id)}
                    className={`bv-btn-3d bv-forged-btn w-full rounded-lg py-2.5 px-4 font-display font-extrabold text-xs uppercase tracking-wider cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      equipped
                        ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                        : owned
                        ? 'bg-slate-800 hover:bg-slate-700 text-white border-slate-600'
                        : canAfford
                        ? 'bv-btn-animated bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-200'
                        : 'bg-slate-900 text-slate-500 border-slate-800'
                    }`}
                  >
                    {equipped
                      ? 'Jihozlangan'
                      : owned
                      ? 'Taqish (Equip)'
                      : `Sotib Olish · ${dagger.price.toLocaleString()} Coins`}
                  </button>
                </article>
              );
            })}

          {tab === 'ranged' && (
            <>
              <div className="sm:col-span-2 bv-cyan-frame rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      ['all', `Hammasi (${RANGED_WEAPON_CATALOG.length})`],
                      [
                        'bow',
                        `Kamon (${RANGED_WEAPON_CATALOG.filter((w) => w.category === 'bow').length})`,
                      ],
                      [
                        'rifle',
                        `Avtomat (${RANGED_WEAPON_CATALOG.filter((w) => w.category === 'rifle').length})`,
                      ],
                      [
                        'slingshot',
                        `Cho‘zma (${RANGED_WEAPON_CATALOG.filter((w) => w.category === 'slingshot').length})`,
                      ],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setRangedFilter(id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer border transition-colors ${
                        rangedFilter === id
                          ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/80'
                          : 'bg-slate-900/80 text-slate-400 border-slate-700 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="text-[11px] font-semibold text-pink-300 tabular-nums flex items-center gap-1.5">
                  <Gem className="w-3.5 h-3.5 text-pink-400" />
                  <span>
                    {isVip
                      ? 'VIP Arsenal · Barchasi ochiq'
                      : `Lv.50+ & Gems bilan sotib olinadi · Sizda: Lv.${save.level}`}
                  </span>
                </div>
              </div>

              {filteredRanged.map((weapon) => {
                const owned = save.ownedWeapons.includes(weapon.id);
                const equipped = save.equippedWeaponId === weapon.id;
                const levelMet = meetsLevelRequirement(
                  save,
                  weapon.requiredLevel,
                );
                const canAfford =
                  isVip ||
                  (weapon.currency === 'gems'
                    ? save.gems >= weapon.price
                    : save.coins >= weapon.price);
                const canBuy = levelMet && canAfford;
                const currencyLabel =
                  weapon.currency === 'gems' ? 'Gems' : 'Coins';

                return (
                  <article
                    key={weapon.id}
                    className="bv-forged-card rounded-xl p-4 flex flex-col justify-between gap-3.5"
                    style={{
                      borderColor: equipped
                        ? weapon.glowColor
                        : !levelMet
                        ? 'rgba(225, 29, 72, 0.48)'
                        : undefined,
                    }}
                  >
                    <div className="flex items-start gap-3.5">
                      <WeaponIllustration weapon={weapon} />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
                          <div className="flex items-center gap-1.5">
                            <TierBadge tier={weapon.tierLabel} />
                            <span className="uppercase tracking-wider text-slate-400 text-[10px]">
                              {WEAPON_CATEGORY_LABELS[weapon.category]}
                              {weapon.autoFire ? ' · Auto' : ''}
                            </span>
                          </div>
                          <span
                            className={`font-mono-num tabular-nums flex items-center gap-1 ${
                              levelMet ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {!levelMet && <Lock className="w-3 h-3" />}
                            Lv.{weapon.requiredLevel}+
                          </span>
                        </div>
                        <h3 className="font-display text-base font-extrabold text-white leading-tight">
                          {weapon.name}
                        </h3>
                        <p className="text-xs text-slate-400 leading-snug">
                          {weapon.description}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-mono-num font-bold tabular-nums">
                          <span className="text-rose-400">DMG {weapon.damage}</span>
                          <span className="text-slate-600">·</span>
                          <span className="text-sky-300">RNG {weapon.range}m</span>
                          <span className="text-slate-600">·</span>
                          <span className="text-emerald-300">
                            Rate {weapon.attackCooldown}s
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="bv-slot-frame rounded-lg px-3 py-2 text-xs">
                      <div
                        className="font-display font-bold flex items-center gap-1.5 text-[11px] uppercase tracking-wide"
                        style={{ color: weapon.edgeColor }}
                      >
                        <Crosshair className="w-3.5 h-3.5 shrink-0" />
                        <span>[Q] {weapon.abilityName}</span>
                      </div>
                      <p className="text-slate-400 text-[11px] mt-0.5 leading-snug">
                        {weapon.abilityDescription}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={!owned && !canBuy}
                      onClick={() => onBuyWeapon(weapon.id)}
                      className={`bv-btn-3d bv-forged-btn w-full rounded-lg py-2.5 px-4 font-display font-extrabold text-xs uppercase tracking-wider cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 ${
                        equipped
                          ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                          : owned
                          ? 'bg-slate-800 hover:bg-slate-700 text-white border-slate-600'
                          : canBuy
                          ? 'bv-btn-animated bg-pink-600 hover:bg-pink-500 text-white border-pink-300/70'
                          : 'bg-slate-900 text-slate-500 border-slate-800'
                      }`}
                    >
                      {!owned && <Gem className="w-3.5 h-3.5 shrink-0" />}
                      <span>
                        {equipped
                          ? 'Jihozlangan'
                          : owned
                          ? 'Taqish (Equip)'
                          : !levelMet
                          ? `Lv.${weapon.requiredLevel}+ Kerak · ${weapon.price.toLocaleString()} ${currencyLabel}`
                          : `Sotib Olish · ${weapon.price.toLocaleString()} ${currencyLabel}`}
                      </span>
                    </button>
                  </article>
                );
              })}
            </>
          )}

          {tab === 'skins' &&
            SKIN_CATALOG.map((skin) => {
              const owned = save.ownedSkins.includes(skin.id);
              const equipped = save.appearance.equippedSkinId === skin.id;
              const canAfford =
                isVip ||
                (skin.currency === 'coins'
                  ? save.coins >= skin.price
                  : save.gems >= skin.price);
              const isAnimated = skin.animationStyle !== 'none';

              return (
                <article
                  key={skin.id}
                  className="bv-forged-card rounded-xl p-4 flex flex-col justify-between gap-4"
                  style={{
                    borderColor: equipped ? skin.accentColor : undefined,
                  }}
                >
                  <div className="flex items-start gap-4">
                    <div
                      className="bv-slot-frame w-20 h-24 rounded-xl shrink-0 overflow-hidden relative bg-slate-950"
                      style={{
                        borderColor: skin.accentColor,
                        boxShadow: isAnimated
                          ? `0 0 18px ${skin.accentColor}55, inset 0 0 0 2px rgba(4, 7, 15, 0.9)`
                          : undefined,
                      }}
                    >
                      <img
                        src={SKIN_PORTRAITS[skin.portraitKey ?? 'initiate']}
                        alt={skin.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                      <span
                        className="absolute inset-x-0 bottom-0 h-1"
                        style={{ backgroundColor: skin.accentColor }}
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
                        <div className="flex items-center gap-1.5">
                          <TierBadge tier={skin.tierLabel} />
                          <span className="text-[10px] text-slate-400 uppercase tracking-wider">
                            {isAnimated ? '3D Aura' : 'Armor'}
                          </span>
                        </div>
                        <span className="text-rose-400 flex items-center gap-1 tabular-nums">
                          <Heart className="w-3 h-3 fill-rose-500" />+
                          {skin.hpBonus.toLocaleString()} Max HP
                        </span>
                      </div>
                      <h3 className="font-display text-base font-extrabold text-white leading-tight">
                        {skin.name}
                      </h3>
                      <p className="text-xs text-slate-400 leading-snug">
                        {skin.description}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!owned && !canAfford}
                    onClick={() => onBuySkin(skin.id)}
                    className={`bv-btn-3d bv-forged-btn w-full rounded-lg py-2.5 px-4 font-display font-extrabold text-xs uppercase tracking-wider cursor-pointer disabled:opacity-45 ${
                      equipped
                        ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                        : owned
                        ? 'bg-slate-800 hover:bg-slate-700 text-white border-slate-600'
                        : canAfford
                        ? 'bv-btn-animated bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-200'
                        : 'bg-slate-900 text-slate-500 border-slate-800'
                    }`}
                  >
                    {equipped
                      ? 'Jihozlangan'
                      : owned
                      ? 'Kiyish (Equip)'
                      : `Ochish · ${skin.price.toLocaleString()} ${
                          skin.currency === 'coins' ? 'Coins' : 'Gems'
                        }`}
                  </button>
                </article>
              );
            })}

          {tab === 'gear' && (
            <>
              <div className="sm:col-span-2 bv-hell-frame rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      ['all', `Hammasi (${GEAR_CATALOG.length})`],
                      ['helm', 'Dubulg‘a & Toj'],
                      ['cloak', 'Qanot & Plash'],
                      ['relic', 'Jangovar Jihoz'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setGearFilter(id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer border transition-colors ${
                        gearFilter === id
                          ? 'bg-rose-500/25 text-rose-100 border-rose-400/80'
                          : 'bg-slate-900/80 text-slate-400 border-slate-700 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="text-[11px] font-semibold text-amber-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>3D Odam Jihozlari · HP, DMG & Tezlik</span>
                </div>
              </div>

              {filteredGear.map((gear) => {
                const owned = save.ownedGear.includes(gear.id);
                const equipped =
                  save.equippedGear.helmId === gear.id ||
                  save.equippedGear.cloakId === gear.id ||
                  save.equippedGear.relicId === gear.id;
                const canAfford =
                  isVip ||
                  (gear.currency === 'coins'
                    ? save.coins >= gear.price
                    : save.gems >= gear.price);

                return (
                  <article
                    key={gear.id}
                    className="bv-forged-card rounded-xl p-4 flex flex-col justify-between gap-3.5"
                    style={{
                      borderColor: equipped ? gear.glowColor : undefined,
                    }}
                  >
                    <div className="flex items-start gap-3.5">
                      <GearIllustration gear={gear} />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
                          <div className="flex items-center gap-1.5">
                            <TierBadge tier={gear.tierLabel} />
                            <span className="text-[10px] uppercase tracking-wider text-slate-400">
                              {GEAR_SLOT_LABELS[gear.slot]}
                            </span>
                          </div>
                          <span className="font-mono-num text-amber-300 tabular-nums">
                            {owned
                              ? 'Olingan'
                              : `${gear.price.toLocaleString()} ${
                                  gear.currency === 'coins' ? 'Coins' : 'Gems'
                                }`}
                          </span>
                        </div>
                        <h3 className="font-display text-base font-extrabold text-white leading-tight">
                          {gear.name}
                        </h3>
                        <p className="text-xs text-slate-400 leading-snug">
                          {gear.description}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-mono-num font-bold tabular-nums">
                          <span className="text-rose-400 flex items-center gap-1">
                            <Heart className="w-3 h-3 fill-rose-500" />+
                            {gear.hpBonus} HP
                          </span>
                          <span className="text-slate-600">·</span>
                          <span className="text-amber-300 flex items-center gap-1">
                            <Swords className="w-3 h-3" />+
                            {Math.round(gear.damageBonus * 100)}% DMG
                          </span>
                          <span className="text-slate-600">·</span>
                          <span className="text-cyan-300 flex items-center gap-1">
                            <Zap className="w-3 h-3" />+
                            {Math.round(gear.speedBonus * 100)}% SPD
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!owned && !canAfford}
                      onClick={() => onBuyGear(gear.id)}
                      className={`bv-btn-3d bv-forged-btn w-full rounded-lg py-2.5 px-4 font-display font-extrabold text-xs uppercase tracking-wider cursor-pointer disabled:opacity-45 ${
                        equipped
                          ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                          : owned
                          ? 'bg-slate-800 hover:bg-slate-700 text-white border-slate-600'
                          : canAfford
                          ? gear.currency === 'gems'
                            ? 'bv-btn-animated bg-pink-600 hover:bg-pink-500 text-white border-pink-300/70'
                            : 'bv-btn-animated bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-200'
                          : 'bg-slate-900 text-slate-500 border-slate-800'
                      }`}
                    >
                      {equipped
                        ? 'Jihozlangan (Yechish)'
                        : owned
                        ? 'Taqish (Equip)'
                        : `Sotib Olish · ${gear.price.toLocaleString()} ${
                            gear.currency === 'coins' ? 'Coins' : 'Gems'
                          }`}
                    </button>
                  </article>
                );
              })}
            </>
          )}

          {tab === 'shields' &&
            SHIELD_CATALOG.map((shield) => {
              const owned = save.ownedShields.includes(shield.id);
              const equipped = save.equippedShieldId === shield.id;
              const canAfford = isVip || save.coins >= shield.price;

              return (
                <article
                  key={shield.id}
                  className="bv-forged-card rounded-xl p-4 flex flex-col justify-between gap-4"
                  style={{
                    borderColor: equipped ? shield.glowColor : undefined,
                  }}
                >
                  <div className="flex items-start gap-3.5">
                    <ShieldIllustration shield={shield} />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <div className="flex items-center gap-1.5">
                          <TierBadge tier={shield.tierLabel} />
                          <span className="text-[10px] text-slate-400 uppercase tracking-wider">
                            Qalqon
                          </span>
                        </div>
                        <span className="font-mono-num text-amber-300 tabular-nums">
                          {owned
                            ? 'Olingan'
                            : `${shield.price.toLocaleString()} Coins`}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-extrabold text-white leading-tight">
                        {shield.name}
                      </h3>
                      <p className="text-xs text-slate-400 leading-snug">
                        {shield.description}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-mono-num font-bold tabular-nums">
                        <span className="text-rose-400 flex items-center gap-1">
                          <Heart className="w-3 h-3 fill-rose-500" />+
                          {shield.hpBonus.toLocaleString()} HP
                        </span>
                        <span className="text-slate-600">·</span>
                        <span className="text-sky-300 flex items-center gap-1">
                          <Shield className="w-3 h-3" />
                          {Math.round(shield.blockReduction * 100)}% Block [R]
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!owned && !canAfford}
                    onClick={() => onBuyShield(shield.id)}
                    className={`bv-btn-3d bv-forged-btn w-full rounded-lg py-2.5 px-4 font-display font-extrabold text-xs uppercase tracking-wider cursor-pointer disabled:opacity-45 ${
                      equipped
                        ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                        : owned
                        ? 'bg-slate-800 hover:bg-slate-700 text-white border-slate-600'
                        : canAfford
                        ? 'bv-btn-animated bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-200'
                        : 'bg-slate-900 text-slate-500 border-slate-800'
                    }`}
                  >
                    {equipped
                      ? 'Jihozlangan'
                      : owned
                      ? 'Taqish (Equip)'
                      : `Sotib Olish · ${shield.price.toLocaleString()} Coins`}
                  </button>
                </article>
              );
            })}

          {tab === 'eggs' &&
            EGG_CATALOG.map((egg) => {
              const canAfford =
                isVip ||
                (egg.currency === 'coins'
                  ? save.coins >= egg.price
                  : save.gems >= egg.price);
              const totalW = egg.pool.reduce((a, b) => a + b.weight, 0);
              return (
                <article
                  key={egg.id}
                  className="bv-forged-card rounded-xl p-4 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start gap-4">
                    <div
                      className="bv-slot-frame w-16 h-16 shrink-0 flex items-center justify-center rounded-xl"
                      style={{ borderColor: `${egg.spotColor}88` }}
                    >
                      <svg viewBox="0 0 60 72" className="w-10 h-12">
                        <ellipse
                          cx="30"
                          cy="39"
                          rx="22"
                          ry="27"
                          fill={egg.shellColor}
                          stroke="#0f172a"
                          strokeWidth="3.5"
                        />
                        <circle cx="22" cy="30" r="4.5" fill={egg.spotColor} />
                        <circle cx="38" cy="44" r="5.5" fill={egg.spotColor} />
                      </svg>
                    </div>
                    <div className="space-y-1">
                      <h3 className="font-display text-base font-extrabold text-white">
                        {egg.name}
                      </h3>
                      <p className="text-xs text-slate-400">{egg.description}</p>
                      <div className="pt-1 flex flex-wrap gap-x-2 gap-y-1 text-[11px]">
                        {egg.pool.slice(0, 4).map((entry) => {
                          const p = PET_MAP[entry.petId];
                          const pct = Math.round((entry.weight / totalW) * 100);
                          return (
                            <span
                              key={entry.petId}
                              style={{ color: RARITY_STYLES[p.rarity].color }}
                            >
                              {p.name} ({pct}%)
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuyEgg(egg.id)}
                    className={`bv-btn-3d bv-forged-btn w-full rounded-lg py-2.5 px-4 font-display font-extrabold text-xs uppercase tracking-wider cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      canAfford
                        ? egg.currency === 'gems'
                          ? 'bv-btn-animated bg-pink-600 hover:bg-pink-500 text-white border-pink-300/70'
                          : 'bv-btn-animated bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-200'
                        : 'bg-slate-900 text-slate-500 border-slate-800'
                    }`}
                  >
                    Tuxum Ochish · {egg.price.toLocaleString()}{' '}
                    {egg.currency === 'coins' ? 'Coins' : 'Gems'}
                  </button>
                </article>
              );
            })}
        </div>
      </div>
    </div>
  );
}

interface InventoryModalProps {
  save: PlayerSaveData;
  onClose: () => void;
  onTogglePet: (uid: string) => void;
  onEquipSkin: (skinId: string) => void;
  onEquipWeapon: (weaponId: string) => void;
  onEquipGear: (gearId: string) => void;
  onEquipShield: (shieldId: string) => void;
}

export function InventoryModal({
  save,
  onClose,
  onTogglePet,
  onEquipSkin,
  onEquipWeapon,
  onEquipGear,
  onEquipShield,
}: InventoryModalProps) {
  const [tab, setTab] = useState<
    'pets' | 'weapons' | 'gear' | 'shields' | 'skins'
  >('pets');
  const [sortBy, setSortBy] = useState<PetSortMode>('rarity');

  const sortedPets = sortOwnedPets(save.ownedPets, sortBy);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Inventory"
      className="fixed inset-0 z-30 bg-slate-950/88 flex items-center justify-center p-3 sm:p-6"
    >
      <div className="bv-frame-panel bv-view-enter rounded-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b-2 border-slate-800 bg-slate-950/90">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white">
              INVENTAR · EQUIP & PETS
            </h2>
            <p className="text-xs text-slate-400 tabular-nums">
              Petlar: {save.equippedPetUids.length}/{save.maxEquippedPets} ·
              Qurollar: {save.ownedWeapons.length}/{WEAPON_CATALOG.length} ·
              Jihozlar: {save.ownedGear.length}/{GEAR_CATALOG.length}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Inventory"
            className="bv-btn-3d bv-forged-btn rounded-xl bg-slate-900 hover:bg-slate-800 p-2.5 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 bg-slate-950/95 border-b-2 border-slate-800">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {(
              [
                ['pets', 'Pets'],
                ['weapons', 'Qurollar'],
                ['gear', 'Odam Jihozlari'],
                ['shields', 'Qalqonlar'],
                ['skins', 'Skinlar'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer border-2 transition-colors ${
                  tab === id
                    ? 'bg-cyan-500/15 text-cyan-200 border-cyan-400/80'
                    : 'bg-slate-900/75 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'pets' && (
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-300">
              <span>Saralash:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as PetSortMode)}
                className="bg-slate-900 border-2 border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
              >
                <option value="rarity">Rarity</option>
                <option value="bonus">Coin Bonus</option>
                <option value="name">Name</option>
                <option value="newest">Newest</option>
              </select>
            </label>
          )}
        </div>

        <div className="p-6 overflow-y-auto bv-scroll">
          {tab === 'pets' && (
            sortedPets.length === 0 ? (
              <div className="bv-forged-card rounded-2xl p-8 text-center space-y-2">
                <p className="font-display text-lg font-bold text-white">
                  Hali Petlar yo‘q
                </p>
                <p className="text-xs text-slate-400">
                  Janglarda Coin va Gem yig‘ib, Magazindan Pet Eggs oching!
                </p>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {sortedPets.map((owned) => {
                  const def = PET_MAP[owned.petId];
                  if (!def) return null;
                  const equipped = save.equippedPetUids.includes(owned.uid);
                  const rStyle = RARITY_STYLES[def.rarity];

                  return (
                    <article
                      key={owned.uid}
                      className="bv-forged-card rounded-xl p-4 flex flex-col justify-between gap-3"
                      style={{
                        borderColor: equipped
                          ? 'rgba(52, 211, 153, 0.8)'
                          : rStyle.border,
                      }}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span
                            className="text-[11px] font-bold uppercase tracking-wider"
                            style={{ color: rStyle.color }}
                          >
                            {def.rarity}
                          </span>
                          <span className="text-[11px] text-slate-400 font-mono-num">
                            Lv.{owned.level}
                          </span>
                        </div>
                        <h3 className="font-display text-base font-bold text-white">
                          {def.name}
                        </h3>
                        <div className="text-xs text-slate-300 tabular-nums">
                          +{Math.round(def.coinMultiplier * 100)}% Coins · +
                          {Math.round(def.xpMultiplier * 100)}% XP
                          {def.damageBonus
                            ? ` · +${Math.round(def.damageBonus * 100)}% DMG`
                            : ''}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onTogglePet(owned.uid)}
                        className={`bv-btn-3d bv-forged-btn w-full rounded-lg py-2 text-xs font-extrabold uppercase tracking-wider cursor-pointer ${
                          equipped
                            ? 'bg-rose-600/90 hover:bg-rose-500 text-white border-rose-300/60'
                            : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-200'
                        }`}
                      >
                        {equipped ? 'Yechish' : 'Jihozlash'}
                      </button>
                    </article>
                  );
                })}
              </div>
            )
          )}

          {tab === 'weapons' && (
            save.ownedWeapons.length === 0 ? (
              <div className="bv-forged-card rounded-2xl p-8 text-center space-y-2">
                <p className="font-display text-lg font-bold text-white">
                  Hali Qurollar olinmagan
                </p>
                <p className="text-xs text-slate-400">
                  Magazindan Hanjar, Kamon, Avtomat yoki Cho‘zma sotib oling!
                </p>
              </div>
            ) : (
            <div className="grid sm:grid-cols-2 gap-3.5">
              {WEAPON_CATALOG.filter((w) => save.ownedWeapons.includes(w.id)).map(
                (weapon) => {
                  const equipped = save.equippedWeaponId === weapon.id;
                  return (
                    <article
                      key={weapon.id}
                      className="bv-forged-card rounded-xl p-4 flex flex-col justify-between gap-3"
                      style={{
                        borderColor: equipped ? weapon.glowColor : undefined,
                      }}
                    >
                      <div className="flex items-start gap-3">
                        <WeaponIllustration weapon={weapon} />
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            <TierBadge tier={weapon.tierLabel} />
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                              {WEAPON_CATEGORY_LABELS[weapon.category]}
                            </span>
                          </div>
                          <h3 className="font-display font-bold text-white">
                            {weapon.name}
                          </h3>
                          <div className="text-xs font-mono-num font-semibold text-rose-400 tabular-nums">
                            DMG {weapon.damage} · {weapon.abilityName} (
                            {weapon.abilityCooldown}s)
                          </div>
                          <p className="text-xs text-slate-400">
                            {weapon.abilityDescription}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onEquipWeapon(weapon.id)}
                        className={`bv-btn-3d bv-forged-btn w-full rounded-lg py-2 text-xs font-extrabold uppercase tracking-wider cursor-pointer ${
                          equipped
                            ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                            : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-600'
                        }`}
                      >
                        {equipped
                          ? 'Jihozlangan'
                          : `Taqish (${WEAPON_CATEGORY_LABELS[weapon.category]})`}
                      </button>
                    </article>
                  );
                },
              )}
            </div>
            )
          )}

          {tab === 'gear' && (
            <>
              {save.ownedGear.length === 0 ? (
                <div className="bv-forged-card rounded-2xl p-8 text-center space-y-2">
                  <p className="font-display text-lg font-bold text-white">
                    Hali Odam Jihozlari olinmagan
                  </p>
                  <p className="text-xs text-slate-400">
                    Magazindan Dubulg‘a, Qanot yoki Jangovar Jihoz sotib oling!
                  </p>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3.5">
                  {GEAR_CATALOG.filter((g) => save.ownedGear.includes(g.id)).map(
                    (gear) => {
                      const equipped =
                        save.equippedGear.helmId === gear.id ||
                        save.equippedGear.cloakId === gear.id ||
                        save.equippedGear.relicId === gear.id;
                      return (
                        <article
                          key={gear.id}
                          className="bv-forged-card rounded-xl p-4 flex flex-col justify-between gap-3"
                          style={{
                            borderColor: equipped ? gear.glowColor : undefined,
                          }}
                        >
                          <div className="flex items-start gap-3">
                            <GearIllustration gear={gear} />
                            <div className="space-y-1">
                              <div className="flex items-center gap-1.5">
                                <TierBadge tier={gear.tierLabel} />
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                  {GEAR_SLOT_LABELS[gear.slot]}
                                </span>
                              </div>
                              <h3 className="font-display font-bold text-white">
                                {gear.name}
                              </h3>
                              <div className="text-xs font-mono-num font-semibold text-amber-300 tabular-nums">
                                +{gear.hpBonus} HP · +
                                {Math.round(gear.damageBonus * 100)}% DMG · +
                                {Math.round(gear.speedBonus * 100)}% SPD
                              </div>
                              <p className="text-xs text-slate-400">
                                {gear.description}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onEquipGear(gear.id)}
                            className={`bv-btn-3d bv-forged-btn w-full rounded-lg py-2 text-xs font-extrabold uppercase tracking-wider cursor-pointer ${
                              equipped
                                ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                                : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-600'
                            }`}
                          >
                            {equipped ? 'Yechish (Unequip)' : 'Taqish (Equip)'}
                          </button>
                        </article>
                      );
                    },
                  )}
                </div>
              )}
            </>
          )}

          {tab === 'shields' && (
            save.ownedShields.length === 0 ? (
              <div className="bv-forged-card rounded-2xl p-8 text-center space-y-2">
                <p className="font-display text-lg font-bold text-white">
                  Hali Qalqonlar olinmagan
                </p>
                <p className="text-xs text-slate-400">
                  Magazindan Qalqon sotib olib himoyangizni kuchaytiring!
                </p>
              </div>
            ) : (
            <div className="grid sm:grid-cols-2 gap-3.5">
              {SHIELD_CATALOG.filter((s) => save.ownedShields.includes(s.id)).map(
                (shield) => {
                  const equipped = save.equippedShieldId === shield.id;
                  return (
                    <article
                      key={shield.id}
                      className="bv-forged-card rounded-xl p-4 flex flex-col justify-between gap-3"
                      style={{
                        borderColor: equipped ? shield.glowColor : undefined,
                      }}
                    >
                      <div className="flex items-start gap-3">
                        <ShieldIllustration shield={shield} />
                        <div className="space-y-1">
                          <TierBadge tier={shield.tierLabel} />
                          <h3 className="font-display font-bold text-white">
                            {shield.name}
                          </h3>
                          <div className="text-xs font-mono-num font-semibold text-sky-300 tabular-nums">
                            +{shield.hpBonus.toLocaleString()} Max HP ·{' '}
                            {Math.round(shield.blockReduction * 100)}% Block
                          </div>
                          <p className="text-xs text-slate-400">
                            {shield.description}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onEquipShield(shield.id)}
                        className={`bv-btn-3d bv-forged-btn w-full rounded-lg py-2 text-xs font-extrabold uppercase tracking-wider cursor-pointer ${
                          equipped
                            ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                            : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-600'
                        }`}
                      >
                        {equipped ? 'Jihozlangan' : 'Qalqonni Taqish'}
                      </button>
                    </article>
                  );
                },
              )}
            </div>
            )
          )}

          {tab === 'skins' && (
            save.ownedSkins.length === 0 ? (
              <div className="bv-forged-card rounded-2xl p-8 text-center space-y-2">
                <p className="font-display text-lg font-bold text-white">
                  Hali Skinlar olinmagan
                </p>
                <p className="text-xs text-slate-400">
                  Magazindan rasmli 3D Skinlar sotib olib Max HP oshiring!
                </p>
              </div>
            ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {SKIN_CATALOG.filter((s) => save.ownedSkins.includes(s.id)).map(
                (skin) => {
                  const equipped = save.appearance.equippedSkinId === skin.id;
                  return (
                    <article
                      key={skin.id}
                      className="bv-forged-card rounded-xl p-4 flex flex-col justify-between gap-3"
                      style={{
                        borderColor: equipped ? skin.accentColor : undefined,
                      }}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className="bv-slot-frame w-16 h-20 rounded-xl shrink-0 overflow-hidden bg-slate-950"
                          style={{ borderColor: skin.accentColor }}
                        >
                          <img
                            src={SKIN_PORTRAITS[skin.portraitKey ?? 'initiate']}
                            alt={skin.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-top"
                          />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <TierBadge tier={skin.tierLabel} />
                          <h3 className="font-display font-bold text-white leading-tight">
                            {skin.name}
                          </h3>
                          <div className="text-xs font-bold text-rose-400 tabular-nums">
                            +{skin.hpBonus.toLocaleString()} Max HP
                          </div>
                          <p className="text-xs text-slate-400 leading-snug">
                            {skin.description}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onEquipSkin(skin.id)}
                        className={`bv-btn-3d bv-forged-btn w-full rounded-lg py-2 text-xs font-extrabold uppercase tracking-wider cursor-pointer ${
                          equipped
                            ? 'bg-cyan-400 text-slate-950 border-cyan-200'
                            : 'bg-slate-800 hover:bg-slate-700 text-white border-slate-600'
                        }`}
                      >
                        {equipped ? 'Jihozlangan' : 'Kiyish'}
                      </button>
                    </article>
                  );
                },
              )}
            </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}

interface PetsCodexModalProps {
  save: PlayerSaveData;
  onClose: () => void;
  onTogglePet: (uid: string) => void;
}

export function PetsCodexModal({
  save,
  onClose,
  onTogglePet,
}: PetsCodexModalProps) {
  const discoveredIds = new Set(save.ownedPets.map((p) => p.petId));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pets and Collection Codex"
      className="fixed inset-0 z-30 bg-slate-950/88 flex items-center justify-center p-3 sm:p-6"
    >
      <div className="bv-frame-panel bv-view-enter rounded-2xl w-full max-w-4xl max-h-[86vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b-2 border-slate-800 bg-slate-950/90">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white">
              PET SQUAD & {PET_CATALOG.length}-PET CODEX
            </h2>
            <p className="text-xs text-slate-400 tabular-nums">
              Discovered {discoveredIds.size}/{PET_CATALOG.length} Species ·
              Equipped {save.equippedPetUids.length}/{save.maxEquippedPets}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Pets"
            className="bv-btn-3d bv-forged-btn rounded-xl bg-slate-900 hover:bg-slate-800 p-2.5 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto bv-scroll space-y-6">
          <section>
            <h3 className="font-display text-xs font-bold text-cyan-300 uppercase tracking-wider mb-3">
              Active Equipped Squad ({save.equippedPetUids.length}/
              {save.maxEquippedPets})
            </h3>
            <div className="grid sm:grid-cols-3 gap-3">
              {save.equippedPetUids.map((uid) => {
                const owned = save.ownedPets.find((p) => p.uid === uid);
                if (!owned) return null;
                const def = PET_MAP[owned.petId];
                if (!def) return null;
                return (
                  <div
                    key={uid}
                    className="bv-cyan-frame rounded-xl p-3.5 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div
                        className="text-[11px] font-bold"
                        style={{ color: RARITY_STYLES[def.rarity].color }}
                      >
                        {def.rarity}
                      </div>
                      <div className="font-display font-bold text-white text-sm">
                        {def.name}
                      </div>
                      <div className="text-[11px] text-amber-300 tabular-nums">
                        +{Math.round(def.coinMultiplier * 100)}% Coins
                        {def.damageBonus
                          ? ` · +${Math.round(def.damageBonus * 100)}% DMG`
                          : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onTogglePet(uid)}
                      className="bv-btn-3d bv-forged-btn rounded-lg bg-slate-800 hover:bg-rose-600 text-xs font-bold px-2.5 py-1.5 text-slate-200 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          <section>
            <h3 className="font-display text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
              All {PET_CATALOG.length} Original Blockverse Pets
            </h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {PET_CATALOG.map((pet) => {
                const ownedList = save.ownedPets.filter(
                  (p) => p.petId === pet.id,
                );
                const unlocked = ownedList.length > 0;
                const rStyle = RARITY_STYLES[pet.rarity];
                return (
                  <article
                    key={pet.id}
                    className="bv-forged-card rounded-xl p-3.5"
                    style={{
                      borderColor: unlocked
                        ? rStyle.border
                        : 'rgba(51, 65, 85, 0.5)',
                      opacity: unlocked ? 1 : 0.72,
                    }}
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                      <span style={{ color: rStyle.color }}>{pet.rarity}</span>
                      <span className="text-slate-400 tabular-nums">
                        {unlocked ? `Bor x${ownedList.length}` : 'Ochilmagan'}
                      </span>
                    </div>
                    <div className="font-display font-bold text-white">
                      {pet.name}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {pet.description}
                    </p>
                    <div className="text-xs text-amber-300 mt-2 font-semibold tabular-nums">
                      +{Math.round(pet.coinMultiplier * 100)}% Coins · +
                      {Math.round(pet.xpMultiplier * 100)}% XP
                      {pet.damageBonus
                        ? ` · +${Math.round(pet.damageBonus * 100)}% DMG`
                        : ''}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
