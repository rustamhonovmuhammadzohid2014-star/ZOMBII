import {
  Check,
  Cloud,
  Crown,
  Film,
  Globe,
  KeyRound,
  Lock,
  Shield,
  Skull,
  Swords,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useState } from 'react';
import { MAX_PLAYER_ACCOUNTS } from '../game/economy';
import { LANGUAGES_33, t } from '../game/i18n';
import type { PlayerSaveData } from '../game/types';
import { SKIN_PORTRAITS } from './skinPortraits';

interface CreateAccountModalProps {
  language: string;
  savedAccounts: PlayerSaveData[];
  activeAccountId: string | null;
  existingIsVip: boolean;
  authUserEmail: string | null;
  initialSkinColor: string;
  initialShirtColor: string;
  initialPantsColor: string;
  onSelectLanguage: (langCode: string) => void;
  onUnlockAccount: (
    accountId: string,
    enteredPin: string,
  ) => { ok: boolean; error?: string };
  onDeleteAccount: (
    accountId: string,
    enteredPin: string,
  ) => { ok: boolean; error?: string };
  onReplayIntro: () => void;
  onGoogleSignIn: () => Promise<void>;
  onCreateAccount: (
    name: string,
    skinColor: string,
    shirtColor: string,
    pantsColor: string,
    badgeId: string,
    accountPin: string,
  ) => { ok: boolean; error?: string };
  onCreateCreatorAccount: (
    code: string,
    customPin?: string,
  ) => { ok: boolean; error?: string };
}

const SKIN_OPTIONS = ['#cbd5e1', '#e2d5c3', '#c8a98a', '#94a3b8', '#64748b'];
const SHIRT_OPTIONS = ['#1e293b', '#7f1d1d', '#14532d', '#1e3a8a', '#27272a'];
const PANTS_OPTIONS = ['#0f172a', '#1e293b', '#3f1d28', '#172554', '#18181b'];
const BADGE_OPTIONS = [
  { id: 'slayer', label: 'Vanguard', icon: Swords },
  { id: 'warden', label: 'Iron Warden', icon: Shield },
  { id: 'phantom', label: 'Night Stalker', icon: Skull },
  { id: 'legend', label: 'Sentinel', icon: Crown },
];

const NO_COPY_HANDLERS = {
  onCopy: (e: React.ClipboardEvent) => e.preventDefault(),
  onCut: (e: React.ClipboardEvent) => e.preventDefault(),
  onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  onDragStart: (e: React.DragEvent) => e.preventDefault(),
};

export function CreateAccountModal({
  language,
  savedAccounts,
  activeAccountId,
  existingIsVip,
  authUserEmail,
  initialSkinColor,
  initialShirtColor,
  initialPantsColor,
  onSelectLanguage,
  onUnlockAccount,
  onDeleteAccount,
  onReplayIntro,
  onGoogleSignIn,
  onCreateAccount,
  onCreateCreatorAccount,
}: CreateAccountModalProps) {
  const [mode, setMode] = useState<'player' | 'creator'>(
    existingIsVip && savedAccounts.length === 0 ? 'creator' : 'player',
  );
  const [selectedRosterId, setSelectedRosterId] = useState<string | null>(
    savedAccounts.length > 0 ? (activeAccountId ?? savedAccounts[0].playerId) : null,
  );
  const [rosterPin, setRosterPin] = useState('');
  const [rosterAction, setRosterAction] = useState<'unlock' | 'delete'>('unlock');
  const [rosterError, setRosterError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [accountPin, setAccountPin] = useState('');
  const [skinColor, setSkinColor] = useState(
    SKIN_OPTIONS.includes(initialSkinColor) ? initialSkinColor : SKIN_OPTIONS[0],
  );
  const [shirtColor, setShirtColor] = useState(
    SHIRT_OPTIONS.includes(initialShirtColor) ? initialShirtColor : SHIRT_OPTIONS[0],
  );
  const [pantsColor, setPantsColor] = useState(
    PANTS_OPTIONS.includes(initialPantsColor) ? initialPantsColor : PANTS_OPTIONS[0],
  );
  const [badgeId, setBadgeId] = useState('slayer');
  const [createError, setCreateError] = useState<string | null>(null);

  const [creatorCode, setCreatorCode] = useState('');
  const [creatorCustomPin, setCreatorCustomPin] = useState('');
  const [creatorError, setCreatorError] = useState<string | null>(null);
  const [googleBusy, setGoogleBusy] = useState(false);

  const slotsFull = savedAccounts.length >= MAX_PLAYER_ACCOUNTS;
  const creatorInVault = savedAccounts.some((a) => a.isCreatorVip);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (slotsFull) {
      setCreateError(`Maksimal ${MAX_PLAYER_ACCOUNTS} ta akkaunt ochish mumkin!`);
      return;
    }
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setCreateError('Ism kamida 2 ta harfdan iborat bo‘lishi kerak.');
      return;
    }
    const trimmedPin = accountPin.trim();
    if (trimmedPin.length < 4) {
      setCreateError('Kirish kodi kamida 4 ta belgidan iborat bo‘lishi kerak.');
      return;
    }
    const res = onCreateAccount(
      trimmedName,
      skinColor,
      shirtColor,
      pantsColor,
      badgeId,
      trimmedPin,
    );
    if (!res.ok) {
      setCreateError(res.error ?? 'Akkaunt yaratib bo‘lmadi.');
      return;
    }
    setCreateError(null);
    setName('');
    setAccountPin('');
  };

  const handleRosterSubmit = (e: React.FormEvent, accountId: string) => {
    e.preventDefault();
    if (rosterAction === 'delete') {
      const res = onDeleteAccount(accountId, rosterPin);
      if (!res.ok) {
        setRosterError(res.error ?? 'Kod noto‘g‘ri!');
        return;
      }
      setRosterError(null);
      setRosterPin('');
      setRosterAction('unlock');
      setSelectedRosterId(null);
      return;
    }

    const res = onUnlockAccount(accountId, rosterPin);
    if (!res.ok) {
      setRosterError(res.error ?? 'Kod noto‘g‘ri! Akkaunt ochilmadi.');
      return;
    }
    setRosterError(null);
    setRosterPin('');
  };

  const handleCreatorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const customTrimmed = creatorCustomPin.trim();
    if (customTrimmed.length > 0 && customTrimmed.length < 4) {
      setCreatorError('Creator akkaunt kodi kamida 4 ta belgidan iborat bo‘lsin.');
      return;
    }
    const res = onCreateCreatorAccount(
      creatorCode,
      customTrimmed.length >= 4 ? customTrimmed : undefined,
    );
    if (!res.ok) {
      setCreatorError(res.error ?? 'Maxfiy kod noto‘g‘ri!');
      return;
    }
    setCreatorError(null);
    setCreatorCode('');
    setCreatorCustomPin('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Account Selection and Creation"
      className="fixed inset-0 z-30 bg-[#05070c]/92 flex items-center justify-center p-4 sm:p-6 overflow-y-auto select-none"
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
    >
      <div className="w-full max-w-5xl rounded-xl border border-slate-800 bg-[#090d14] shadow-[0_32px_88px_rgba(0,0,0,0.92)] overflow-hidden my-auto">
        {/* Top Utility Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-slate-800 bg-[#070a10]">
          <div className="space-y-0.5">
            <div className="text-xs font-medium text-slate-400">
              BLOCKVERSE · Akkaunt Boshqaruvi
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-100 tracking-tight">
              {mode === 'creator'
                ? t(language, 'creatorAccess')
                : t(language, 'createProfile')}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onReplayIntro}
              className="rounded-lg px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5 bg-slate-900 border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              <Film className="w-3.5 h-3.5 text-slate-400" />
              <span>Intro</span>
            </button>

            <button
              type="button"
              data-creator-toggle="true"
              onClick={() => {
                setMode((m) => (m === 'player' ? 'creator' : 'player'));
                setCreateError(null);
                setRosterError(null);
                setCreatorError(null);
                setCreatorCode('');
                setCreatorCustomPin('');
              }}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5 border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                mode === 'creator'
                  ? 'bg-slate-800 border-slate-600 text-slate-100 hover:bg-slate-700'
                  : 'bg-amber-950/50 border-amber-700/60 text-amber-200 hover:bg-amber-900/50'
              }`}
            >
              <Crown className="w-3.5 h-3.5 text-amber-400" />
              <span>{mode === 'creator' ? 'Akkauntlar Ro‘yxati' : 'Creator VIP'}</span>
            </button>
          </div>
        </div>

        {/* Language & Cloud Sync Row */}
        <div className="px-6 py-3.5 border-b border-slate-800/80 bg-[#0b1019] grid sm:grid-cols-[1fr_auto] gap-3 items-end">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-slate-400" />
              <span>{t(language, 'chooseLanguage')}</span>
            </span>
            <select
              aria-label="Language Selector (33 languages)"
              data-language-select="true"
              value={language}
              onChange={(e) => onSelectLanguage(e.target.value)}
              className="w-full rounded-lg bg-[#070a10] border border-slate-700 focus:border-slate-400 focus:outline-none px-3 py-2 text-xs sm:text-sm font-medium text-slate-100 cursor-pointer"
            >
              {LANGUAGES_33.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeName} · {lang.englishName}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            disabled={googleBusy}
            onClick={async () => {
              setGoogleBusy(true);
              try {
                await onGoogleSignIn();
              } finally {
                setGoogleBusy(false);
              }
            }}
            className="rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold px-4 py-2.5 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap disabled:opacity-50 transition-colors"
          >
            <Cloud className="w-4 h-4 text-slate-400" />
            <span>
              {authUserEmail
                ? `Cloud: ${authUserEmail.split('@')[0]}`
                : googleBusy
                ? 'Ulanmoqda...'
                : 'Google Cloud'}
            </span>
          </button>
        </div>

        {mode === 'creator' ? (
          <form
            onSubmit={handleCreatorSubmit}
            autoComplete="off"
            className="p-6 sm:p-8 max-w-xl mx-auto space-y-5"
          >
            <div className="rounded-lg border border-amber-800/60 bg-amber-950/20 p-4 space-y-1.5">
              <div className="text-sm font-semibold text-amber-200 flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-amber-400" />
                <span>Creator VIP Akkaunt</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {t(language, 'creatorCodePrompt')} Creator VIP akkauntlar ro‘yxatiga qo‘shiladi va kod bilan himoyalanadi. Hech qanday kod saqlanmaydi va nusxalanmaydi.
              </p>
            </div>

            {slotsFull && !creatorInVault && (
              <div className="rounded-lg border border-red-900/60 bg-red-950/25 p-3 text-xs text-red-300">
                5/5 akkaunt limiti to‘lgan. Creator VIP qo‘shish uchun ro‘yxatdan bitta akkauntni o‘chiring.
              </div>
            )}

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-300">
                Creator Maxfiy Kodi (Saqlanmaydi · Nusxalanmaydi)
              </span>
              <input
                type="text"
                name="bv_creator_code_nocache"
                autoComplete="off"
                data-lpignore="true"
                data-form-type="other"
                spellCheck={false}
                autoCorrect="off"
                autoCapitalize="off"
                inputMode="numeric"
                autoFocus
                draggable={false}
                data-creator-code-input="true"
                placeholder="Creator kodini kiriting..."
                value={creatorCode}
                {...NO_COPY_HANDLERS}
                onChange={(e) => {
                  setCreatorCode(e.target.value);
                  if (creatorError) setCreatorError(null);
                }}
                className="bv-secret-input w-full rounded-lg bg-[#05070c] border border-slate-700 focus:border-amber-500 focus:outline-none px-4 py-3 text-slate-100 font-mono font-bold text-base tracking-widest"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-300">
                Creator Akkaunt Uchun Kod (kamida 4 belgi, ixtiyoriy)
              </span>
              <input
                type="text"
                name="bv_creator_custom_pin_nocache"
                autoComplete="off"
                data-lpignore="true"
                data-form-type="other"
                spellCheck={false}
                autoCorrect="off"
                autoCapitalize="off"
                maxLength={16}
                draggable={false}
                data-creator-pin-input="true"
                placeholder="Shaxsiy kod qo‘ying (ixtiyoriy)..."
                value={creatorCustomPin}
                {...NO_COPY_HANDLERS}
                onChange={(e) => {
                  setCreatorCustomPin(e.target.value);
                  if (creatorError) setCreatorError(null);
                }}
                className="bv-secret-input w-full rounded-lg bg-[#05070c] border border-slate-700 focus:border-amber-500 focus:outline-none px-4 py-2.5 text-slate-100 font-mono text-sm tracking-wider"
              />
            </label>

            {creatorError && (
              <p className="text-xs font-semibold text-red-400" role="alert">
                {creatorError}
              </p>
            )}

            <button
              type="submit"
              disabled={slotsFull && !creatorInVault}
              data-creator-submit="true"
              className="w-full rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-display font-bold text-sm py-3 flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Crown className="w-4 h-4" />
              <span>{t(language, 'unlockCreatorVip')}</span>
            </button>
          </form>
        ) : (
          /* 2-Column Tactical Roster + Account Creation */
          <div className="grid lg:grid-cols-[1.05fr_1fr] divide-y lg:divide-y-0 lg:divide-x divide-slate-800">
            {/* Left Column: Visible Saved Accounts (Regular + Creator VIP, Max 5) */}
            <section
              aria-label="Saved Accounts Roster"
              className="p-6 space-y-4 flex flex-col justify-between bg-[#080b12]"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-100">
                      Saqlangan Akkauntlar
                    </h2>
                    <p className="text-xs text-slate-400">
                      Akkauntga kirish yoki almashtirish uchun unga qo‘yilgan kodni kiriting.
                    </p>
                  </div>
                  <span className="text-xs font-mono font-semibold text-slate-300 tabular-nums shrink-0">
                    {savedAccounts.length} / {MAX_PLAYER_ACCOUNTS}
                  </span>
                </div>

                {savedAccounts.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-800 bg-[#06090f] p-6 text-center space-y-1.5">
                    <p className="text-sm font-semibold text-slate-300">
                      Hali akkaunt ochilmagan
                    </p>
                    <p className="text-xs text-slate-500">
                      O‘ng tomondan oddiy akkaunt yarating yoki yuqoridan Creator VIP qo‘shing.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5" data-account-roster="true">
                    {savedAccounts.map((acc) => {
                      const isSelected = selectedRosterId === acc.playerId;
                      const isCurrent = activeAccountId === acc.playerId;
                      const isVip = Boolean(acc.isCreatorVip);
                      return (
                        <div
                          key={acc.playerId}
                          data-account-card={acc.displayName}
                          className={`rounded-lg border transition-colors ${
                            isSelected
                              ? isVip
                                ? 'border-amber-500/70 bg-[#12100b]'
                                : 'border-red-500/70 bg-[#0d121d]'
                              : isVip
                              ? 'border-amber-800/45 bg-[#0e0c09] hover:border-amber-700/60'
                              : 'border-slate-800 bg-[#0b0f18] hover:border-slate-700'
                          }`}
                        >
                          <button
                            type="button"
                            data-select-account={acc.playerId}
                            onClick={() => {
                              setSelectedRosterId(acc.playerId);
                              setRosterPin('');
                              setRosterAction('unlock');
                              setRosterError(null);
                            }}
                            className="w-full p-3 flex items-center justify-between gap-3 text-left cursor-pointer"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src={SKIN_PORTRAITS.initiate}
                                alt={acc.displayName}
                                draggable={false}
                                className={`w-10 h-10 rounded-md object-cover border shrink-0 ${
                                  isVip ? 'border-amber-500/60' : 'border-slate-700'
                                }`}
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`font-display font-bold text-sm truncate ${
                                      isVip ? 'text-amber-300' : 'text-slate-100'
                                    }`}
                                  >
                                    {acc.displayName}
                                  </span>
                                  {isVip && (
                                    <span className="text-[11px] font-semibold text-amber-400 shrink-0">
                                      · VIP
                                    </span>
                                  )}
                                  {isCurrent && (
                                    <span className="text-[11px] font-medium text-emerald-400 shrink-0">
                                      · Faol
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-slate-400 tabular-nums">
                                  {isVip
                                    ? `Lv.${acc.level} · ∞ Coins · ∞ Gems`
                                    : `Lv.${acc.level} · ${acc.coins.toLocaleString()} Coins · ${acc.gems.toLocaleString()} Gems`}
                                </div>
                              </div>
                            </div>

                            {isVip ? (
                              <Crown
                                className={`w-4 h-4 shrink-0 ${
                                  isSelected ? 'text-amber-400' : 'text-amber-500/70'
                                }`}
                              />
                            ) : (
                              <Lock
                                className={`w-4 h-4 shrink-0 ${
                                  isSelected ? 'text-red-400' : 'text-slate-500'
                                }`}
                              />
                            )}
                          </button>

                          {isSelected && (
                            <form
                              onSubmit={(e) => handleRosterSubmit(e, acc.playerId)}
                              autoComplete="off"
                              className="px-3 pb-3 pt-2 border-t border-slate-800/80 space-y-2.5"
                            >
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="text-slate-300 font-medium">
                                  {rosterAction === 'delete'
                                    ? 'O‘chirish uchun kodni tasdiqlang:'
                                    : `${acc.displayName} kodi:`}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRosterAction((a) =>
                                      a === 'unlock' ? 'delete' : 'unlock',
                                    );
                                    setRosterError(null);
                                  }}
                                  className="text-xs text-slate-400 hover:text-red-400 flex items-center gap-1 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>
                                    {rosterAction === 'delete'
                                      ? 'Bekor qilish'
                                      : 'O‘chirish'}
                                  </span>
                                </button>
                              </div>

                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  name={`bv_unlock_pin_nocache_${acc.playerId}`}
                                  autoComplete="off"
                                  data-lpignore="true"
                                  data-form-type="other"
                                  spellCheck={false}
                                  autoCorrect="off"
                                  autoCapitalize="off"
                                  draggable={false}
                                  data-unlock-pin-input="true"
                                  placeholder="Kodni kiriting..."
                                  value={rosterPin}
                                  {...NO_COPY_HANDLERS}
                                  onChange={(e) => {
                                    setRosterPin(e.target.value);
                                    if (rosterError) setRosterError(null);
                                  }}
                                  className="bv-secret-input flex-1 min-w-0 rounded-md bg-[#05070c] border border-slate-700 focus:border-red-500 focus:outline-none px-3 py-2 text-sm text-slate-100 font-mono tracking-wider"
                                />
                                <button
                                  type="submit"
                                  data-unlock-pin-submit="true"
                                  className={`rounded-md px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
                                    rosterAction === 'delete'
                                      ? 'bg-red-700 hover:bg-red-600 text-white'
                                      : 'bg-slate-100 hover:bg-white text-slate-950'
                                  }`}
                                >
                                  {rosterAction === 'delete' ? 'O‘chirish' : 'Ochish'}
                                </button>
                              </div>

                              {rosterError && (
                                <p
                                  className="text-xs font-semibold text-red-400"
                                  role="alert"
                                >
                                  {rosterError}
                                </p>
                              )}
                            </form>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-800/80 text-xs text-slate-500">
                Maksimal 5 ta akkaunt qo‘shiladi. Kodlar hech qayerda ochiq saqlanmaydi va nusxalanmaydi.
              </div>
            </section>

            {/* Right Column: Create New Account (Enforces Max 5 + Required Passcode) */}
            <section aria-label="Create New Account" className="p-6">
              <form
                onSubmit={handleCreateSubmit}
                autoComplete="off"
                className="space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-slate-100">
                    Yangi Akkaunt Ochish
                  </h2>
                  {slotsFull && (
                    <span className="text-xs font-semibold text-red-400">
                      5/5 Limit To‘lgan
                    </span>
                  )}
                </div>

                {slotsFull && (
                  <div className="rounded-lg border border-red-900/60 bg-red-950/25 p-3 text-xs text-red-300">
                    Maksimal 5 ta akkaunt ochish mumkin. Yangi akkaunt ochish uchun chap tarafdagi ro‘yxatdan bitta eski akkauntni kodi bilan o‘chiring.
                  </div>
                )}

                <div className="grid sm:grid-cols-[112px_1fr] gap-4 items-start">
                  <div className="rounded-lg border border-slate-800 bg-[#06090f] p-2.5 flex flex-col items-center gap-2 mx-auto sm:mx-0 w-28">
                    <div className="w-full aspect-square rounded-md overflow-hidden border border-slate-800">
                      <img
                        src={SKIN_PORTRAITS.initiate}
                        alt="Operator Preview"
                        draggable={false}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="text-[11px] font-semibold text-slate-300 truncate max-w-full">
                      {name.trim() || 'Survivor'}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-slate-300">
                        {t(language, 'playerName')}
                      </span>
                      <input
                        type="text"
                        maxLength={20}
                        disabled={slotsFull}
                        data-create-name-input="true"
                        placeholder="Ismingizni yozing..."
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          if (createError) setCreateError(null);
                        }}
                        className="w-full rounded-lg bg-[#05070c] border border-slate-700 focus:border-slate-400 focus:outline-none px-3.5 py-2.5 text-slate-100 text-sm disabled:opacity-50"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="text-xs font-medium text-slate-300">
                        Shaxsiy Kirish Kodi (kamida 4 belgi)
                      </span>
                      <input
                        type="text"
                        name="bv_new_account_pin_nocache"
                        autoComplete="off"
                        data-lpignore="true"
                        data-form-type="other"
                        spellCheck={false}
                        autoCorrect="off"
                        autoCapitalize="off"
                        maxLength={16}
                        disabled={slotsFull}
                        draggable={false}
                        data-create-pin-input="true"
                        placeholder="Kodni kiriting..."
                        value={accountPin}
                        {...NO_COPY_HANDLERS}
                        onChange={(e) => {
                          setAccountPin(e.target.value);
                          if (createError) setCreateError(null);
                        }}
                        className="bv-secret-input w-full rounded-lg bg-[#05070c] border border-slate-700 focus:border-slate-400 focus:outline-none px-3.5 py-2.5 text-slate-100 font-mono text-sm tracking-wider disabled:opacity-50"
                      />
                    </label>
                  </div>
                </div>

                {/* Role Selection */}
                <div className="space-y-1.5">
                  <span className="text-xs font-medium text-slate-400">
                    Jangchi Yo‘nalishi
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {BADGE_OPTIONS.map((b) => {
                      const Icon = b.icon;
                      const active = badgeId === b.id;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          disabled={slotsFull}
                          onClick={() => setBadgeId(b.id)}
                          className={`rounded-lg px-3 py-2 text-xs font-semibold flex items-center justify-between border cursor-pointer transition-colors disabled:opacity-50 ${
                            active
                              ? 'bg-slate-800 border-slate-400 text-slate-100'
                              : 'bg-[#06090f] border-slate-800 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          <span className="flex items-center gap-2 truncate">
                            <Icon className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{b.label}</span>
                          </span>
                          {active && <Check className="w-3.5 h-3.5 text-slate-200 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Desaturated Tactical Swatches */}
                <div className="grid grid-cols-3 gap-3">
                  {(
                    [
                      ['Bosh', skinColor, setSkinColor, SKIN_OPTIONS],
                      ['Zirh', shirtColor, setShirtColor, SHIRT_OPTIONS],
                      ['Shim', pantsColor, setPantsColor, PANTS_OPTIONS],
                    ] as const
                  ).map(([label, current, setter, palette]) => (
                    <div key={label} className="space-y-1.5">
                      <div className="text-xs font-medium text-slate-400">{label}</div>
                      <div className="flex items-center gap-1.5">
                        {palette.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            disabled={slotsFull}
                            aria-label={`${label} ${hex}`}
                            onClick={() => setter(hex)}
                            className={`w-5 h-5 rounded-md border cursor-pointer transition-transform shrink-0 disabled:opacity-50 ${
                              current.toLowerCase() === hex.toLowerCase()
                                ? 'border-white scale-110'
                                : 'border-slate-700 hover:scale-105'
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {createError && (
                  <p className="text-xs font-semibold text-red-400" role="alert">
                    {createError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={slotsFull}
                  data-create-account="true"
                  className="w-full rounded-lg bg-red-600 hover:bg-red-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-display font-bold text-sm py-3 flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{t(language, 'saveAndStart')}</span>
                </button>
              </form>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
