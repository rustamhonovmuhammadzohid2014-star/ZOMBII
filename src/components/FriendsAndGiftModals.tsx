import {
  Check,
  Cloud,
  Crown,
  Gift,
  Inbox,
  Search,
  Send,
  Swords,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  isPlayerOnline,
  type FriendshipRecord,
  type OwnerGiftKind,
  type OwnerGiftRecord,
  type PublicPlayerProfile,
} from '../firebase/social';
import {
  GEAR_CATALOG,
  PET_CATALOG,
  SHIELD_CATALOG,
  SKIN_CATALOG,
  WEAPON_CATALOG,
} from '../game/catalog';
import { t } from '../game/i18n';
import type { GameInviteRecord, MultiplayerMode } from '../game/multiplayer';

interface FriendsModalProps {
  myUid: string | null;
  myDisplayName: string;
  authLoading: boolean;
  language: string;
  players: PublicPlayerProfile[];
  friendships: FriendshipRecord[];
  incomingInvites: GameInviteRecord[];
  outgoingInvites: GameInviteRecord[];
  onSignInGoogle: () => Promise<void>;
  onSendFriendRequest: (target: PublicPlayerProfile) => Promise<void>;
  onAcceptFriend: (pairId: string) => Promise<void>;
  onDeclineOrRemoveFriend: (pairId: string) => Promise<void>;
  onSendGameInvite: (
    friendUid: string,
    friendName: string,
    mode: MultiplayerMode,
  ) => Promise<void>;
  onAcceptGameInvite: (invite: GameInviteRecord) => Promise<void>;
  onDeclineGameInvite: (inviteId: string) => Promise<void>;
  onCancelGameInvite: (inviteId: string) => Promise<void>;
  onOpenGiftForFriend: (friendUid: string) => void;
  onClose: () => void;
}

export function FriendsModal({
  myUid,
  myDisplayName,
  authLoading,
  language,
  players,
  friendships,
  incomingInvites,
  outgoingInvites,
  onSignInGoogle,
  onSendFriendRequest,
  onAcceptFriend,
  onDeclineOrRemoveFriend,
  onSendGameInvite,
  onAcceptGameInvite,
  onDeclineGameInvite,
  onCancelGameInvite,
  onOpenGiftForFriend,
  onClose,
}: FriendsModalProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const pendingIncomingInvites = useMemo(
    () => incomingInvites.filter((inv) => inv.status === 'pending'),
    [incomingInvites],
  );

  const pendingOutgoingInvites = useMemo(
    () => outgoingInvites.filter((inv) => inv.status === 'pending'),
    [outgoingInvites],
  );

  const pendingInviteByFriendUid = useMemo(() => {
    const map = new Map<string, GameInviteRecord>();
    for (const inv of pendingOutgoingInvites) {
      map.set(inv.toUid, inv);
    }
    return map;
  }, [pendingOutgoingInvites]);

  const playerMap = useMemo(() => {
    const map = new Map<string, PublicPlayerProfile>();
    for (const p of players) map.set(p.uid, p);
    return map;
  }, [players]);

  const incomingRequests = useMemo(
    () =>
      friendships.filter(
        (f) => f.status === 'pending' && f.recipientId === myUid,
      ),
    [friendships, myUid],
  );

  const acceptedFriends = useMemo(
    () => friendships.filter((f) => f.status === 'accepted'),
    [friendships],
  );

  const friendshipByOtherUid = useMemo(() => {
    const map = new Map<string, FriendshipRecord>();
    if (!myUid) return map;
    for (const f of friendships) {
      const other = f.users[0] === myUid ? f.users[1] : f.users[0];
      map.set(other, f);
    }
    return map;
  }, [friendships, myUid]);

  const discoverPlayers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return players
      .filter((p) => p.uid !== myUid)
      .filter((p) => {
        const existing = friendshipByOtherUid.get(p.uid);
        return !existing || existing.status !== 'accepted';
      })
      .filter((p) => !q || p.displayNameLower.includes(q))
      .sort((a, b) => Number(isPlayerOnline(b)) - Number(isPlayerOnline(a)));
  }, [players, myUid, friendshipByOtherUid, searchTerm]);

  const runAction = async (key: string, fn: () => Promise<void>, okText?: string) => {
    setBusyId(key);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await fn();
      if (okText) setStatusMsg(okText);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Xatolik yuz berdi.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Do‘stlar va Online Holat"
      className="fixed inset-0 z-30 bg-slate-950/85 flex items-center justify-center p-3 sm:p-6"
    >
      <div className="bv-frame-panel bv-view-enter rounded-2xl w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b-2 border-slate-800 bg-slate-950/90">
          <div className="flex items-center gap-3">
            <div className="bv-slot-frame w-10 h-10 rounded-xl border-cyan-400/60 flex items-center justify-center">
              <Users className="w-5 h-5 text-cyan-300" />
            </div>
            <div>
              <h2 className="font-display text-xl font-extrabold text-white">
                {t(language, 'friends')} · Online / Offline
              </h2>
              <p className="text-xs text-slate-400">
                {myDisplayName} · Do‘st qo‘shing va birga o‘ynang
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Friends"
            className="bv-btn-3d bv-forged-btn rounded-xl bg-slate-900 hover:bg-slate-800 p-2.5 text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto bv-scroll space-y-5">
          {errorMsg && (
            <div className="rounded-xl bg-rose-950/80 border border-rose-500/70 px-4 py-2.5 text-xs font-bold text-rose-200">
              {errorMsg}
            </div>
          )}

          {statusMsg && (
            <div className="rounded-xl bg-emerald-950/80 border border-emerald-400/70 px-4 py-2.5 text-xs font-bold text-emerald-200">
              {statusMsg}
            </div>
          )}

          {!myUid ? (
            <div className="bv-cyan-frame rounded-2xl p-6 text-center space-y-4">
              <Cloud className="w-10 h-10 text-cyan-300 mx-auto" />
              <div className="space-y-1">
                <h3 className="font-display text-lg font-extrabold text-white">
                  Do‘stlar Tarmog‘iga Ulaning
                </h3>
                <p className="text-xs text-slate-300 max-w-md mx-auto">
                  Do‘st qo‘shish, kim Online/Offline ekanini ko‘rish va Owner Gift yuborish/olish uchun Google akkaunt bilan kiring.
                </p>
              </div>
              <button
                type="button"
                disabled={authLoading}
                onClick={() => runAction('google_signin', onSignInGoogle)}
                className="bv-btn-3d bv-btn-animated bv-forged-btn inline-flex items-center gap-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-display font-extrabold text-sm px-6 py-3 cursor-pointer disabled:opacity-50 border-cyan-200"
              >
                <Cloud className="w-4 h-4" />
                <span>
                  {authLoading ? 'Ulanmoqda...' : 'Google bilan Kirish'}
                </span>
              </button>
            </div>
          ) : (
            <>
              {/* Incoming Live Arena Invites */}
              {pendingIncomingInvites.length > 0 && (
                <section className="space-y-2.5">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-rose-300">
                    Kelgan O‘yin Takliflari ({pendingIncomingInvites.length})
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {pendingIncomingInvites.map((inv) => (
                      <div
                        key={inv.id}
                        className="bv-hell-frame rounded-xl p-3.5 border-rose-400/80 flex flex-col gap-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0 flex items-center gap-1.5">
                            <span className="font-display font-bold text-sm text-white truncate">
                              {inv.fromName}
                            </span>
                            {inv.fromIsVip && (
                              <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            )}
                          </div>
                          <span
                            className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded border shrink-0 ${
                              inv.mode === 'duel'
                                ? 'bg-rose-500/20 text-rose-200 border-rose-400/60'
                                : 'bg-cyan-500/20 text-cyan-200 border-cyan-400/60'
                            }`}
                          >
                            {inv.mode === 'duel'
                              ? '1 vs 1 · Zombisiz'
                              : `Birga Co-op · Lv.${inv.levelNumber}`}
                          </span>
                        </div>

                        <div className="text-[11px] text-slate-300">
                          {inv.mode === 'duel'
                            ? 'Sizni zombisiz 1 vs 1 jang arenasiga chaqirdi!'
                            : 'Sizni zombilarga qarshi birga jang qilishga chaqirdi!'}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busyId === inv.id}
                            onClick={() =>
                              runAction(inv.id, () => onAcceptGameInvite(inv))
                            }
                            className="bv-btn-3d bv-btn-animated bv-forged-btn flex-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs px-3 py-2 cursor-pointer flex items-center justify-center gap-1.5 border-emerald-200"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Qabul Qilish</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyId === inv.id}
                            onClick={() =>
                              runAction(inv.id, () => onDeclineGameInvite(inv.id))
                            }
                            className="bv-forged-btn rounded-lg bg-slate-800 hover:bg-rose-900 text-slate-200 font-bold text-xs px-3 py-2 cursor-pointer"
                          >
                            Rad
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Outgoing Pending Match Invites */}
              {pendingOutgoingInvites.length > 0 && (
                <section className="space-y-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-cyan-300">
                    Yuborilgan Takliflar ({pendingOutgoingInvites.length})
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {pendingOutgoingInvites.map((inv) => (
                      <div
                        key={inv.id}
                        className="bv-slot-frame rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 border-cyan-400/50"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">
                            {inv.toName}
                          </div>
                          <div className="text-[11px] text-cyan-300">
                            {inv.mode === 'duel'
                              ? '1 vs 1 Duel · Javob kutilmoqda...'
                              : 'Birga (Zombi) · Javob kutilmoqda...'}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={busyId === inv.id}
                          onClick={() =>
                            runAction(inv.id, () => onCancelGameInvite(inv.id))
                          }
                          className="rounded-lg bg-slate-800 hover:bg-rose-900 border border-slate-700 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 cursor-pointer shrink-0"
                        >
                          Bekor
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Incoming Friend Requests */}
              {incomingRequests.length > 0 && (
                <section className="space-y-2.5">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                    Kelgan O‘rtoqlik So‘rovlari ({incomingRequests.length})
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {incomingRequests.map((req) => (
                      <div
                        key={req.pairId}
                        className="bv-forged-card rounded-xl p-3.5 border-amber-400/60 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="font-display font-bold text-sm text-white truncate">
                            {req.senderName}
                          </div>
                          <div className="text-[11px] text-amber-300">
                            Sizga o‘rtoqlik tashladi
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={busyId === req.pairId}
                            onClick={() =>
                              runAction(req.pairId, () =>
                                onAcceptFriend(req.pairId),
                              )
                            }
                            className="bv-btn-3d bv-forged-btn rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs px-3 py-1.5 cursor-pointer flex items-center gap-1 border-emerald-200"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{t(language, 'accept')}</span>
                          </button>
                          <button
                            type="button"
                            disabled={busyId === req.pairId}
                            onClick={() =>
                              runAction(req.pairId, () =>
                                onDeclineOrRemoveFriend(req.pairId),
                              )
                            }
                            className="bv-forged-btn rounded-lg bg-slate-800 hover:bg-rose-900 text-slate-200 font-bold text-xs px-2.5 py-1.5 cursor-pointer"
                          >
                            {t(language, 'decline')}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Accepted Friends with Online / Offline badge */}
              <section className="space-y-2.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                  Do‘stlarim ({acceptedFriends.length})
                </h3>
                {acceptedFriends.length === 0 ? (
                  <div className="bv-slot-frame rounded-xl p-4 text-xs text-slate-400">
                    Hozircha tasdiqlangan do‘stlar yo‘q. Quyidan o‘yinchilarni topib o‘rtoqlik tashlang!
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-3">
                    {acceptedFriends.map((f) => {
                      const otherUid =
                        f.users[0] === myUid ? f.users[1] : f.users[0];
                      const profile = playerMap.get(otherUid);
                      const friendName =
                        profile?.displayName ??
                        (f.requesterId === myUid
                          ? f.recipientName
                          : f.senderName);
                      const online = profile ? isPlayerOnline(profile) : false;
                      const pendingOut = pendingInviteByFriendUid.get(otherUid);

                      return (
                        <div
                          key={f.pairId}
                          className="bv-forged-card rounded-xl p-3.5 flex flex-col gap-3"
                          style={{
                            borderColor: online
                              ? 'rgba(52, 211, 153, 0.7)'
                              : undefined,
                          }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 space-y-1">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                    online ? 'bg-emerald-400' : 'bg-slate-500'
                                  }`}
                                />
                                <span className="font-display font-bold text-sm text-white truncate">
                                  {friendName}
                                </span>
                                {profile?.isCreatorVip && (
                                  <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                )}
                              </div>
                              <div className="flex items-center gap-2 text-[11px]">
                                <span
                                  className={`font-bold ${
                                    online ? 'text-emerald-300' : 'text-slate-400'
                                  }`}
                                >
                                  {online
                                    ? t(language, 'online')
                                    : t(language, 'offline')}
                                </span>
                                {profile && (
                                  <span className="text-cyan-300 font-mono-num">
                                    Lv.{profile.level}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => onOpenGiftForFriend(otherUid)}
                                className="bv-btn-3d bv-forged-btn rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs px-2.5 py-1.5 cursor-pointer flex items-center gap-1 border-amber-200"
                              >
                                <Gift className="w-3.5 h-3.5" />
                                <span>Gift</span>
                              </button>
                              <button
                                type="button"
                                disabled={busyId === f.pairId}
                                onClick={() =>
                                  runAction(f.pairId, () =>
                                    onDeclineOrRemoveFriend(f.pairId),
                                  )
                                }
                                aria-label="Remove Friend"
                                className="rounded-lg bg-slate-900 hover:bg-rose-950 border border-slate-700 p-1.5 text-slate-400 hover:text-rose-300 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Online 1 vs 1 Duel & Birga Co-op Actions */}
                          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/90">
                            <button
                              type="button"
                              disabled={!online || Boolean(pendingOut) || busyId === `duel:${otherUid}`}
                              onClick={() =>
                                runAction(
                                  `duel:${otherUid}`,
                                  () => onSendGameInvite(otherUid, friendName, 'duel'),
                                  `${friendName} ga 1 vs 1 Duel taklifi yuborildi!`,
                                )
                              }
                              className="bv-btn-3d bv-forged-btn flex-1 min-w-[108px] rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs px-2.5 py-2 cursor-pointer flex items-center justify-center gap-1.5 border-rose-300/60 disabled:opacity-45 disabled:cursor-not-allowed"
                              title={
                                online
                                  ? 'Zombisiz 1 vs 1 jang taklifi yuborish'
                                  : 'Do‘st Online bo‘lganda ochiladi'
                              }
                            >
                              <Swords className="w-3.5 h-3.5 shrink-0" />
                              <span>1 vs 1</span>
                            </button>

                            <button
                              type="button"
                              disabled={!online || Boolean(pendingOut) || busyId === `coop:${otherUid}`}
                              onClick={() =>
                                runAction(
                                  `coop:${otherUid}`,
                                  () => onSendGameInvite(otherUid, friendName, 'coop'),
                                  `${friendName} ga Birga (Zombilar) taklifi yuborildi!`,
                                )
                              }
                              className="bv-btn-3d bv-forged-btn flex-1 min-w-[116px] rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs px-2.5 py-2 cursor-pointer flex items-center justify-center gap-1.5 border-cyan-200 disabled:opacity-45 disabled:cursor-not-allowed"
                              title={
                                online
                                  ? 'Birga zombilarga qarshi chiqish taklifi yuborish'
                                  : 'Do‘st Online bo‘lganda ochiladi'
                              }
                            >
                              <Users className="w-3.5 h-3.5 shrink-0" />
                              <span>Birga (Zombi)</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Discover Players */}
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-cyan-300">
                    Barcha O‘yinchilar ({discoverPlayers.length})
                  </h3>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Ism bo‘yicha qidirish..."
                      className="w-full rounded-xl bg-slate-900 border border-slate-700 focus:border-cyan-400 focus:outline-none pl-9 pr-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>

                {discoverPlayers.length === 0 ? (
                  <div className="bv-slot-frame rounded-xl p-4 text-xs text-slate-400">
                    Mos keluvchi boshqa o‘yinchilar topilmadi.
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-3">
                    {discoverPlayers.map((p) => {
                      const online = isPlayerOnline(p);
                      const existing = friendshipByOtherUid.get(p.uid);
                      const isPendingSent =
                        existing?.status === 'pending' &&
                        existing.requesterId === myUid;

                      return (
                        <div
                          key={p.uid}
                          className="bv-forged-card rounded-xl p-3.5 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`w-2 h-2 rounded-full shrink-0 ${
                                  online ? 'bg-emerald-400' : 'bg-slate-500'
                                }`}
                              />
                              <span className="font-display font-bold text-sm text-white truncate">
                                {p.displayName}
                              </span>
                              {p.isCreatorVip && (
                                <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400 flex items-center gap-2">
                              <span
                                className={
                                  online ? 'text-emerald-300 font-semibold' : ''
                                }
                              >
                                {online
                                  ? t(language, 'online')
                                  : t(language, 'offline')}
                              </span>
                              <span>·</span>
                              <span className="text-cyan-300 font-mono-num">
                                Lv.{p.level}
                              </span>
                            </div>
                          </div>

                          {isPendingSent ? (
                            <span className="text-[11px] font-bold text-amber-300 bg-amber-500/15 border border-amber-400/50 rounded-lg px-2.5 py-1.5 shrink-0">
                              Kutilmoqda
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={busyId === p.uid}
                              onClick={() =>
                                runAction(p.uid, () => onSendFriendRequest(p))
                              }
                              className="bv-btn-3d bv-forged-btn rounded-lg bg-cyan-500/20 hover:bg-cyan-400 text-cyan-200 hover:text-slate-950 border-cyan-400/60 font-bold text-xs px-3 py-1.5 cursor-pointer flex items-center gap-1.5 shrink-0"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>{t(language, 'sendFriendRequest')}</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

interface OwnerGiftModalProps {
  myUid: string | null;
  myDisplayName: string;
  myIsVip: boolean;
  authLoading: boolean;
  language: string;
  initialFriendUid?: string | null;
  friends: {
    uid: string;
    displayName: string;
    isVip: boolean;
    online: boolean;
  }[];
  incomingGifts: OwnerGiftRecord[];
  sentGifts: OwnerGiftRecord[];
  onSignInGoogle: () => Promise<void>;
  onSendGift: (params: {
    toUid: string;
    toName: string;
    kind: OwnerGiftKind;
    itemId: string;
    itemLabel: string;
    amount: number;
    message: string;
  }) => Promise<void>;
  onClaimGift: (gift: OwnerGiftRecord) => Promise<void>;
  onClose: () => void;
}

export function OwnerGiftModal({
  myUid,
  authLoading,
  language,
  initialFriendUid,
  friends,
  incomingGifts,
  sentGifts,
  onSignInGoogle,
  onSendGift,
  onClaimGift,
  onClose,
}: OwnerGiftModalProps) {
  const unclaimedCount = incomingGifts.filter((g) => !g.claimed).length;
  const [tab, setTab] = useState<'inbox' | 'send'>(
    initialFriendUid ? 'send' : unclaimedCount > 0 ? 'inbox' : 'send',
  );
  const [recipientUid, setRecipientUid] = useState<string>(
    initialFriendUid ?? friends[0]?.uid ?? '',
  );
  const [kind, setKind] = useState<OwnerGiftKind>('gems');
  const [selectedItemId, setSelectedItemId] = useState<string>('');
  const [amount, setAmount] = useState<number>(1000);
  const [message, setMessage] = useState<string>('');
  const [busy, setBusy] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const itemOptions = useMemo(() => {
    if (kind === 'weapon') {
      return WEAPON_CATALOG.map((w) => ({ id: w.id, label: w.name }));
    }
    if (kind === 'skin') {
      return SKIN_CATALOG.map((s) => ({ id: s.id, label: s.name }));
    }
    if (kind === 'gear') {
      return GEAR_CATALOG.map((g) => ({ id: g.id, label: g.name }));
    }
    if (kind === 'shield') {
      return SHIELD_CATALOG.map((s) => ({ id: s.id, label: s.name }));
    }
    if (kind === 'pet') {
      return PET_CATALOG.map((p) => ({
        id: p.id,
        label: `${p.name} (${p.rarity})`,
      }));
    }
    return [];
  }, [kind]);

  const activeItem =
    itemOptions.find((o) => o.id === selectedItemId) ?? itemOptions[0];

  const effectiveRecipientUid =
    friends.find((f) => f.uid === recipientUid)?.uid ?? friends[0]?.uid ?? '';
  const recipientObj = friends.find((f) => f.uid === effectiveRecipientUid);

  const handleSendSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientObj) return;
    setBusy('send');
    setFeedback(null);
    try {
      const isCurrency = kind === 'coins' || kind === 'gems';
      const itemId = isCurrency ? kind : (activeItem?.id ?? '');
      const itemLabel = isCurrency
        ? kind === 'coins'
          ? `${amount.toLocaleString()} Coins`
          : `${amount.toLocaleString()} Gems`
        : (activeItem?.label ?? 'Owner Gift');

      await onSendGift({
        toUid: recipientObj.uid,
        toName: recipientObj.displayName,
        kind,
        itemId,
        itemLabel,
        amount: isCurrency ? Math.max(1, amount) : 1,
        message,
      });
      setMessage('');
      setFeedback(`${recipientObj.displayName} ga sovg‘a yuborildi!`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Yuborib bo‘lmadi.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Owner Gift"
      className="fixed inset-0 z-30 bg-slate-950/85 flex items-center justify-center p-3 sm:p-6"
    >
      <div className="bv-hell-frame bv-view-enter rounded-2xl w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b-2 border-slate-800 bg-slate-950/90">
          <div className="flex items-center gap-3">
            <div className="bv-slot-frame w-10 h-10 rounded-xl border-amber-400/65 flex items-center justify-center">
              <Gift className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="font-display text-xl font-extrabold text-white">
                {t(language, 'ownerGift')}
              </h2>
              <p className="text-xs text-slate-400">
                Do‘stlaringizga istalgan qurol, skin, jihoz, pet, Coin yoki Gem tashlang!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Owner Gift"
            className="bv-btn-3d bv-forged-btn rounded-xl bg-slate-900 hover:bg-slate-800 p-2.5 text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {myUid && (
          <div className="flex items-center gap-2 px-6 py-3 bg-slate-950/95 border-b-2 border-slate-800">
            <button
              type="button"
              onClick={() => setTab('inbox')}
              className={`rounded-xl px-4 py-2 text-xs font-extrabold flex items-center gap-2 border-2 cursor-pointer ${
                tab === 'inbox'
                  ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              <Inbox className="w-4 h-4" />
              <span>
                Kelgan Sovg‘alar ({unclaimedCount})
              </span>
            </button>
            <button
              type="button"
              onClick={() => setTab('send')}
              className={`rounded-xl px-4 py-2 text-xs font-extrabold flex items-center gap-2 border-2 cursor-pointer ${
                tab === 'send'
                  ? 'bg-amber-400/20 text-amber-200 border-amber-400'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              <Send className="w-4 h-4" />
              <span>Sovg‘a Tashlash</span>
            </button>
          </div>
        )}

        <div className="p-5 sm:p-6 overflow-y-auto bv-scroll space-y-5">
          {feedback && (
            <div className="rounded-xl bg-cyan-950/75 border border-cyan-400/60 px-4 py-2.5 text-xs font-bold text-cyan-200">
              {feedback}
            </div>
          )}

          {!myUid ? (
            <div className="bv-cyan-frame rounded-2xl p-6 text-center space-y-4">
              <Cloud className="w-10 h-10 text-cyan-300 mx-auto" />
              <div className="space-y-1">
                <h3 className="font-display text-lg font-extrabold text-white">
                  Owner Gift Uchun Google Bilan Kiring
                </h3>
                <p className="text-xs text-slate-300 max-w-md mx-auto">
                  Do‘stingiz yuborgan sovg‘alarni olish yoki do‘stingizga sovg‘a yuborish uchun bulut akkauntingizga kiring.
                </p>
              </div>
              <button
                type="button"
                disabled={authLoading}
                onClick={onSignInGoogle}
                className="bv-btn-3d bv-btn-animated bv-forged-btn inline-flex items-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-sm px-6 py-3 cursor-pointer disabled:opacity-50 border-amber-200"
              >
                <Cloud className="w-4 h-4" />
                <span>
                  {authLoading ? 'Ulanmoqda...' : 'Google bilan Kirish'}
                </span>
              </button>
            </div>
          ) : tab === 'inbox' ? (
            <div className="space-y-3">
              {incomingGifts.length === 0 ? (
                <div className="bv-slot-frame rounded-xl p-6 text-center text-xs text-slate-400">
                  Hozircha sizga kelgan Owner Gift sovg‘alari yo‘q.
                </div>
              ) : (
                incomingGifts.map((gift) => (
                  <div
                    key={gift.id}
                    className="bv-forged-card rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    style={{
                      borderColor: gift.claimed
                        ? undefined
                        : 'rgba(251, 191, 36, 0.8)',
                    }}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs font-bold">
                        <span className="text-amber-300 flex items-center gap-1">
                          {gift.fromIsVip && (
                            <Crown className="w-3.5 h-3.5 text-amber-400" />
                          )}
                          {gift.fromName}
                        </span>
                        <span className="text-slate-500">·</span>
                        <span className="uppercase text-[10px] tracking-wider text-cyan-300">
                          {gift.kind}
                        </span>
                      </div>
                      <div className="font-display text-base font-extrabold text-white">
                        {gift.itemLabel}
                      </div>
                      {gift.message && (
                        <p className="text-xs text-slate-300 italic">
                          “{gift.message}”
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={gift.claimed || busy === gift.id}
                      onClick={async () => {
                        setBusy(gift.id);
                        setFeedback(null);
                        try {
                          await onClaimGift(gift);
                          setFeedback(`${gift.itemLabel} olindi!`);
                        } catch (err) {
                          setFeedback(
                            err instanceof Error
                              ? err.message
                              : 'Olib bo‘lmadi.',
                          );
                        } finally {
                          setBusy(null);
                        }
                      }}
                      className={`bv-btn-3d bv-forged-btn rounded-xl px-5 py-2.5 font-display font-extrabold text-xs uppercase tracking-wider shrink-0 cursor-pointer disabled:opacity-55 ${
                        gift.claimed
                          ? 'bg-emerald-950/70 text-emerald-300 border-emerald-500/40'
                          : 'bv-btn-animated bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-200'
                      }`}
                    >
                      {gift.claimed
                        ? 'Olingan'
                        : busy === gift.id
                        ? 'Olinmoqda...'
                        : t(language, 'claimGift')}
                    </button>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="space-y-5">
              {friends.length === 0 ? (
                <div className="bv-slot-frame rounded-xl p-5 text-center text-xs text-slate-300 space-y-2">
                  <p className="font-bold text-amber-300">
                    Avval Do‘stlar bo‘limidan do‘st qo‘shing!
                  </p>
                  <p className="text-slate-400">
                    Faqat tasdiqlangan do‘stlarga Owner Gift yuborish mumkin.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSendSubmit} className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <label className="block space-y-1">
                      <span className="text-xs font-bold uppercase text-slate-300">
                        Qabul Qiluvchi Do‘st
                      </span>
                      <select
                        value={effectiveRecipientUid}
                        onChange={(e) => setRecipientUid(e.target.value)}
                        className="w-full rounded-xl bg-slate-900 border-2 border-slate-700 focus:border-amber-400 px-3 py-2.5 text-sm text-white font-semibold"
                      >
                        {friends.map((f) => (
                          <option key={f.uid} value={f.uid}>
                            {f.displayName} ({f.online ? 'Online' : 'Offline'})
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block space-y-1">
                      <span className="text-xs font-bold uppercase text-slate-300">
                        Sovg‘a Turi
                      </span>
                      <select
                        value={kind}
                        onChange={(e) => {
                          setKind(e.target.value as OwnerGiftKind);
                          setSelectedItemId('');
                        }}
                        className="w-full rounded-xl bg-slate-900 border-2 border-slate-700 focus:border-amber-400 px-3 py-2.5 text-sm text-white font-semibold"
                      >
                        <option value="gems">Gems (Olmos)</option>
                        <option value="coins">Coins (Tanga)</option>
                        <option value="weapon">Qurol (Hanjar/Kamon/Avtomat)</option>
                        <option value="skin">Skin (3D Kostyum)</option>
                        <option value="gear">Odam Jihozi (Dubulg‘a/Qanot)</option>
                        <option value="shield">Qalqon (Shield)</option>
                        <option value="pet">Pet (Hamroh)</option>
                      </select>
                    </label>
                  </div>

                  {kind === 'coins' || kind === 'gems' ? (
                    <label className="block space-y-1">
                      <span className="text-xs font-bold uppercase text-slate-300">
                        Miqdor ({kind === 'coins' ? 'Coins' : 'Gems'})
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={100000000}
                        value={amount}
                        onChange={(e) =>
                          setAmount(Math.max(1, Number(e.target.value) || 1))
                        }
                        className="w-full rounded-xl bg-slate-900 border-2 border-slate-700 focus:border-amber-400 px-3 py-2.5 text-sm font-mono-num font-bold text-white"
                      />
                    </label>
                  ) : (
                    <label className="block space-y-1">
                      <span className="text-xs font-bold uppercase text-slate-300">
                        Narsani Tanlang
                      </span>
                      <select
                        value={activeItem?.id ?? ''}
                        onChange={(e) => setSelectedItemId(e.target.value)}
                        className="w-full rounded-xl bg-slate-900 border-2 border-slate-700 focus:border-amber-400 px-3 py-2.5 text-sm text-white font-semibold"
                      >
                        {itemOptions.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  <label className="block space-y-1">
                    <span className="text-xs font-bold uppercase text-slate-300">
                      Xabar (Ixtiyoriy)
                    </span>
                    <input
                      type="text"
                      maxLength={120}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Omad tilayman! Mana sovg‘a..."
                      className="w-full rounded-xl bg-slate-900 border-2 border-slate-700 focus:border-amber-400 px-3 py-2.5 text-sm text-white"
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={busy === 'send' || !recipientObj}
                    className="bv-btn-3d bv-btn-animated bv-forged-btn w-full rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold py-3 text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 border-amber-200"
                  >
                    <Send className="w-4 h-4" />
                    <span>
                      {busy === 'send'
                        ? 'Yuborilmoqda...'
                        : t(language, 'sendGift')}
                    </span>
                  </button>
                </form>
              )}

              {sentGifts.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Yuborilgan Sovg‘alar ({sentGifts.length})
                  </div>
                  <div className="space-y-1.5">
                    {sentGifts.slice(0, 6).map((sg) => (
                      <div
                        key={sg.id}
                        className="bv-slot-frame rounded-lg px-3 py-2 flex items-center justify-between text-xs"
                      >
                        <span className="text-slate-200 font-semibold truncate">
                          → {sg.toName}: {sg.itemLabel}
                        </span>
                        <span
                          className={`font-bold shrink-0 ${
                            sg.claimed ? 'text-emerald-300' : 'text-amber-300'
                          }`}
                        >
                          {sg.claimed ? 'Olingan' : 'Kutilmoqda'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
