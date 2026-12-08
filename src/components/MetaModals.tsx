import { Gift, Globe, Play, RotateCcw, Smartphone, X } from 'lucide-react';
import { useState } from 'react';
import { QUEST_CATALOG } from '../game/catalog';
import { canClaimDailyReward, getQuestProgressValue } from '../game/economy';
import { LANGUAGES_33, t } from '../game/i18n';
import type {
  CharacterAppearance,
  GameSettings,
  PlayerSaveData,
  QuestCategory,
} from '../game/types';

interface QuestsModalProps {
  save: PlayerSaveData;
  onClose: () => void;
  onClaimQuest: (questId: string) => void;
}

export function QuestsModal({
  save,
  onClose,
  onClaimQuest,
}: QuestsModalProps) {
  const [filter, setFilter] = useState<'all' | QuestCategory>('all');
  const filtered = QUEST_CATALOG.filter(
    (q) => filter === 'all' || q.category === filter,
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quests"
      className="fixed inset-0 z-30 bg-slate-950/70 flex items-center justify-center p-3 sm:p-6"
    >
      <div className="bv-frame-panel bv-view-enter rounded-3xl w-full max-w-3xl max-h-[86vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b-2 border-slate-800 bg-slate-950/90">
          <h2 className="font-display text-2xl font-extrabold text-white">
            BLOCKVERSE · QUESTS
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Quests"
            className="bv-btn-3d bv-forged-btn rounded-xl bg-slate-900 hover:bg-slate-800 p-2.5 text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 px-6 py-3 bg-slate-950/95 border-b-2 border-slate-800 overflow-x-auto">
          {(
            [
              ['all', `All (${QUEST_CATALOG.length})`],
              ['combat', 'Combat'],
              ['daily', 'Daily'],
              ['weekly', 'Weekly'],
              ['coins', 'Coins & Gear'],
              ['exploration', 'Exploration'],
              ['pets', 'Pets'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer border-2 ${
                filter === id
                  ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/80'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="p-6 overflow-y-auto bv-scroll space-y-3">
          {filtered.map((q) => {
            const val = getQuestProgressValue(save, q.metric);
            const pct = Math.min(100, Math.round((val / q.target) * 100));
            const claimed = Boolean(save.questState[q.id]?.claimed);
            const ready = val >= q.target && !claimed;

            return (
              <article
                key={q.id}
                className="bv-forged-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2 text-xs text-slate-400 uppercase font-bold">
                    <span>{q.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-yellow-300">
                      +{q.rewardCoins.toLocaleString()} Coins
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-pink-300">+{q.rewardGems} Gems</span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-white">
                    {q.title}
                  </h3>
                  <p className="text-xs text-slate-300">{q.description}</p>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-2.5 rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-cyan-400 transition-transform duration-200 origin-left"
                        style={{ transform: `scaleX(${pct / 100})` }}
                      />
                    </div>
                    <span className="font-mono-num text-xs font-bold text-slate-200 tabular-nums">
                      {Math.min(val, q.target)}/{q.target}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!ready}
                  onClick={() => onClaimQuest(q.id)}
                  className={`bv-btn-3d bv-forged-btn rounded-xl px-5 py-2.5 font-display font-extrabold text-sm whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-55 ${
                    claimed
                      ? 'bg-emerald-900/60 text-emerald-300 border-emerald-500/40'
                      : ready
                      ? 'bv-btn-animated bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-200'
                      : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                >
                  {claimed ? 'Claimed' : ready ? 'Claim Reward' : `${pct}%`}
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface CustomizeModalProps {
  displayName: string;
  isCreatorVip?: boolean;
  appearance: CharacterAppearance;
  onUpdateAppearance: (next: CharacterAppearance) => void;
  onSaveProfile: (name: string, nextAppearance: CharacterAppearance) => void;
  onLogout: () => void;
  onClose: () => void;
}

const SKIN_SWATCHES = ['#fcd34d', '#fde68a', '#fDBA74', '#d97706', '#e2e8f0', '#93c5fd'];
const SHIRT_SWATCHES = ['#2563eb', '#059669', '#e11d48', '#7c3aed', '#f59e0b', '#0f172a'];
const PANTS_SWATCHES = ['#1e293b', '#334155', '#3f3f46', '#1e3a8a', '#78350f', '#064e3b'];

export function CustomizeModal({
  displayName,
  isCreatorVip = false,
  appearance,
  onUpdateAppearance,
  onSaveProfile,
  onLogout,
  onClose,
}: CustomizeModalProps) {
  const [nameInput, setNameInput] = useState(displayName);
  const [draftAppearance, setDraftAppearance] = useState<CharacterAppearance>(appearance);
  const [error, setError] = useState<string | null>(null);

  const handleFieldChange = (
    field: 'skinColor' | 'shirtColor' | 'pantsColor',
    hex: string,
  ) => {
    const next = { ...draftAppearance, [field]: hex };
    setDraftAppearance(next);
    onUpdateAppearance(next);
  };

  const handleSave = () => {
    const trimmed = nameInput.trim();
    if (trimmed.length < 2) {
      setError('Ism kamida 2 ta harfdan iborat bo‘lishi kerak.');
      return;
    }
    setError(null);
    onSaveProfile(trimmed, draftAppearance);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Profil va Avatar"
      className="fixed inset-0 z-30 bg-slate-950/75 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bv-frame-panel bv-view-enter rounded-3xl w-full max-w-md p-6 space-y-4 my-auto">
        <div className="flex items-center justify-between border-b-2 border-slate-800 pb-3">
          <div>
            <div className="text-[10px] font-extrabold uppercase tracking-widest text-cyan-300">
              {isCreatorVip ? 'CREATOR VIP PROFILI' : 'O‘YINCHI PROFILI'}
            </div>
            <h2 className="font-display text-2xl font-extrabold text-white">
              Profil & Avatar
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Customize"
            className="bv-btn-3d bv-forged-btn rounded-xl bg-slate-900 hover:bg-slate-800 p-2 text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-bold text-slate-300 uppercase">
            Profil Nomi
          </span>
          <input
            type="text"
            maxLength={20}
            data-profile-name-input="true"
            value={nameInput}
            onChange={(e) => {
              setNameInput(e.target.value);
              if (error) setError(null);
            }}
            className="w-full rounded-xl bg-slate-900 border-2 border-slate-700 focus:border-cyan-400 focus:outline-none px-3.5 py-2.5 text-sm font-bold text-white"
          />
          {error && (
            <p className="text-xs font-bold text-rose-400" role="alert">
              {error}
            </p>
          )}
        </label>

        {(
          [
            ['Head Tone', 'skinColor', SKIN_SWATCHES],
            ['Shirt Color', 'shirtColor', SHIRT_SWATCHES],
            ['Pants Color', 'pantsColor', PANTS_SWATCHES],
          ] as const
        ).map(([label, field, swatches]) => (
          <div key={field} className="space-y-1.5">
            <div className="text-xs font-bold text-slate-300 uppercase">
              {label}
            </div>
            <div className="flex flex-wrap gap-2">
              {swatches.map((hex) => {
                const active =
                  draftAppearance[field].toLowerCase() === hex.toLowerCase();
                return (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`${label} ${hex}`}
                    onClick={() => handleFieldChange(field, hex)}
                    className={`w-9 h-9 rounded-xl border-2 cursor-pointer transition-transform ${
                      active
                        ? 'border-cyan-300 scale-110'
                        : 'border-slate-950 hover:scale-105'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                );
              })}
            </div>
          </div>
        ))}

        <div className="grid grid-cols-2 gap-2.5 pt-2">
          <button
            type="button"
            data-save-profile="true"
            onClick={handleSave}
            className="bv-btn-3d bv-btn-animated bv-forged-btn rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-extrabold py-3 text-sm cursor-pointer border-emerald-200"
          >
            Saqlash
          </button>
          <button
            type="button"
            data-logout-profile="true"
            onClick={onLogout}
            className="bv-btn-3d bv-forged-btn rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-display font-extrabold py-3 text-sm cursor-pointer border-rose-300/60"
          >
            Akkauntdan Chiqish
          </button>
        </div>
      </div>
    </div>
  );
}

interface SettingsModalProps {
  settings: GameSettings;
  language: string;
  playerId: string;
  onUpdateSettings: (next: GameSettings) => void;
  onUpdateLanguage: (langCode: string) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  language,
  playerId,
  onUpdateSettings,
  onUpdateLanguage,
  onResetProgress,
  onClose,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const touchMode = settings.touchControlsMode ?? 'auto';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Game Settings"
      className="fixed inset-0 z-30 bg-slate-950/75 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bv-frame-panel bv-view-enter rounded-3xl w-full max-w-md p-6 space-y-5">
        <div className="flex items-center justify-between border-b-2 border-slate-800 pb-3">
          <h2 className="font-display text-2xl font-extrabold text-white">
            {t(language, 'settings')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="bv-btn-3d bv-forged-btn rounded-xl bg-slate-900 hover:bg-slate-800 p-2 text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" />
              <span>{t(language, 'chooseLanguage')}</span>
            </span>
            <select
              value={language}
              onChange={(e) => onUpdateLanguage(e.target.value)}
              className="w-full rounded-xl bg-slate-900 border-2 border-slate-700 focus:border-cyan-400 focus:outline-none px-3 py-2.5 text-sm font-semibold text-white cursor-pointer"
            >
              {LANGUAGES_33.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeName} ({lang.englishName})
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-1.5">
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5" />
              <span>{t(language, 'touchControls')}</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ['auto', 'Auto'],
                  ['on', 'Yoqilgan'],
                  ['off', 'O‘chiq'],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ ...settings, touchControlsMode: mode })
                  }
                  className={`rounded-xl py-2 px-2 text-xs font-extrabold border-2 cursor-pointer transition-colors ${
                    touchMode === mode
                      ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400'
                      : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className="text-sm font-semibold text-slate-200">
              Sound Effects
            </span>
            <input
              type="checkbox"
              checked={settings.soundEnabled}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  soundEnabled: e.target.checked,
                })
              }
              className="w-5 h-5 accent-emerald-500 cursor-pointer"
            />
          </label>

          <label className="block space-y-1.5">
            <div className="flex justify-between text-sm font-semibold text-slate-200">
              <span>Camera Sensitivity</span>
              <span className="font-mono-num tabular-nums">
                {settings.cameraSensitivity.toFixed(1)}x
              </span>
            </div>
            <input
              type="range"
              min="0.5"
              max="2.0"
              step="0.1"
              value={settings.cameraSensitivity}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  cameraSensitivity: Number(e.target.value),
                })
              }
              className="w-full accent-cyan-400"
            />
          </label>

          <div className="bv-forged-card rounded-xl p-3 text-xs text-slate-300 space-y-1">
            <div className="font-bold text-slate-200">
              Profile & Cloud Sync Status
            </div>
            <div className="tabular-nums">
              Profile ID: {playerId}
            </div>
          </div>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="bv-forged-btn w-full rounded-xl bg-rose-950/85 hover:bg-rose-900 border-rose-500/60 text-rose-200 font-bold py-2.5 text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Progress</span>
            </button>
          ) : (
            <div className="bv-hell-frame rounded-xl p-3.5 space-y-3">
              <p className="text-xs font-semibold text-rose-100">
                Reset all coins, gems, pets, skins, gear, and unlocked levels? This cannot be undone.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                    onClose();
                  }}
                  className="bv-forged-btn flex-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold py-2 text-xs cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="bv-forged-btn flex-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-2 text-xs cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface DailyRewardModalProps {
  save: PlayerSaveData;
  onClaim: () => void;
  onClose: () => void;
}

export function DailyRewardModal({
  save,
  onClaim,
  onClose,
}: DailyRewardModalProps) {
  const ready = canClaimDailyReward(save);
  const nextStreak = save.dailyStreak + 1;
  const previewCoins = 500 + Math.min(nextStreak, 7) * 250;
  const previewGems = 15 + Math.min(nextStreak, 7) * 8;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Daily Reward"
      className="fixed inset-0 z-30 bg-slate-950/75 flex items-center justify-center p-4"
    >
      <div className="bv-cyan-frame bv-view-enter rounded-3xl w-full max-w-sm p-6 text-center space-y-5">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Daily Reward"
            className="bv-btn-3d bv-forged-btn rounded-xl bg-slate-900 hover:bg-slate-800 p-2 text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="bv-slot-frame mx-auto w-16 h-16 rounded-2xl border-amber-400/60 flex items-center justify-center">
          <Gift className="w-8 h-8 text-amber-300" />
        </div>

        <div className="space-y-1">
          <h2 className="font-display text-2xl font-extrabold text-white">
            Daily Sanctuary Gift
          </h2>
          <p className="text-xs text-slate-300 tabular-nums">
            Current Streak: Day {save.dailyStreak}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 bv-forged-card rounded-xl p-3 text-sm">
          <div>
            <div className="text-[11px] text-slate-400">Coins</div>
            <div className="font-mono-num font-bold text-yellow-300 tabular-nums">
              +{previewCoins.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Gems</div>
            <div className="font-mono-num font-bold text-pink-300 tabular-nums">
              +{previewGems.toLocaleString()}
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={!ready}
          onClick={onClaim}
          className={`bv-btn-3d bv-forged-btn w-full rounded-xl py-3 font-display font-extrabold text-sm cursor-pointer disabled:opacity-55 ${
            ready
              ? 'bv-btn-animated bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-200'
              : 'bg-slate-800 text-slate-400 border-slate-700'
          }`}
        >
          {ready ? 'Claim Daily Reward' : 'Already Claimed Today'}
        </button>
      </div>
    </div>
  );
}

interface PauseModalProps {
  level: number;
  coins: number;
  petsCount: number;
  onResume: () => void;
  onReturnTitle: () => void;
}

export function PauseModal({
  level,
  coins,
  petsCount,
  onResume,
  onReturnTitle,
}: PauseModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Game Paused"
      className="fixed inset-0 z-30 bg-slate-950/75 flex items-center justify-center p-4"
    >
      <div className="bv-frame-panel bv-view-enter rounded-3xl w-full max-w-sm p-6 text-center space-y-5">
        <h2 className="font-display text-3xl font-extrabold text-white">
          Paused
        </h2>
        <div className="grid grid-cols-3 gap-2 bv-forged-card rounded-xl p-3 text-xs">
          <div>
            <div className="text-slate-400">Level</div>
            <div className="font-mono-num font-bold text-white text-base tabular-nums">
              {level}
            </div>
          </div>
          <div>
            <div className="text-slate-400">Coins</div>
            <div className="font-mono-num font-bold text-yellow-300 text-base tabular-nums">
              {coins.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-slate-400">Pets</div>
            <div className="font-mono-num font-bold text-emerald-300 text-base tabular-nums">
              {petsCount}
            </div>
          </div>
        </div>
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onResume}
            className="bv-btn-3d bv-btn-animated bv-forged-btn w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-extrabold py-3 text-base flex items-center justify-center gap-2 cursor-pointer border-emerald-200"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            <span>Resume Game</span>
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="bv-btn-3d bv-forged-btn w-full rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 font-bold py-2.5 text-sm cursor-pointer"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
