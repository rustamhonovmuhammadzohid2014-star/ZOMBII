import { useEffect, useState } from 'react';
import {
  Crosshair,
  Crown,
  Heart,
  KeyRound,
  Pause,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SHIELD_MAP } from '../game/catalog';
import { resolveActiveWeapon } from '../game/combat';
import type { SecretInteractKind, SecretInteractZone } from '../game/physics';
import type {
  BossHudInfo,
  MultiplayerHudUpdate,
} from '../three/BlockverseCanvas';

export type ActiveModal =
  | null
  | 'inventory'
  | 'shop'
  | 'pets'
  | 'quests'
  | 'settings'
  | 'daily'
  | 'customize'
  | 'friends'
  | 'ownerGift';

interface HudOverlayProps {
  campaignLevelNumber: number;
  campaignLevelName: string;
  waveStageIndex: 1 | 2 | 3;
  waveStageLabel: string;
  zombiesRemaining: number;
  bossInfo: BossHudInfo | null;
  coins: number;
  gems: number;
  isCreatorVip?: boolean;
  playerHp: number;
  maxPlayerHp: number;
  equippedWeaponId: string;
  temporaryWeaponId: string | null;
  equippedShieldId: string;
  shieldBlocking: boolean;
  abilityRemainingSec: number;
  abilityTotalSec: number;
  coinMultiplier: number;
  soundEnabled: boolean;
  toastMessage: string | null;
  onToggleSound: () => void;
  onPause: () => void;
  onTriggerAttack: () => void;
  onAttackHoldChange: (held: boolean) => void;
  onTriggerAbility: () => void;
  onShieldBlockChange: (blocking: boolean) => void;
  touchControlsVisible?: boolean;
  nearbySecret?: SecretInteractZone | null;
  onTriggerSecretInteract?: (kind: SecretInteractKind) => void;
  multiplayerHud?: MultiplayerHudUpdate | null;
}

export function HudOverlay({
  campaignLevelNumber,
  campaignLevelName,
  waveStageIndex,
  waveStageLabel,
  zombiesRemaining,
  bossInfo,
  coins,
  gems,
  isCreatorVip = false,
  playerHp,
  maxPlayerHp,
  equippedWeaponId,
  temporaryWeaponId,
  equippedShieldId,
  shieldBlocking,
  abilityRemainingSec,
  abilityTotalSec,
  coinMultiplier,
  soundEnabled,
  toastMessage,
  onToggleSound,
  onPause,
  onTriggerAttack,
  onAttackHoldChange,
  onTriggerAbility,
  onShieldBlockChange,
  touchControlsVisible = false,
  nearbySecret = null,
  onTriggerSecretInteract,
  multiplayerHud = null,
}: HudOverlayProps) {
  const hpPct = Math.min(
    100,
    Math.max(0, Math.round((playerHp / Math.max(1, maxPlayerHp)) * 100)),
  );
  const [trailHpPct, setTrailHpPct] = useState(hpPct);
  useEffect(() => {
    if (hpPct >= trailHpPct) {
      setTrailHpPct(hpPct);
      return;
    }
    const id = window.setTimeout(() => setTrailHpPct(hpPct), 260);
    return () => window.clearTimeout(id);
  }, [hpPct, trailHpPct]);

  const bossPct = bossInfo
    ? Math.max(0, Math.min(100, Math.round((bossInfo.hp / Math.max(1, bossInfo.maxHp)) * 100)))
    : 0;
  const [trailBossPct, setTrailBossPct] = useState(bossPct);
  useEffect(() => {
    if (!bossInfo || bossPct >= trailBossPct) {
      setTrailBossPct(bossPct);
      return;
    }
    const id = window.setTimeout(() => setTrailBossPct(bossPct), 280);
    return () => window.clearTimeout(id);
  }, [bossInfo, bossPct, trailBossPct]);

  const lowHpDanger = hpPct > 0 && hpPct <= 35;

  const activeWeaponId = temporaryWeaponId ?? equippedWeaponId;
  const weapon = resolveActiveWeapon(activeWeaponId);
  const shield = equippedShieldId ? SHIELD_MAP[equippedShieldId] : undefined;
  const isRanged = weapon.category !== 'dagger';
  const attackLabel = weapon.autoFire
    ? 'Avto-O‘t [F]'
    : isRanged
    ? 'Otish [F]'
    : weapon.id
    ? 'Zarba [F]'
    : 'Musht [F]';
  const weaponColor = weapon.edgeColor;
  const weaponGlow = weapon.glowColor;

  const abilityReady = abilityRemainingSec <= 0.05;
  const cdPct = abilityReady
    ? 100
    : Math.max(
        0,
        Math.min(
          100,
          Math.round(
            (1 - abilityRemainingSec / Math.max(0.1, abilityTotalSec)) * 100,
          ),
        ),
      );

  return (
    <div
      className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-2.5 sm:p-5"
      aria-label="Combat HUD"
    >
      {/* Peripheral Low-HP Crimson Vignette */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 pointer-events-none transition-opacity duration-300 ${
          hpPct > 0 && hpPct <= 22 ? 'bv-vignette-pulse' : ''
        }`}
        style={{
          opacity: lowHpDanger ? Math.min(0.85, (38 - hpPct) / 28) : 0,
          background:
            'radial-gradient(ellipse at center, transparent 54%, rgba(185, 28, 28, 0.55) 100%)',
        }}
      />

      {/* Top Perimeter Bar: HP + Currency | Wave & Boss Bar | Sound & Pause */}
      <div className="relative z-10 flex flex-wrap md:flex-nowrap items-start justify-between gap-2">
        {/* Top-Left: Framed Player HP, Coins, Gems */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 sm:gap-2">
          <div
            className="bv-hell-frame rounded-xl px-2.5 sm:px-3.5 py-1.5 sm:py-2 flex items-center gap-2"
            aria-label={`Health: ${playerHp} of ${maxPlayerHp}`}
          >
            <Heart className="w-4 h-4 sm:w-5 sm:h-5 text-rose-400 fill-rose-500 shrink-0" />
            <div className="min-w-[88px] sm:min-w-[126px]">
              <div className="flex items-center justify-between text-[10px] sm:text-xs font-bold text-slate-100 tabular-nums">
                <span>HP</span>
                <span>
                  {playerHp}/{maxPlayerHp}
                </span>
              </div>
              <div className="relative mt-1 h-2.5 w-full rounded-full bg-slate-950 border border-rose-900/80 overflow-hidden">
                <div
                  className="absolute inset-0 bg-amber-300/85 transition-transform duration-500 origin-left"
                  style={{ transform: `scaleX(${trailHpPct / 100})` }}
                />
                <div
                  className="relative h-full bg-gradient-to-r from-rose-600 to-rose-400 transition-transform duration-150 origin-left"
                  style={{ transform: `scaleX(${hpPct / 100})` }}
                />
              </div>
            </div>
          </div>

          <div
            className="bv-hud-chip bv-forged-card rounded-xl px-2.5 sm:px-3 py-1.5 sm:py-2 flex items-center gap-1.5 sm:gap-2 border-amber-500/45"
            aria-label={`Coins: ${coins}`}
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
              <circle cx="12" cy="12" r="10" fill="#facc15" stroke="#0f172a" strokeWidth="2.5" />
              <circle cx="12" cy="12" r="6" fill="#fde047" />
              <rect x="10.5" y="8" width="3" height="8" rx="1" fill="#b45309" />
            </svg>
            <div>
              <div className="text-[9px] font-semibold text-slate-400 leading-none flex items-center gap-1">
                <span>COINS</span>
                {isCreatorVip && <Crown className="w-2.5 h-2.5 text-amber-300" />}
              </div>
              <div
                data-testid="hud-coins"
                className="font-mono-num text-sm sm:text-base font-bold text-yellow-300 leading-tight tabular-nums"
              >
                {isCreatorVip ? 'VIP' : Math.round(coins).toLocaleString()}
              </div>
            </div>
          </div>

          <div
            className="bv-cyan-frame rounded-xl px-2.5 sm:px-3 py-1.5 sm:py-2 flex items-center gap-1.5 sm:gap-2"
            aria-label={`Gems: ${gems}`}
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
              <polygon
                points="12,2 21,9 12,22 3,9"
                fill="#ec4899"
                stroke="#0f172a"
                strokeWidth="2.5"
              />
              <polygon points="12,4 17,9 12,18 7,9" fill="#f472b6" />
            </svg>
            <div>
              <div className="text-[9px] font-semibold text-slate-400 leading-none">
                GEMS
              </div>
              <div
                data-testid="hud-gems"
                className="font-mono-num text-sm sm:text-base font-bold text-pink-300 leading-tight tabular-nums"
              >
                {isCreatorVip ? 'VIP' : Math.round(gems).toLocaleString()}
              </div>
            </div>
          </div>
        </div>

        {/* Top-Center: Framed Level + Wave (or Multiplayer Duel / Co-op) + Peer / Boss HP */}
        <div className="order-3 md:order-2 w-full md:w-auto flex flex-col items-center gap-1.5">
          {multiplayerHud ? (
            <>
              <div
                className={`rounded-xl px-3.5 py-1.5 flex items-center gap-2 text-xs font-bold text-white whitespace-nowrap ${
                  multiplayerHud.mode === 'duel'
                    ? 'bv-hell-frame border-rose-400/75'
                    : 'bv-cyan-frame border-cyan-400/75'
                }`}
              >
                {multiplayerHud.mode === 'duel' ? (
                  <>
                    <Swords className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    <span className="text-rose-300 font-display uppercase">
                      1 vs 1 DUEL
                    </span>
                    <span className="text-slate-500">·</span>
                    <span className="text-amber-200">Zombisiz Zona</span>
                  </>
                ) : (
                  <>
                    <Users className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                    <span className="text-cyan-300 font-display uppercase">
                      Birga Co-op · Lv.{campaignLevelNumber}
                    </span>
                    <span className="text-slate-500">·</span>
                    <span className="text-slate-200">{multiplayerHud.waveLabel}</span>
                    <span className="text-slate-500">·</span>
                    <span className="font-mono-num tabular-nums text-slate-200 flex items-center gap-1">
                      <Skull className="w-3.5 h-3.5 text-rose-400" />
                      {multiplayerHud.zombiesRemaining} qoldi
                    </span>
                  </>
                )}
              </div>

              <div className="bv-frame-panel rounded-xl px-3.5 py-1.5 w-full max-w-xs sm:w-84">
                <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold tabular-nums">
                  <span className="truncate flex items-center gap-1.5 text-slate-100">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        !multiplayerHud.peerConnected
                          ? 'bg-amber-400'
                          : multiplayerHud.peerAlive
                          ? 'bg-emerald-400'
                          : 'bg-rose-500'
                      }`}
                    />
                    {multiplayerHud.peerIsVip && (
                      <Crown className="w-3 h-3 text-amber-400 shrink-0" />
                    )}
                    <span className="truncate">{multiplayerHud.peerName}</span>
                  </span>
                  <span className="text-slate-300 shrink-0">
                    {multiplayerHud.peerConnected
                      ? `${Math.max(0, Math.round(multiplayerHud.peerHp))}/${Math.max(1, Math.round(multiplayerHud.peerMaxHp))} HP`
                      : 'Kutilmoqda...'}
                  </span>
                </div>
                <div className="mt-1 h-2 w-full rounded-full bg-slate-950 border border-slate-700 overflow-hidden">
                  <div
                    className={`h-full transition-transform duration-150 origin-left ${
                      multiplayerHud.mode === 'duel'
                        ? 'bg-gradient-to-r from-rose-600 to-amber-400'
                        : 'bg-gradient-to-r from-emerald-500 to-cyan-400'
                    }`}
                    style={{
                      transform: `scaleX(${Math.max(
                        0,
                        Math.min(
                          1,
                          multiplayerHud.peerHp /
                            Math.max(1, multiplayerHud.peerMaxHp),
                        ),
                      )})`,
                    }}
                  />
                </div>
                <div className="mt-1 flex items-center justify-between text-[10px] font-bold text-slate-400 tabular-nums">
                  <span>
                    {multiplayerHud.mode === 'duel'
                      ? 'Raqib'
                      : 'Sherik'}
                  </span>
                  <span className="text-amber-300">
                    Hisob: {multiplayerHud.myKills} : {multiplayerHud.peerKills}
                  </span>
                </div>
              </div>
            </>
          ) : (
            <div className="bv-frame-panel rounded-xl px-3.5 py-1.5 flex items-center gap-2.5 text-xs font-bold text-white whitespace-nowrap">
              <span className="text-amber-300 font-display uppercase">
                Level {campaignLevelNumber}
              </span>
              <span className="text-slate-500">·</span>
              <span className={waveStageIndex === 3 ? 'text-rose-400' : 'text-cyan-300'}>
                {waveStageLabel}
              </span>
              <span className="text-slate-500">·</span>
              <span className="font-mono-num tabular-nums text-slate-200 flex items-center gap-1">
                <Skull className="w-3.5 h-3.5 text-rose-400" />
                {zombiesRemaining} qoldi
              </span>
            </div>
          )}

          {bossInfo && (!multiplayerHud || multiplayerHud.mode === 'coop') && (
            <div className="bv-hell-frame rounded-xl px-3.5 py-2 w-full max-w-xs sm:w-84">
              <div className="flex items-center justify-between text-[11px] font-extrabold text-rose-300 tabular-nums">
                <span className="truncate flex items-center gap-1.5">
                  <Skull className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  <span className="truncate">{bossInfo.name}</span>
                </span>
                <span>
                  {bossInfo.hp}/{bossInfo.maxHp}
                </span>
              </div>
              <div className="relative mt-1 h-2.5 w-full rounded-full bg-slate-950 border border-rose-900/80 overflow-hidden">
                <div
                  className="absolute inset-0 bg-amber-300/85 transition-transform duration-500 origin-left"
                  style={{ transform: `scaleX(${trailBossPct / 100})` }}
                />
                <div
                  className="relative h-full bg-gradient-to-r from-rose-600 via-rose-500 to-amber-400 transition-transform duration-150 origin-left"
                  style={{ transform: `scaleX(${bossPct / 100})` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Top-Right: Audio & Pause ONLY */}
        <div className="order-2 md:order-3 pointer-events-auto flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleSound();
            }}
            tabIndex={-1}
            aria-label={soundEnabled ? 'Mute Audio' : 'Unmute Audio'}
            className="bv-hud-chip bv-btn-3d rounded-xl p-2 sm:p-2.5 text-slate-200 cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-emerald-300" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-400" />
            )}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            tabIndex={-1}
            aria-label="Pause Game"
            className="bv-hud-chip bv-btn-3d rounded-xl p-2 sm:p-2.5 text-slate-200 cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Transient Combat Toast & Nearby [E] Secret Interact Prompt */}
      <div className="flex flex-col items-center gap-2 pointer-events-none">
        {toastMessage && (
          <div
            role="status"
            className="bv-hud-chip rounded-xl px-4 py-2 text-xs sm:text-sm font-bold text-amber-300 text-center"
          >
            {toastMessage}
          </div>
        )}
        {nearbySecret && (
          <button
            type="button"
            data-secret-interact-prompt="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onTriggerSecretInteract?.(nearbySecret.kind);
            }}
            tabIndex={-1}
            className="pointer-events-auto bv-hell-frame bv-btn-3d bv-btn-animated bv-forged-btn rounded-xl px-4 py-2.5 flex items-center gap-2 text-xs sm:text-sm font-display font-extrabold text-pink-200 border-pink-400/75 cursor-pointer"
          >
            <KeyRound className="w-4 h-4 text-pink-300 shrink-0" />
            <span>{nearbySecret.label}</span>
          </button>
        )}
      </div>

      {/* Bottom Perimeter: Equipped Gear Badge + Centered Animated Combat Dock */}
      <div className="grid md:grid-cols-[1fr_auto_1fr] items-end gap-3 w-full">
        <div
          className={`hidden md:flex bv-frame-panel bv-view-enter rounded-xl px-3.5 py-2.5 items-center gap-3 ${
            touchControlsVisible ? 'md:col-span-3 mx-auto max-w-[360px]' : 'justify-self-start max-w-[290px]'
          }`}
        >
          {isRanged ? (
            <Crosshair className="w-4 h-4 shrink-0" style={{ color: weaponColor }} />
          ) : (
            <Swords className="w-4 h-4 shrink-0" style={{ color: weaponColor }} />
          )}
          <div className="text-xs min-w-0">
            <div className="font-display font-extrabold text-white leading-tight flex items-center gap-1.5 truncate">
              <span className="truncate">{weapon.name}</span>
              {temporaryWeaponId && (
                <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-pink-500/20 text-pink-300 border border-pink-400/40 shrink-0">
                  Vaqtinchalik
                </span>
              )}
            </div>
            <div className="text-[11px] text-cyan-300 leading-tight truncate">
              {shield
                ? `${shield.name} (${Math.round(shield.blockReduction * 100)}% Block)`
                : 'Qalqon yo‘q (0% Block)'}{' '}
              · {multiplayerHud?.mode === 'duel' ? '1 vs 1 Arena' : campaignLevelName}
            </div>
          </div>
        </div>

        {/* Centered Desktop Forged Combat Dock (hidden when touch controls are displayed) */}
        {!touchControlsVisible && (
        <div className="hidden md:flex bv-frame-panel bv-view-enter bv-dock-stagger rounded-2xl p-2 pointer-events-auto items-center gap-2 justify-self-center shrink-0">
          <button
            type="button"
            onPointerDown={(e) => {
              e.currentTarget.blur();
              onShieldBlockChange(true);
            }}
            onPointerUp={() => onShieldBlockChange(false)}
            onPointerLeave={() => onShieldBlockChange(false)}
            tabIndex={-1}
            className={`bv-dock-pop bv-cyan-frame bv-btn-3d bv-forged-btn rounded-xl px-4 py-2.5 flex items-center gap-2 text-xs font-extrabold cursor-pointer ${
              shieldBlocking
                ? 'bg-cyan-400 text-slate-950 border-white'
                : 'text-cyan-200 hover:border-cyan-300'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>Qalqon [R]</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.currentTarget.blur();
              onTriggerAttack();
              onAttackHoldChange(true);
            }}
            onPointerUp={() => onAttackHoldChange(false)}
            onPointerLeave={() => onAttackHoldChange(false)}
            onPointerCancel={() => onAttackHoldChange(false)}
            tabIndex={-1}
            className="bv-dock-pop bv-btn-3d bv-btn-animated bv-forged-btn bv-pulse-action rounded-xl bg-rose-600 hover:bg-rose-500 border-rose-300/70 px-6 py-3 flex items-center gap-2.5 text-sm font-display font-extrabold text-white cursor-pointer"
          >
            {isRanged ? (
              <Crosshair className="w-4 h-4 text-white" />
            ) : (
              <Swords className="w-4 h-4 text-white" />
            )}
            <span>{attackLabel}</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onTriggerAbility();
            }}
            tabIndex={-1}
            className={`bv-dock-pop bv-frame-panel bv-btn-3d bv-forged-btn ${
              abilityReady ? 'bv-btn-animated bv-pulse-action' : ''
            } rounded-xl px-4 py-2 flex flex-col items-start min-w-[154px] cursor-pointer`}
            style={{
              borderColor: abilityReady ? weaponGlow : 'rgba(71, 85, 105, 0.7)',
            }}
          >
            <div className="flex items-center justify-between w-full gap-2 text-xs font-extrabold">
              <span className="flex items-center gap-1" style={{ color: weaponColor }}>
                <Sparkles className="w-3.5 h-3.5" />
                {weapon.abilityName}
              </span>
              <span className="font-mono-num text-[11px] text-slate-300 tabular-nums">
                {abilityReady ? '[Q]' : `${abilityRemainingSec.toFixed(1)}s`}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-900 overflow-hidden">
              <div
                className="h-full transition-transform duration-100 origin-left"
                style={{
                  backgroundColor: weaponGlow,
                  transform: `scaleX(${cdPct / 100})`,
                }}
              />
            </div>
          </button>
        </div>
        )}
        {!touchControlsVisible && <div className="hidden md:block" aria-hidden="true" />}
      </div>
    </div>
  );
}
