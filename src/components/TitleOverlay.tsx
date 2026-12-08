import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Backpack,
  BookOpen,
  Check,
  Crown,
  Gift,
  Heart,
  Lock,
  Palette,
  PawPrint,
  Play,
  RotateCcw,
  ScrollText,
  Settings,
  Shield,
  ShoppingBag,
  Skull,
  Star,
  Swords,
  Trophy,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  CAMPAIGN_LEVEL_COUNT,
  CAMPAIGN_LEVELS,
  getCampaignLevelConfig,
} from '../game/combat';
import { t } from '../game/i18n';
import type { GameInviteRecord, MultiplayerMode } from '../game/multiplayer';
import type { MultiplayerEndedInfo } from '../three/BlockverseCanvas';
import type { ActiveModal } from './HudOverlay';
import type { ShopTabId } from './ShopAndInventoryModals';

interface TitleOverlayProps {
  language: string;
  displayName: string;
  isCreatorVip?: boolean;
  savedLevel: number;
  savedCoins: number;
  savedGems: number;
  maxHp: number;
  highestCampaignLevel: number;
  selectedCampaignLevel: number;
  levelStars: Record<number, number>;
  equippedCount: number;
  maxEquippedPets: number;
  claimableQuestsCount: number;
  dailyAvailable: boolean;
  onlineFriendsCount: number;
  unclaimedGiftsCount: number;
  pendingGameInvites?: GameInviteRecord[];
  onAcceptGameInvite?: (invite: GameInviteRecord) => void;
  onDeclineGameInvite?: (inviteId: string) => void;
  onSelectLevel: (levelNum: number) => void;
  onStart: () => void;
  onOpenModal: (modal: ActiveModal, shopTab?: ShopTabId) => void;
  onSwitchAccount: () => void;
}

export function TitleOverlay({
  language,
  displayName,
  isCreatorVip = false,
  savedLevel,
  savedCoins,
  savedGems,
  maxHp,
  highestCampaignLevel,
  selectedCampaignLevel,
  levelStars,
  equippedCount,
  maxEquippedPets,
  claimableQuestsCount,
  dailyAvailable,
  onlineFriendsCount,
  unclaimedGiftsCount,
  pendingGameInvites = [],
  onAcceptGameInvite,
  onDeclineGameInvite,
  onSelectLevel,
  onStart,
  onOpenModal,
  onSwitchAccount,
}: TitleOverlayProps) {
  const [showGuide, setShowGuide] = useState(false);
  const [activeZoneIdx, setActiveZoneIdx] = useState(() =>
    Math.min(
      4,
      Math.floor((Math.min(CAMPAIGN_LEVEL_COUNT, selectedCampaignLevel) - 1) / 10),
    ),
  );

  useEffect(() => {
    if (selectedCampaignLevel <= CAMPAIGN_LEVEL_COUNT) {
      setActiveZoneIdx(
        Math.min(4, Math.floor((selectedCampaignLevel - 1) / 10)),
      );
    }
  }, [selectedCampaignLevel]);

  const currentLevelCfg = getCampaignLevelConfig(selectedCampaignLevel);
  const endlessLevelNum = Math.max(CAMPAIGN_LEVEL_COUNT + 1, highestCampaignLevel);
  const endlessUnlocked = highestCampaignLevel >= CAMPAIGN_LEVEL_COUNT + 1;

  const totalStars = Object.values(levelStars).reduce((acc, s) => acc + s, 0);
  const zoneStart = activeZoneIdx * 10 + 1;
  const zoneLevels = CAMPAIGN_LEVELS.slice(zoneStart - 1, zoneStart + 9);
  const topRow = zoneLevels.slice(0, 5);
  const bottomRow = [...zoneLevels.slice(5, 10)].reverse();

  return (
    <main
      className="fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6 md:p-8 pointer-events-none overflow-y-auto"
      aria-label="BLOCKVERSE Main Lobby"
    >
      {/* Top Bar: BLOCKVERSE Wordmark + Framed Account Status + Guide */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="pointer-events-auto bv-frame-panel rounded-2xl px-3.5 py-2">
          <svg
            viewBox="0 0 400 84"
            className="w-56 sm:w-76 md:w-88 h-auto drop-shadow-[0_4px_0_rgba(4,7,15,0.95)]"
            role="img"
            aria-label="BLOCKVERSE 3D Survival Arena"
          >
            <rect
              x="6"
              y="10"
              width="54"
              height="54"
              rx="10"
              fill="#090d1a"
              stroke="#22d3ee"
              strokeWidth="4"
            />
            <polygon
              points="33,18 49,37 33,56 17,37"
              fill="#e11d48"
              stroke="#fbbf24"
              strokeWidth="2.5"
            />
            <circle cx="33" cy="37" r="6" fill="#22d3ee" />
            <text
              x="76"
              y="49"
              fill="#ffffff"
              stroke="#050812"
              strokeWidth="8"
              paintOrder="stroke fill"
              fontFamily="Outfit, sans-serif"
              fontWeight="800"
              fontSize="41"
              letterSpacing="1.6"
            >
              BLOCKVERSE
            </text>
            <text
              x="78"
              y="72"
              fill="#67e8f9"
              stroke="#050812"
              strokeWidth="2.5"
              paintOrder="stroke fill"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="700"
              fontSize="12"
              letterSpacing="2.4"
            >
              OUTBREAK PROTOCOL · 3D ARENA
            </text>
          </svg>
        </div>

        <div className="pointer-events-auto bv-view-enter flex flex-col items-end gap-2">
          <div className="flex flex-wrap items-center justify-end gap-2">
            <div className="bv-cyan-frame rounded-xl px-3.5 py-2 flex flex-wrap items-center gap-2.5 text-xs font-bold text-slate-200 tabular-nums">
              {isCreatorVip && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/60 text-[10px] font-extrabold text-amber-300 uppercase">
                  <Crown className="w-3 h-3" />
                  VIP
                </span>
              )}
              <span className="text-white font-display text-sm">{displayName}</span>
              <span className="text-slate-600">·</span>
              <span className="text-cyan-300">Lv.{savedLevel}</span>
              <span className="text-slate-600">·</span>
              <span className="text-rose-300 flex items-center gap-1">
                <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-400" />
                {maxHp.toLocaleString()} HP
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-yellow-300">
                {isCreatorVip ? 'VIP · ∞ Coins' : `${savedCoins.toLocaleString()} Coins`}
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-pink-300">
                {isCreatorVip ? 'VIP · ∞ Gems' : `${savedGems.toLocaleString()} Gems`}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <button
              type="button"
              data-open-profile="true"
              onClick={() => onOpenModal('customize')}
              className="bv-btn-3d bv-forged-btn flex items-center gap-1.5 rounded-xl bg-slate-900/95 hover:bg-slate-800 text-slate-200 font-bold text-xs px-3 py-2 border-slate-600 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Palette className="w-3.5 h-3.5 text-pink-300" />
              <span>Profil · {t(language, 'avatar')}</span>
            </button>

            <button
              type="button"
              onClick={onSwitchAccount}
              className="bv-btn-3d bv-forged-btn flex items-center gap-1.5 rounded-xl bg-slate-900/95 hover:bg-slate-800 text-amber-200 font-bold text-xs px-3 py-2 border-amber-500/45 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5 text-amber-300" />
              <span>{t(language, 'switchAccount')}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenModal('settings')}
              className="bv-btn-3d bv-forged-btn flex items-center gap-1.5 rounded-xl bg-slate-900/95 hover:bg-slate-800 text-slate-200 font-bold text-xs px-3 py-2 border-slate-600 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5 text-sky-300" />
              <span>{t(language, 'settings')}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowGuide((v) => !v)}
              className="bv-cyan-frame bv-btn-3d bv-forged-btn flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-cyan-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-cyan-300" />
              <span>{showGuide ? 'Hide Guide' : 'How to Play'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Collapsible Semantic Guide */}
      {showGuide && (
        <section
          aria-label="Game Description and How to Play"
          className="pointer-events-auto bv-frame-panel rounded-2xl p-5 max-w-2xl text-slate-100 space-y-3 my-auto"
        >
          <div className="flex items-center justify-between border-b border-slate-700/80 pb-2.5">
            <h2 className="font-display text-xl font-bold text-white">
              BLOCKVERSE · Survival Arena Guide
            </h2>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="text-xs font-bold text-cyan-300 hover:text-white px-2 py-1 cursor-pointer"
            >
              Close
            </button>
          </div>
          <p className="text-xs sm:text-sm leading-relaxed text-slate-200">
            50 ta Spider-Spiky bosqich (5 ta 10-darajali zona + 51+ Cheksiz rejim)! 2-bosqichdan boshlab maydonda tikan tuzoqlar ([Space] bilan sakrab o‘ting) paydo bo‘ladi va har 5-darajada ulkan Boss kutadi. Magazindan Hanjar, Kamon, Avtomat, Cho‘zma, Odam Jihozlari (Dubulg‘a, Qanot, Jangovar Jihoz), Qalqon va Skinlar sotib oling!
          </p>
          <div className="grid sm:grid-cols-2 gap-3 text-xs text-slate-300">
            <div className="bv-forged-card rounded-xl p-3">
              <div className="font-display text-sm font-bold text-amber-300 mb-1">
                Combat Controls
              </div>
              <ul className="space-y-0.5">
                <li>Move: WASD / Arrows · Shift Sprint · Space Jump</li>
                <li>Attack / Fire: Click or [F] (Hold for Avtomat)</li>
                <li>Weapon Special Skill: Right Click or [Q]</li>
                <li>Shield Guard (Block Damage): Hold [R]</li>
              </ul>
            </div>
            <div className="bv-forged-card rounded-xl p-3">
              <div className="font-display text-sm font-bold text-cyan-300 mb-1">
                Progression & Armory
              </div>
              <ul className="space-y-0.5">
                <li>Remaining HP ≥78% = 3★ · ≥40% = 2★ · Clear = 1★</li>
                <li>Reach Lv.50+ for Bow, Rifle & Slingshot (Gems)</li>
                <li>Equip 3D Odam Jihozlari for extra HP, DMG & Speed</li>
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* Live Incoming Friend Match Invite Banner */}
      {pendingGameInvites.length > 0 && (
        <div className="pointer-events-auto max-w-xl w-full mx-auto my-2 space-y-2">
          {pendingGameInvites.slice(0, 2).map((inv) => (
            <div
              key={inv.id}
              className="bv-hell-frame bv-view-enter rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 border-rose-400/80 shadow-xl"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="bv-slot-frame w-9 h-9 rounded-xl border-rose-400/60 flex items-center justify-center shrink-0">
                  {inv.mode === 'duel' ? (
                    <Swords className="w-4 h-4 text-rose-300" />
                  ) : (
                    <Users className="w-4 h-4 text-cyan-300" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="font-display font-extrabold text-sm text-white flex items-center gap-1.5 truncate">
                    {inv.fromIsVip && (
                      <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    )}
                    <span className="truncate">{inv.fromName}</span>
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/60 text-rose-200 shrink-0">
                      {inv.mode === 'duel'
                        ? '1 vs 1 · Zombisiz'
                        : `Birga Co-op · Lv.${inv.levelNumber}`}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    {inv.mode === 'duel'
                      ? 'Sizni 1 vs 1 duelga chaqirdi!'
                      : 'Sizni zombilarga qarshi birga o‘ynashga chaqirdi!'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onAcceptGameInvite?.(inv)}
                  className="bv-btn-3d bv-btn-animated bv-forged-btn rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs px-3.5 py-2 cursor-pointer flex items-center gap-1.5 border-emerald-200"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Qabul</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeclineGameInvite?.(inv.id)}
                  aria-label="Decline Invite"
                  className="bv-forged-btn rounded-xl bg-slate-900 hover:bg-rose-950 text-slate-300 font-bold text-xs p-2 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Bottom Framed Sanctuary Hub */}
      <div className="flex flex-col items-center gap-3 max-w-5xl w-full mx-auto">
        <div className="pointer-events-auto bv-frame-panel bv-view-enter rounded-2xl p-4 space-y-3 w-full">
          {/* Selected Stage Banner & PLAY */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-rose-400">
                <span>{currentLevelCfg.zoneName}</span>
                <span className="text-slate-600">·</span>
                <span className="text-amber-300 flex items-center gap-1 tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {totalStars}/{CAMPAIGN_LEVEL_COUNT * 3} Stars
                </span>
              </div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-white truncate">
                {currentLevelCfg.name}
              </h2>
              <p className="text-xs text-slate-300 flex flex-wrap items-center gap-2">
                <span>{currentLevelCfg.subtitle}</span>
                {currentLevelCfg.hasSpikes && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-300 bg-amber-500/15 border border-amber-400/50 rounded px-1.5 py-0.5">
                    <AlertTriangle className="w-3 h-3" />
                    Tikan Tuzoqlar
                  </span>
                )}
              </p>
            </div>

            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="bv-btn-3d bv-btn-animated bv-forged-btn bv-pulse-action flex items-center justify-center gap-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-display font-extrabold text-base sm:text-lg px-8 py-3.5 whitespace-nowrap shrink-0 cursor-pointer border-rose-300/60"
            >
              <Play className="w-5 h-5 fill-white" />
              <span>{t(language, 'playLevel')} {selectedCampaignLevel}</span>
            </button>
          </div>

          {/* 5 Campaign Groups (1–50) + 51+ Endless */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {[0, 1, 2, 3, 4].map((idx) => {
              const firstLv = idx * 10 + 1;
              const lastLv = firstLv + 9;
              const zoneUnlocked = highestCampaignLevel >= firstLv;
              const active = activeZoneIdx === idx;
              return (
                <button
                  key={firstLv}
                  type="button"
                  onClick={() => setActiveZoneIdx(idx)}
                  className={`bv-btn-3d rounded-xl px-3 py-1.5 text-xs font-extrabold whitespace-nowrap shrink-0 border-2 flex items-center gap-1.5 cursor-pointer transition-colors ${
                    active
                      ? 'bg-amber-400 text-slate-950 border-amber-200'
                      : zoneUnlocked
                      ? 'bg-slate-900/95 text-slate-100 border-slate-600 hover:border-cyan-400/70'
                      : 'bg-slate-950/90 text-slate-500 border-slate-800 hover:text-slate-300'
                  }`}
                >
                  {!zoneUnlocked && <Lock className="w-3 h-3" />}
                  <span>
                    {firstLv}–{lastLv}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              disabled={!endlessUnlocked}
              onClick={() => onSelectLevel(endlessLevelNum)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shrink-0 border-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                selectedCampaignLevel >= 51
                  ? 'bg-violet-600 text-white border-violet-300'
                  : endlessUnlocked
                  ? 'bg-slate-900/95 text-violet-300 border-violet-500/60 hover:bg-slate-800'
                  : 'bg-slate-950/90 text-slate-500 border-slate-800'
              }`}
            >
              {endlessUnlocked ? (
                <Trophy className="w-3.5 h-3.5" />
              ) : (
                <Lock className="w-3.5 h-3.5" />
              )}
              <span>Endless (51+)</span>
            </button>
          </div>

          {/* Framed Spider-Spiky S-Curve Serpentine 10-Stage Trail */}
          <div className="bv-hell-frame space-y-2 rounded-2xl p-3">
            {/* Top Row: Left -> Right (stages 1..5 of zone) */}
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5 items-center">
              {topRow.map((lvl, idx) => {
                const unlocked = lvl.levelNumber <= highestCampaignLevel;
                const selected = selectedCampaignLevel === lvl.levelNumber;
                const stars = levelStars[lvl.levelNumber] ?? 0;

                return (
                  <div key={lvl.levelNumber} className="relative flex items-center">
                    <button
                      type="button"
                      disabled={!unlocked}
                      onClick={() => onSelectLevel(lvl.levelNumber)}
                      aria-label={`Level ${lvl.levelNumber}${
                        lvl.isMajorBoss ? ' Spider-Spiky Boss' : ''
                      }`}
                      className={`w-full rounded-xl px-2 py-2 border-2 text-left transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        selected
                          ? 'bv-forged-btn bg-amber-400 text-slate-950 border-amber-200 ring-2 ring-amber-300/70'
                          : unlocked
                          ? lvl.isMajorBoss
                            ? 'bv-slot-frame bg-rose-950/85 text-white border-rose-500/70 hover:bg-rose-900/80'
                            : 'bv-slot-frame text-slate-100 border-slate-600 hover:border-cyan-400/70'
                          : 'bv-slot-frame text-slate-500 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-xs font-extrabold tabular-nums">
                        <span>Lv.{lvl.levelNumber}</span>
                        {!unlocked ? (
                          <Lock className="w-3 h-3 shrink-0" />
                        ) : lvl.isMajorBoss ? (
                          <Skull
                            className={`w-3.5 h-3.5 shrink-0 ${
                              selected ? 'text-rose-700' : 'text-rose-400'
                            }`}
                          />
                        ) : null}
                      </div>
                      <div className="flex items-center gap-0.5 mt-1">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={`w-2.5 h-2.5 ${
                              s <= stars
                                ? selected
                                  ? 'fill-slate-950 text-slate-950'
                                  : 'fill-amber-400 text-amber-400'
                                : selected
                                ? 'text-slate-950/35'
                                : 'text-slate-600'
                            }`}
                          />
                        ))}
                      </div>
                    </button>
                    {idx < 4 && (
                      <ArrowRight
                        className="hidden sm:block w-3.5 h-3.5 text-rose-400/70 shrink-0 -mr-1.5 ml-0.5"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                );
              })}
            </div>

            {/* S-Curve Turn Connector */}
            <div className="flex items-center justify-between px-2 text-[10px] font-bold text-slate-300">
              <span>
                {zoneStart === 41
                  ? '50-Daraja: Kamon, Avtomat va Cho‘zma ochiladi!'
                  : `Aether Trail · Bosqich ${zoneStart} → ${zoneStart + 9}`}
              </span>
              <span className="flex items-center gap-1 text-amber-300 pr-3 sm:pr-7">
                <ArrowDown className="w-3.5 h-3.5" />
                <span>Bosqich {zoneStart + 5}</span>
              </span>
            </div>

            {/* Bottom Row: Right -> Left (stages 10..6 displayed left-to-right) */}
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5 items-center">
              {bottomRow.map((lvl, idx) => {
                const unlocked = lvl.levelNumber <= highestCampaignLevel;
                const selected = selectedCampaignLevel === lvl.levelNumber;
                const stars = levelStars[lvl.levelNumber] ?? 0;
                const isLv50Milestone = lvl.levelNumber === 50;

                return (
                  <div key={lvl.levelNumber} className="relative flex items-center">
                    {idx > 0 && (
                      <ArrowLeft
                        className="hidden sm:block w-3.5 h-3.5 text-rose-400/70 shrink-0 -ml-1.5 mr-0.5"
                        aria-hidden="true"
                      />
                    )}
                    <button
                      type="button"
                      disabled={!unlocked}
                      onClick={() => onSelectLevel(lvl.levelNumber)}
                      aria-label={`Level ${lvl.levelNumber}${
                        lvl.isMajorBoss ? ' Spider-Spiky Boss' : ''
                      }`}
                      className={`w-full rounded-xl px-2 py-2 border-2 text-left transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        selected
                          ? 'bv-forged-btn bg-amber-400 text-slate-950 border-amber-200 ring-2 ring-amber-300/70'
                          : unlocked
                          ? isLv50Milestone
                            ? 'bv-slot-frame text-white border-violet-400/75 hover:border-violet-300'
                            : lvl.isMajorBoss
                            ? 'bv-slot-frame text-white border-rose-500/70 hover:border-rose-400'
                            : 'bv-slot-frame text-slate-100 border-slate-600 hover:border-cyan-400/70'
                          : isLv50Milestone
                          ? 'bv-slot-frame text-violet-300 border-violet-500/45'
                          : 'bv-slot-frame text-slate-500 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-xs font-extrabold tabular-nums">
                        <span>
                          Lv.{lvl.levelNumber}
                          {isLv50Milestone ? ' ★' : ''}
                        </span>
                        {!unlocked ? (
                          <Lock className="w-3 h-3 shrink-0" />
                        ) : lvl.isMajorBoss ? (
                          <Skull
                            className={`w-3.5 h-3.5 shrink-0 ${
                              selected ? 'text-rose-700' : 'text-rose-400'
                            }`}
                          />
                        ) : null}
                      </div>
                      <div className="flex items-center gap-0.5 mt-1">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={`w-2.5 h-2.5 ${
                              s <= stars
                                ? selected
                                  ? 'fill-slate-950 text-slate-950'
                                  : 'fill-amber-400 text-amber-400'
                                : selected
                                ? 'text-slate-950/35'
                                : 'text-slate-600'
                            }`}
                          />
                        ))}
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Centered Animated Arcade Lobby Dock */}
        <div className="pointer-events-auto bv-frame-panel bv-view-enter rounded-2xl p-2.5 mx-auto w-fit max-w-full flex flex-wrap items-center justify-center gap-2 bv-dock-stagger">
          <button
            type="button"
            onClick={() => onOpenModal('shop', 'daggers')}
            className="bv-dock-pop bv-btn-3d bv-btn-animated bv-forged-btn flex items-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-xs sm:text-sm px-4 py-2.5 whitespace-nowrap shrink-0 cursor-pointer border-amber-200"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{t(language, 'shop')}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('inventory')}
            className="bv-dock-pop bv-btn-3d bv-forged-btn flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-100 font-bold text-xs sm:text-sm px-3.5 py-2.5 border-cyan-500/45 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Backpack className="w-4 h-4 text-cyan-300" />
            <span>{t(language, 'inventory')}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('pets')}
            className="bv-dock-pop bv-btn-3d bv-forged-btn flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-100 font-bold text-xs sm:text-sm px-3.5 py-2.5 border-emerald-500/45 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <PawPrint className="w-4 h-4 text-emerald-300" />
            <span>
              {t(language, 'pets')} ({equippedCount}/{maxEquippedPets})
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('quests')}
            className="bv-dock-pop bv-btn-3d bv-forged-btn flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-100 font-bold text-xs sm:text-sm px-3.5 py-2.5 border-violet-500/45 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ScrollText className="w-4 h-4 text-violet-300" />
            <span>
              {t(language, 'quests')}
              {claimableQuestsCount > 0 ? ` (${claimableQuestsCount})` : ''}
            </span>
          </button>

          <button
            type="button"
            data-open-friends="true"
            onClick={() => onOpenModal('friends')}
            className="bv-dock-pop bv-btn-3d bv-forged-btn flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-cyan-200 font-bold text-xs sm:text-sm px-3.5 py-2.5 border-cyan-400/55 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Users className="w-4 h-4 text-cyan-300" />
            <span>
              {t(language, 'friends')}
              {onlineFriendsCount > 0 ? ` (${onlineFriendsCount} Online)` : ''}
            </span>
          </button>

          <button
            type="button"
            data-open-owner-gift="true"
            onClick={() => onOpenModal('ownerGift')}
            className={`bv-dock-pop bv-btn-3d bv-forged-btn flex items-center gap-2 rounded-xl font-bold text-xs sm:text-sm px-3.5 py-2.5 whitespace-nowrap shrink-0 cursor-pointer ${
              unclaimedGiftsCount > 0
                ? 'bv-btn-animated bg-amber-500/25 border-amber-300 text-amber-200'
                : 'bg-slate-900 hover:bg-slate-800 text-amber-200 border-amber-500/45'
            }`}
          >
            <Gift className="w-4 h-4 text-amber-300" />
            <span>
              {t(language, 'ownerGift')}
              {unclaimedGiftsCount > 0 ? ` (${unclaimedGiftsCount})` : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('daily')}
            className={`bv-dock-pop bv-btn-3d bv-forged-btn flex items-center gap-2 rounded-xl font-bold text-xs sm:text-sm px-3.5 py-2.5 whitespace-nowrap shrink-0 cursor-pointer ${
              dailyAvailable
                ? 'bv-btn-animated bg-emerald-500/20 border-emerald-400 text-emerald-200'
                : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700'
            }`}
          >
            <Gift className="w-4 h-4 text-emerald-300" />
            <span>{t(language, 'dailyGift')}</span>
          </button>
        </div>
      </div>
    </main>
  );
}

interface LevelVictoryModalProps {
  clearedLevel: number;
  starsEarned: 1 | 2 | 3;
  rewardCoins: number;
  rewardGems: number;
  rewardXp: number;
  nextLevelNumber: number;
  claimableQuestsCount: number;
  onNextLevel: () => void;
  onOpenModal: (modal: ActiveModal, shopTab?: ShopTabId) => void;
  onReturnLobby: () => void;
}

export function LevelVictoryModal({
  clearedLevel,
  starsEarned,
  rewardCoins,
  rewardGems,
  rewardXp,
  nextLevelNumber,
  claimableQuestsCount,
  onNextLevel,
  onOpenModal,
  onReturnLobby,
}: LevelVictoryModalProps) {
  const nextCfg = getCampaignLevelConfig(nextLevelNumber);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Level Complete"
      className="fixed inset-0 z-20 bg-slate-950/80 flex items-center justify-center p-4"
    >
      <div className="bv-cyan-frame bv-view-enter rounded-3xl w-full max-w-lg p-6 sm:p-8 text-center space-y-5">
        <div className="bv-slot-frame mx-auto w-16 h-16 rounded-2xl border-cyan-400/70 flex items-center justify-center">
          <Trophy className="w-9 h-9 text-amber-300" />
        </div>

        <div className="flex items-center justify-center gap-2">
          {[1, 2, 3].map((s) => (
            <Star
              key={s}
              className={`w-7 h-7 ${
                s <= starsEarned
                  ? 'fill-amber-400 text-amber-300'
                  : 'text-slate-600'
              }`}
            />
          ))}
        </div>

        <div className="space-y-1">
          <div className="text-xs font-extrabold uppercase tracking-widest text-cyan-300">
            BOSS DEFEATED · LEVEL {clearedLevel} COMPLETE
          </div>
          <h2 className="font-display text-3xl font-extrabold text-white">
            G‘alaba! Level {clearedLevel} Tugadi!
          </h2>
          <p className="text-xs text-slate-300">
            Keyingi bosqich ochildi: <strong className="text-white">{nextCfg.name}</strong>
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 bv-forged-card rounded-2xl p-4 text-sm">
          <div>
            <div className="text-[11px] text-slate-400">Bonus Coins</div>
            <div className="font-mono-num font-bold text-yellow-300 tabular-nums">
              +{rewardCoins.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Bonus Gems</div>
            <div className="font-mono-num font-bold text-pink-300 tabular-nums">
              +{rewardGems.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Bonus XP</div>
            <div className="font-mono-num font-bold text-sky-300 tabular-nums">
              +{rewardXp.toLocaleString()}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onNextLevel}
          className="bv-btn-3d bv-btn-animated bv-forged-btn w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-extrabold py-3.5 text-base flex items-center justify-center gap-2 cursor-pointer border-emerald-200"
        >
          <Play className="w-5 h-5 fill-slate-950" />
          <span>Keyingi Level ({nextLevelNumber}-Bosqich)</span>
        </button>

        {/* Quick Post-Level Upgrades */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => onOpenModal('shop', 'daggers')}
            className="bv-btn-3d bv-forged-btn rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold py-2.5 text-xs flex items-center justify-center gap-1.5 cursor-pointer border-amber-200"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Magazin</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenModal('inventory')}
            className="bv-btn-3d bv-forged-btn rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Shield className="w-3.5 h-3.5 text-sky-300" />
            <span>Inventory</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenModal('pets')}
            className="bv-btn-3d bv-forged-btn rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <PawPrint className="w-3.5 h-3.5 text-emerald-300" />
            <span>Pets</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenModal('quests')}
            className="bv-btn-3d bv-forged-btn rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ScrollText className="w-3.5 h-3.5 text-violet-300" />
            <span>Quests{claimableQuestsCount > 0 ? ` (${claimableQuestsCount})` : ''}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onReturnLobby}
          className="bv-forged-btn w-full rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold py-2.5 text-xs cursor-pointer"
        >
          Bosh Menyuga Qaytish (Lobby)
        </button>
      </div>
    </div>
  );
}

interface LevelDefeatModalProps {
  levelNumber: number;
  onRetry: () => void;
  onOpenShop: () => void;
  onReturnLobby: () => void;
}

export function LevelDefeatModal({
  levelNumber,
  onRetry,
  onOpenShop,
  onReturnLobby,
}: LevelDefeatModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Defeated"
      className="fixed inset-0 z-20 bg-slate-950/85 flex items-center justify-center p-4"
    >
      <div className="bv-hell-frame bv-view-enter rounded-3xl w-full max-w-md p-6 sm:p-8 text-center space-y-5">
        <div className="bv-slot-frame mx-auto w-16 h-16 rounded-2xl border-rose-500/65 flex items-center justify-center">
          <Skull className="w-9 h-9 text-rose-400" />
        </div>
        <div className="space-y-1">
          <h2 className="font-display text-3xl font-extrabold text-white">
            Mag‘lubiyat!
          </h2>
          <p className="text-xs text-slate-300">
            {levelNumber}-bosqich zombilari yoki tikan tuzoqlar sizni yengdi. Magazindan kuchliroq qurol, jihoz, qalqon yoki skin oling!
          </p>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onRetry}
            className="bv-btn-3d bv-btn-animated bv-forged-btn w-full rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-display font-extrabold py-3 text-sm flex items-center justify-center gap-2 cursor-pointer border-rose-300/60"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Qayta Urinish (Level {levelNumber})</span>
          </button>

          <button
            type="button"
            onClick={onOpenShop}
            className="bv-btn-3d bv-forged-btn w-full rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold py-3 text-sm flex items-center justify-center gap-2 cursor-pointer border-amber-200"
          >
            <Swords className="w-4 h-4" />
            <span>Magazin (Qurol, Jihoz, Skin)</span>
          </button>

          <button
            type="button"
            onClick={onReturnLobby}
            className="bv-forged-btn w-full rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 font-bold py-2.5 text-xs cursor-pointer"
          >
            Bosh Menyuga Qaytish
          </button>
        </div>
      </div>
    </div>
  );
}

interface MultiplayerResultModalProps {
  mode: MultiplayerMode;
  myUid: string;
  endedInfo: MultiplayerEndedInfo;
  onRematch: () => void;
  onReturnLobby: () => void;
}

export function MultiplayerResultModal({
  mode,
  myUid,
  endedInfo,
  onRematch,
  onReturnLobby,
}: MultiplayerResultModalProps) {
  const isVictory =
    endedInfo.outcome === 'coop_victory' ||
    endedInfo.outcome === 'peer_left' ||
    (endedInfo.outcome === 'duel_ko' && endedInfo.winnerUid === myUid);

  const iAmReady = endedInfo.rematchReadyUids.includes(myUid);
  const readyCount = endedInfo.rematchReadyUids.length;
  const peerLeft = endedInfo.outcome === 'peer_left';

  const heading = peerLeft
    ? 'Do‘stingiz Arenadan Chiqdi'
    : mode === 'duel'
    ? isVictory
      ? '1 vs 1 G‘alaba!'
      : '1 vs 1 Mag‘lubiyat!'
    : isVictory
    ? 'Co-op G‘alaba!'
    : 'Co-op Mag‘lubiyat!';

  const subtitle = peerLeft
    ? `${endedInfo.peerName} jangni tark etdi.`
    : mode === 'duel'
    ? isVictory
      ? `Siz ${endedInfo.peerName} ni yengdingiz!`
      : `${endedInfo.peerName} bu jangda g‘olib bo‘ldi.`
    : isVictory
    ? `Siz va ${endedInfo.peerName} barcha zombilarni va Bossni yengdingiz!`
    : `Zombilar ikkalangizni ham yengdi. Yana urinib ko‘ring!`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Multiplayer Match Result"
      className="fixed inset-0 z-20 bg-slate-950/85 flex items-center justify-center p-4"
    >
      <div
        className={`${
          isVictory ? 'bv-cyan-frame' : 'bv-hell-frame'
        } bv-view-enter rounded-3xl w-full max-w-md p-6 sm:p-8 text-center space-y-5`}
      >
        <div
          className={`bv-slot-frame mx-auto w-16 h-16 rounded-2xl flex items-center justify-center ${
            isVictory ? 'border-cyan-400/70' : 'border-rose-500/65'
          }`}
        >
          {isVictory ? (
            <Trophy className="w-9 h-9 text-amber-300" />
          ) : (
            <Skull className="w-9 h-9 text-rose-400" />
          )}
        </div>

        <div className="space-y-1">
          <div className="text-[11px] font-extrabold uppercase tracking-widest text-cyan-300">
            {mode === 'duel' ? '1 vs 1 DUEL · ZOMBISIZ ZONA' : 'BIRGA CO-OP · ZOMBI ARENA'}
          </div>
          <h2 className="font-display text-3xl font-extrabold text-white">
            {heading}
          </h2>
          <p className="text-xs text-slate-300">{subtitle}</p>
        </div>

        <div className="grid grid-cols-2 gap-3 bv-forged-card rounded-2xl p-4 text-sm">
          <div>
            <div className="text-[11px] text-slate-400">Siz</div>
            <div className="font-mono-num font-bold text-emerald-300 text-lg tabular-nums">
              {endedInfo.myKills} {mode === 'duel' ? 'KO' : 'Kill'}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400 truncate">
              {endedInfo.peerName}
            </div>
            <div className="font-mono-num font-bold text-amber-300 text-lg tabular-nums">
              {endedInfo.peerKills} {mode === 'duel' ? 'KO' : 'Kill'}
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          {!peerLeft && (
            <button
              type="button"
              disabled={iAmReady}
              onClick={onRematch}
              className="bv-btn-3d bv-btn-animated bv-forged-btn w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-extrabold py-3 text-sm flex items-center justify-center gap-2 cursor-pointer border-emerald-200 disabled:opacity-65"
            >
              <RotateCcw className="w-4 h-4" />
              <span>
                {iAmReady
                  ? `Do‘st kutilmoqda (${readyCount}/2)...`
                  : readyCount > 0
                  ? 'Qayta O‘ynash (Do‘st tayyor! 1/2)'
                  : 'Qayta O‘ynash (Rematch)'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onReturnLobby}
            className="bv-forged-btn w-full rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 font-bold py-2.5 text-xs cursor-pointer"
          >
            Lobbyga Qaytish
          </button>
        </div>
      </div>
    </div>
  );
}
