import { onAuthStateChanged, type User } from 'firebase/auth';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CreateAccountModal } from './components/CreateAccountModal';
import { EggHatchModal } from './components/EggHatchModal';
import {
  FriendsModal,
  OwnerGiftModal,
} from './components/FriendsAndGiftModals';
import { HudOverlay, type ActiveModal } from './components/HudOverlay';
import { IntroStoryModal } from './components/IntroStoryModal';
import {
  CustomizeModal,
  DailyRewardModal,
  PauseModal,
  QuestsModal,
  SettingsModal,
} from './components/MetaModals';
import { MobileControls } from './components/MobileControls';
import { SecretCodeModal } from './components/SecretCodeModal';
import {
  InventoryModal,
  PetsCodexModal,
  ShopModal,
  type ShopTabId,
} from './components/ShopAndInventoryModals';
import {
  LevelDefeatModal,
  LevelVictoryModal,
  MultiplayerResultModal,
  TitleOverlay,
} from './components/TitleOverlay';
import {
  auth,
  signInWithGoogle,
  signOutFirebase,
  testConnection,
} from './firebase/client';
import {
  acceptFriendRequest,
  claimOwnerGiftInCloud,
  isPlayerOnline,
  removeOrDeclineFriendship,
  sendFriendRequest,
  sendGameInvite,
  sendOwnerGift,
  setCloudPresence,
  subscribeFriendships,
  subscribeIncomingGameInvites,
  subscribeIncomingGifts,
  subscribeOutgoingGameInvites,
  subscribePlayersDirectory,
  subscribeSentGifts,
  syncPlayerProfileToCloud,
  updateGameInviteStatus,
  type FriendshipRecord,
  type OwnerGiftKind,
  type OwnerGiftRecord,
  type PublicPlayerProfile,
} from './firebase/social';
import { soundEngine } from './game/audio';
import {
  EGG_CATALOG,
  GEAR_MAP,
  QUEST_CATALOG,
  SHIELD_MAP,
  WEAPON_MAP,
} from './game/catalog';
import { getCampaignLevelConfig, ZOMBIE_TIERS } from './game/combat';
import {
  awardCurrency,
  canClaimDailyReward,
  claimDailyReward,
  claimQuestReward,
  completeCampaignLevel,
  computeMultipliers,
  computePlayerCombatStats,
  createCreatorVipAccount,
  createExplorerAccount,
  equipGear,
  equipShield,
  equipSkin,
  equipWeapon,
  getInitialGamePhase,
  getQuestProgressValue,
  logoutAccount,
  purchaseAndHatchEgg,
  purchaseGear,
  purchaseShield,
  purchaseSkin,
  purchaseWeapon,
  receiveOwnerGift,
  removeAccountFromVault,
  toggleEquipPet,
  unlockAccountFromVault,
  updatePlayerProfile,
  upsertAccountInVault,
  verifyCreatorCode,
} from './game/economy';
import type {
  CollectibleNodeDef,
  InteractZone,
  SecretInteractKind,
  SecretInteractZone,
  TreasureChestDef,
} from './game/physics';
import {
  canSendGameInvite,
  type GameInviteRecord,
  type MultiplayerMode,
  type MultiplayerSession,
} from './game/multiplayer';
import { gameStorage } from './game/storage';
import type {
  CharacterAppearance,
  EggDefinition,
  GamePhase,
  GameSettings,
  PetDefinition,
  PlayerPosition,
  PlayerSaveData,
  ZombieSizeTier,
} from './game/types';
import {
  BlockverseCanvas,
  type BossHudInfo,
  type MobileInputState,
  type MultiplayerEndedInfo,
  type MultiplayerHudUpdate,
} from './three/BlockverseCanvas';

function detectTouchHardware(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    (navigator.maxTouchPoints ?? 0) > 0 ||
    'ontouchstart' in window ||
    window.matchMedia?.('(pointer: coarse)').matches === true
  );
}

export default function App() {
  const [accountsVault, setAccountsVault] = useState<PlayerSaveData[]>(() =>
    gameStorage.loadAccounts(),
  );
  const accountsVaultRef = useRef<PlayerSaveData[]>(accountsVault);
  accountsVaultRef.current = accountsVault;

  const [save, setSave] = useState<PlayerSaveData>(() => {
    const loaded = gameStorage.load();
    soundEngine.enabled = loaded.settings.soundEnabled;
    return loaded;
  });

  // Creator VIP asks for passcode on every launch; regular saved profiles go straight to Lobby
  const [phase, setPhase] = useState<GamePhase>(() => {
    const autostart =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1';
    return getInitialGamePhase(save, autostart);
  });

  const [hasTouchHardware, setHasTouchHardware] = useState<boolean>(() =>
    detectTouchHardware(),
  );

  useEffect(() => {
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || e.pointerType === 'pen') {
        setHasTouchHardware(true);
      }
    };
    const onTouch = () => setHasTouchHardware(true);
    const onResize = () => {
      if (detectTouchHardware()) {
        setHasTouchHardware(true);
      }
    };
    window.addEventListener('pointerdown', onPointer, { passive: true });
    window.addEventListener('touchstart', onTouch, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('pointerdown', onPointer);
      window.removeEventListener('touchstart', onTouch);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  const touchMode = save.settings.touchControlsMode ?? 'auto';
  const touchControlsVisible =
    touchMode === 'on' || (touchMode === 'auto' && hasTouchHardware);

  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [shopInitialTab, setShopInitialTab] = useState<ShopTabId>('daggers');
  const [giftTargetFriendUid, setGiftTargetFriendUid] = useState<string | null>(
    null,
  );
  const [temporaryWeaponId, setTemporaryWeaponId] = useState<string | null>(
    null,
  );
  const [nearbySecret, setNearbySecret] = useState<SecretInteractZone | null>(
    null,
  );
  const [secretCodeModalKind, setSecretCodeModalKind] =
    useState<SecretInteractKind | null>(null);
  const [secretUnlockSignal, setSecretUnlockSignal] = useState<{
    kind: SecretInteractKind;
    nonce: number;
  } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [waveTriggerKey, setWaveTriggerKey] = useState(1);

  // Firebase Auth & Social Cloud State
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [playersDirectory, setPlayersDirectory] = useState<
    PublicPlayerProfile[]
  >([]);
  const [friendships, setFriendships] = useState<FriendshipRecord[]>([]);
  const [incomingGifts, setIncomingGifts] = useState<OwnerGiftRecord[]>([]);
  const [sentGifts, setSentGifts] = useState<OwnerGiftRecord[]>([]);
  const [incomingGameInvites, setIncomingGameInvites] = useState<
    GameInviteRecord[]
  >([]);
  const [outgoingGameInvites, setOutgoingGameInvites] = useState<
    GameInviteRecord[]
  >([]);
  const [multiplayerSession, setMultiplayerSession] =
    useState<MultiplayerSession | null>(null);
  const [multiplayerHud, setMultiplayerHud] =
    useState<MultiplayerHudUpdate | null>(null);
  const [multiplayerEnded, setMultiplayerEnded] =
    useState<MultiplayerEndedInfo | null>(null);
  const [rematchSignal, setRematchSignal] = useState(0);
  const joinedInviteIdsRef = useRef<Set<string>>(new Set());
  const multiplayerSessionRef = useRef<MultiplayerSession | null>(null);
  multiplayerSessionRef.current = multiplayerSession;

  const combatStats = useMemo(() => computePlayerCombatStats(save), [save]);
  const [playerHp, setPlayerHp] = useState(combatStats.maxHp);
  const [maxPlayerHp, setMaxPlayerHp] = useState(combatStats.maxHp);
  const [shieldBlocking, setShieldBlocking] = useState(false);

  const [waveStatus, setWaveStatus] = useState<{
    stageIndex: 1 | 2 | 3;
    stageLabel: string;
    zombiesRemaining: number;
    bossInfo: BossHudInfo | null;
  }>({
    stageIndex: 1,
    stageLabel: '1-Mashq',
    zombiesRemaining: 5,
    bossInfo: null,
  });

  const [victorySummary, setVictorySummary] = useState<{
    clearedLevel: number;
    starsEarned: 1 | 2 | 3;
    coinsAwarded: number;
    gemsAwarded: number;
    xpAwarded: number;
    nextLevelNumber: number;
  } | null>(null);

  const [abilityCooldown, setAbilityCooldown] = useState({
    remaining: 0,
    total: 4.5,
  });
  const [hatchReveal, setHatchReveal] = useState<{
    egg: EggDefinition;
    pet: PetDefinition;
  } | null>(null);
  const [resetSignal, setResetSignal] = useState(0);

  const mobileInputRef = useRef<MobileInputState>({
    moveX: 0,
    moveZ: 0,
    jumpQueued: false,
    runActive: false,
    attackQueued: false,
    attackHeld: false,
    abilityQueued: false,
    blockActive: false,
  });

  useEffect(() => {
    setMaxPlayerHp(combatStats.maxHp);
    if (phase !== 'playing') {
      setPlayerHp(combatStats.maxHp);
    }
  }, [combatStats.maxHp, phase]);

  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  }, []);

  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  const saveRef = useRef<PlayerSaveData>(save);
  saveRef.current = save;

  const syncVaultWithSave = useCallback((next: PlayerSaveData) => {
    if (!next.profileCreated) return;
    const upserted = upsertAccountInVault(accountsVaultRef.current, next);
    if (upserted.ok && upserted.vault !== accountsVaultRef.current) {
      accountsVaultRef.current = upserted.vault;
      gameStorage.saveAccounts(upserted.vault);
      setAccountsVault(upserted.vault);
    }
  }, []);

  const commitSave = useCallback(
    (next: PlayerSaveData) => {
      saveRef.current = next;
      gameStorage.save(next);
      syncVaultWithSave(next);
      setSave(next);
    },
    [syncVaultWithSave],
  );

  const updateSave = useCallback(
    (updater: (prev: PlayerSaveData) => PlayerSaveData) => {
      setSave((prev) => {
        const next = updater(prev);
        saveRef.current = next;
        gameStorage.save(next);
        syncVaultWithSave(next);
        return next;
      });
    },
    [syncVaultWithSave],
  );

  // Firebase bootstrap & auth listener
  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
    });
    return unsub;
  }, []);

  // Sync player profile & real-time listeners only when signed in
  useEffect(() => {
    if (!authUser) {
      setPlayersDirectory([]);
      setFriendships([]);
      setIncomingGifts([]);
      setSentGifts([]);
      setIncomingGameInvites([]);
      setOutgoingGameInvites([]);
      return;
    }

    const uid = authUser.uid;
    void syncPlayerProfileToCloud(uid, saveRef.current, authUser.email, true);

    const unsubPlayers = subscribePlayersDirectory(setPlayersDirectory);
    const unsubFriends = subscribeFriendships(uid, setFriendships);
    const unsubInbox = subscribeIncomingGifts(uid, setIncomingGifts);
    const unsubSent = subscribeSentGifts(uid, setSentGifts);
    const unsubInGameInvites = subscribeIncomingGameInvites(
      uid,
      setIncomingGameInvites,
    );
    const unsubOutGameInvites = subscribeOutgoingGameInvites(
      uid,
      setOutgoingGameInvites,
    );

    const heartbeat = window.setInterval(() => {
      void setCloudPresence(uid, !document.hidden);
    }, 20_000);

    const onVisibility = () => {
      void setCloudPresence(uid, !document.hidden);
    };
    const onUnload = () => {
      void setCloudPresence(uid, false);
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('beforeunload', onUnload);

    return () => {
      unsubPlayers();
      unsubFriends();
      unsubInbox();
      unsubSent();
      unsubInGameInvites();
      unsubOutGameInvites();
      window.clearInterval(heartbeat);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('beforeunload', onUnload);
      void setCloudPresence(uid, false);
    };
  }, [authUser]);

  // Keep cloud directory updated when name/level/VIP/language changes
  useEffect(() => {
    if (!authUser) return;
    void syncPlayerProfileToCloud(
      authUser.uid,
      save,
      authUser.email,
      !document.hidden,
    );
  }, [
    authUser,
    save.displayName,
    save.level,
    save.isCreatorVip,
    save.appearance.equippedSkinId,
    save.appearance.badgeId,
    save.language,
  ]);

  const handleGoogleSignIn = useCallback(async () => {
    setAuthLoading(true);
    try {
      const user = await signInWithGoogle();
      await syncPlayerProfileToCloud(user.uid, saveRef.current, user.email, true);
      showToast('Google Cloud akkaunti ulandi!');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Google orqali kirib bo‘lmadi.',
      );
    } finally {
      setAuthLoading(false);
    }
  }, [showToast]);

  const acceptedFriendsList = useMemo(() => {
    if (!authUser) return [];
    const map = new Map(playersDirectory.map((p) => [p.uid, p]));
    return friendships
      .filter((f) => f.status === 'accepted')
      .map((f) => {
        const otherUid = f.users[0] === authUser.uid ? f.users[1] : f.users[0];
        const p = map.get(otherUid);
        return {
          uid: otherUid,
          displayName:
            p?.displayName ??
            (f.requesterId === authUser.uid ? f.recipientName : f.senderName),
          isVip: Boolean(p?.isCreatorVip),
          online: p ? isPlayerOnline(p) : false,
        };
      });
  }, [authUser, friendships, playersDirectory]);

  const onlineFriendsCount = useMemo(
    () => acceptedFriendsList.filter((f) => f.online).length,
    [acceptedFriendsList],
  );

  const unclaimedGiftsCount = useMemo(
    () => incomingGifts.filter((g) => !g.claimed).length,
    [incomingGifts],
  );

  const pendingIncomingGameInvites = useMemo(
    () => incomingGameInvites.filter((inv) => inv.status === 'pending'),
    [incomingGameInvites],
  );

  const leaveMultiplayerSession = useCallback(() => {
    const cur = multiplayerSessionRef.current;
    setMultiplayerSession(null);
    setMultiplayerHud(null);
    setMultiplayerEnded(null);
    setRematchSignal(0);
    if (cur?.inviteId) {
      void updateGameInviteStatus(cur.inviteId, 'finished').catch(() => {});
    }
  }, []);

  const enterMultiplayerSession = useCallback(
    (session: MultiplayerSession) => {
      soundEngine.playLevelUp();
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      setActiveModal(null);
      setSecretCodeModalKind(null);
      setSecretUnlockSignal(null);
      setNearbySecret(null);
      setVictorySummary(null);
      setMultiplayerEnded(null);
      setMultiplayerHud(null);
      setRematchSignal(0);
      setMultiplayerSession(session);
      setWaveTriggerKey((k) => k + 1);
      setPhase('playing');
    },
    [],
  );

  // Auto-enter arena when an outgoing friend invite is accepted
  useEffect(() => {
    if (!authUser) return;
    if (phase === 'intro' || phase === 'account') return;
    const accepted = outgoingGameInvites.find(
      (inv) =>
        inv.status === 'accepted' && !joinedInviteIdsRef.current.has(inv.id),
    );
    if (!accepted) return;

    joinedInviteIdsRef.current.add(accepted.id);
    const peerProfile = playersDirectory.find((p) => p.uid === accepted.toUid);
    enterMultiplayerSession({
      inviteId: accepted.id,
      roomId: accepted.roomId,
      mode: accepted.mode,
      levelNumber: accepted.levelNumber,
      myUid: authUser.uid,
      peerUid: accepted.toUid,
      peerName: accepted.toName,
      peerIsVip: Boolean(peerProfile?.isCreatorVip),
    });
    showToast(
      accepted.mode === 'duel'
        ? `${accepted.toName} 1 vs 1 jangni qabul qildi! Arenaga kirilmoqda...`
        : `${accepted.toName} Birga o‘yinni qabul qildi! Arenaga kirilmoqda...`,
    );
  }, [
    authUser,
    phase,
    outgoingGameInvites,
    playersDirectory,
    enterMultiplayerSession,
    showToast,
  ]);

  const handleSendGameInvite = useCallback(
    async (friendUid: string, friendName: string, mode: MultiplayerMode) => {
      const friend = acceptedFriendsList.find((f) => f.uid === friendUid);
      const check = canSendGameInvite({
        myUid: authUser?.uid ?? null,
        targetUid: friendUid,
        isAcceptedFriend: Boolean(friend),
        targetOnline: Boolean(friend?.online),
      });
      if (!check.ok || !authUser) {
        throw new Error(check.reason ?? 'Taklif yuborib bo‘lmadi.');
      }
      const roomId = `room_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
      await sendGameInvite({
        roomId,
        mode,
        fromUid: authUser.uid,
        fromName: saveRef.current.displayName,
        fromIsVip: Boolean(saveRef.current.isCreatorVip),
        toUid: friendUid,
        toName: friendName,
        levelNumber: saveRef.current.selectedCampaignLevel,
      });
      soundEngine.playClick();
      showToast(
        mode === 'duel'
          ? `${friendName} ga 1 vs 1 Duel taklifi yuborildi!`
          : `${friendName} ga Birga (Zombi) taklifi yuborildi!`,
      );
    },
    [authUser, acceptedFriendsList, showToast],
  );

  const handleAcceptGameInvite = useCallback(
    async (invite: GameInviteRecord) => {
      if (!authUser) return;
      joinedInviteIdsRef.current.add(invite.id);
      await updateGameInviteStatus(invite.id, 'accepted');
      enterMultiplayerSession({
        inviteId: invite.id,
        roomId: invite.roomId,
        mode: invite.mode,
        levelNumber: invite.levelNumber,
        myUid: authUser.uid,
        peerUid: invite.fromUid,
        peerName: invite.fromName,
        peerIsVip: invite.fromIsVip,
      });
    },
    [authUser, enterMultiplayerSession],
  );

  const handleDeclineGameInvite = useCallback(async (inviteId: string) => {
    await updateGameInviteStatus(inviteId, 'declined');
    soundEngine.playClick();
  }, []);

  const handleCancelGameInvite = useCallback(async (inviteId: string) => {
    await updateGameInviteStatus(inviteId, 'cancelled');
    soundEngine.playClick();
  }, []);

  const campaignLevelCfg = useMemo(
    () => getCampaignLevelConfig(save.selectedCampaignLevel),
    [save.selectedCampaignLevel],
  );

  const handleStartGame = useCallback(() => {
    soundEngine.playClick();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    leaveMultiplayerSession();
    setActiveModal(null);
    setSecretCodeModalKind(null);
    setSecretUnlockSignal(null);
    setNearbySecret(null);
    setVictorySummary(null);
    setWaveTriggerKey((k) => k + 1);
    setPhase('playing');
  }, [leaveMultiplayerSession]);

  const handleSecretInteractRequest = useCallback(
    (kind: SecretInteractKind) => {
      soundEngine.playClick();
      if (nearbySecret?.kind === kind && nearbySecret.alreadyUnlocked) {
        setSecretUnlockSignal({ kind, nonce: Date.now() });
      } else {
        setSecretCodeModalKind(kind);
      }
    },
    [nearbySecret],
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phase === 'title' && !activeModal) {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          handleStartGame();
        }
      } else if (phase === 'playing') {
        if (secretCodeModalKind !== null) {
          if (e.code === 'Escape') {
            e.preventDefault();
            setSecretCodeModalKind(null);
          }
          return;
        }
        if (e.code === 'Escape' || e.code === 'KeyP') {
          e.preventDefault();
          setPhase('paused');
        }
      } else if (phase === 'paused') {
        if (e.code === 'Escape' || e.code === 'KeyP') {
          e.preventDefault();
          setPhase('playing');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, activeModal, secretCodeModalKind, handleStartGame]);

  const multipliers = useMemo(() => computeMultipliers(save), [save]);

  const equippedPetIds = useMemo(
    () =>
      save.equippedPetUids
        .map((uid) => save.ownedPets.find((p) => p.uid === uid)?.petId ?? '')
        .filter(Boolean),
    [save.equippedPetUids, save.ownedPets],
  );

  const claimableQuestsCount = useMemo(
    () =>
      QUEST_CATALOG.filter((q) => {
        const val = getQuestProgressValue(save, q.metric);
        return val >= q.target && !save.questState[q.id]?.claimed;
      }).length,
    [save],
  );

  const dailyAvailable = useMemo(() => canClaimDailyReward(save), [save]);

  const handleSelectLanguage = useCallback(
    (langCode: string) => {
      updateSave((prev) => ({
        ...prev,
        language: langCode,
      }));
    },
    [updateSave],
  );

  const handleFinishIntro = useCallback(() => {
    soundEngine.playClick();
    updateSave((prev) => ({
      ...prev,
      introSeen: true,
    }));
    setPhase('account');
  }, [updateSave]);

  const handleCreateAccount = useCallback(
    (
      name: string,
      skinColor: string,
      shirtColor: string,
      pantsColor: string,
      badgeId: string,
      accountPin: string,
    ): { ok: boolean; error?: string } => {
      const res = createExplorerAccount(
        saveRef.current,
        name,
        skinColor,
        shirtColor,
        pantsColor,
        badgeId,
        Date.now(),
        accountPin,
        accountsVaultRef.current.length,
      );
      if (!res.ok) {
        if (res.error) showToast(res.error);
        return { ok: false, error: res.error };
      }
      const vaultRes = upsertAccountInVault(accountsVaultRef.current, res.save);
      if (!vaultRes.ok) {
        if (vaultRes.error) showToast(vaultRes.error);
        return { ok: false, error: vaultRes.error };
      }
      accountsVaultRef.current = vaultRes.vault;
      gameStorage.saveAccounts(vaultRes.vault);
      setAccountsVault(vaultRes.vault);

      saveRef.current = res.save;
      gameStorage.save(res.save);
      setSave(res.save);
      soundEngine.playLevelUp();
      setPhase('title');
      showToast(`Xush kelibsiz, ${res.save.displayName}!`);
      return { ok: true };
    },
    [showToast],
  );

  const handleUnlockAccount = useCallback(
    (accountId: string, enteredPin: string): { ok: boolean; error?: string } => {
      const res = unlockAccountFromVault(
        accountsVaultRef.current,
        accountId,
        enteredPin,
      );
      if (!res.ok || !res.account) {
        return { ok: false, error: res.error ?? 'Kod noto‘g‘ri!' };
      }
      const unlocked: PlayerSaveData = {
        ...res.account,
        language: saveRef.current.language || res.account.language,
      };
      commitSave(unlocked);
      setTemporaryWeaponId(null);
      setSecretCodeModalKind(null);
      setSecretUnlockSignal(null);
      setNearbySecret(null);
      setVictorySummary(null);
      setActiveModal(null);
      soundEngine.playLevelUp();
      setPhase('title');
      showToast(`Xush kelibsiz, ${unlocked.displayName}!`);
      return { ok: true };
    },
    [commitSave, showToast],
  );

  const handleDeleteAccount = useCallback(
    (accountId: string, enteredPin: string): { ok: boolean; error?: string } => {
      const res = removeAccountFromVault(
        accountsVaultRef.current,
        accountId,
        enteredPin,
      );
      if (!res.ok) {
        return { ok: false, error: res.error ?? 'Kod noto‘g‘ri!' };
      }
      accountsVaultRef.current = res.vault;
      gameStorage.saveAccounts(res.vault);
      setAccountsVault(res.vault);
      if (saveRef.current.playerId === accountId) {
        const loggedOut = logoutAccount(saveRef.current);
        saveRef.current = loggedOut;
        gameStorage.save(loggedOut);
        setSave(loggedOut);
      }
      soundEngine.playClick();
      showToast('Akkaunt ro‘yxatdan o‘chirildi.');
      return { ok: true };
    },
    [showToast],
  );

  const handleCreateCreatorAccount = useCallback(
    (code: string, customPin?: string): { ok: boolean; error?: string } => {
      if (!verifyCreatorCode(code)) {
        return { ok: false, error: 'Noto‘g‘ri kod! Qaytadan urinib ko‘ring.' };
      }
      const existingVip = accountsVaultRef.current.find((a) => a.isCreatorVip);
      const vipSave = createCreatorVipAccount(saveRef.current, Date.now(), customPin);
      if (!existingVip) {
        const vaultRes = upsertAccountInVault(accountsVaultRef.current, vipSave);
        if (!vaultRes.ok) {
          return { ok: false, error: vaultRes.error };
        }
        accountsVaultRef.current = vaultRes.vault;
        gameStorage.saveAccounts(vaultRes.vault);
        setAccountsVault(vaultRes.vault);
      } else if (customPin && customPin.trim().length >= 4) {
        const vaultRes = upsertAccountInVault(accountsVaultRef.current, vipSave);
        accountsVaultRef.current = vaultRes.vault;
        gameStorage.saveAccounts(vaultRes.vault);
        setAccountsVault(vaultRes.vault);
      }
      saveRef.current = vipSave;
      gameStorage.save(vipSave);
      setSave(vipSave);
      soundEngine.playLevelUp();
      setPhase('title');
      showToast('CREATOR VIP faollashtirildi va ro‘yxatga qo‘shildi!');
      return { ok: true };
    },
    [showToast],
  );

  const handleSelectCampaignLevel = useCallback(
    (levelNum: number) => {
      soundEngine.playClick();
      updateSave((prev) => ({
        ...prev,
        selectedCampaignLevel: levelNum,
      }));
    },
    [updateSave],
  );

  const handleCollectNode = useCallback(
    (node: CollectibleNodeDef) => {
      if (node.kind === 'coin') {
        soundEngine.playCoin();
      } else {
        soundEngine.playGem();
      }
      updateSave((prev) => {
        const res = awardCurrency(
          prev,
          node.kind === 'coin' ? node.value : 0,
          node.kind === 'gem' ? node.value : 0,
          node.xp,
          Date.now(),
          false,
        );
        if (res.leveledUp) {
          soundEngine.playLevelUp();
          showToast(`Level Up! Reached Level ${res.save.level}!`);
        }
        return res.save;
      });
    },
    [updateSave, showToast],
  );

  const handleCollectDroppedCoin = useCallback(
    (coinValue: number) => {
      updateSave((prev) => {
        const res = awardCurrency(prev, coinValue, 0, 2, Date.now(), false);
        if (res.leveledUp) {
          soundEngine.playLevelUp();
          showToast(`Level Up! Reached Level ${res.save.level}!`);
        }
        return res.save;
      });
    },
    [updateSave, showToast],
  );

  const handleSlayZombie = useCallback(
    (tier: ZombieSizeTier, coinCount: number, xpReward: number, isBoss: boolean) => {
      const cfg = ZOMBIE_TIERS[tier];
      updateSave((prev) => {
        const res = awardCurrency(prev, 0, 0, xpReward);
        if (res.leveledUp) {
          soundEngine.playLevelUp();
        }
        return {
          ...res.save,
          questStats: {
            ...res.save.questStats,
            zombies_slain: (res.save.questStats.zombies_slain ?? 0) + 1,
            bosses_slain:
              (res.save.questStats.bosses_slain ?? 0) + (isBoss ? 1 : 0),
          },
        };
      });
      showToast(
        `${isBoss ? 'BOSS' : cfg.label} mag‘lub! +${coinCount} Coin tushdi!`,
      );
    },
    [updateSave, showToast],
  );

  const handleWaveCleared = useCallback(
    (_waveNumber: 1 | 2) => {
      updateSave((prev) => ({
        ...prev,
        questStats: {
          ...prev.questStats,
          waves_cleared: (prev.questStats.waves_cleared ?? 0) + 1,
        },
      }));
    },
    [updateSave],
  );

  const handleLevelVictory = useCallback(
    (clearedLevel: number, hpRatio: number) => {
      const res = completeCampaignLevel(saveRef.current, clearedLevel, hpRatio);
      commitSave(res.save);
      setSecretCodeModalKind(null);
      setSecretUnlockSignal(null);
      setNearbySecret(null);
      setVictorySummary({
        clearedLevel,
        starsEarned: res.starsEarned,
        coinsAwarded: res.coinsAwarded,
        gemsAwarded: res.gemsAwarded,
        xpAwarded: res.xpAwarded,
        nextLevelNumber: res.unlockedNextLevel,
      });
      setPhase('victory');
    },
    [],
  );

  const handleLevelDefeat = useCallback(() => {
    setTemporaryWeaponId(null);
    setSecretCodeModalKind(null);
    setSecretUnlockSignal(null);
    setNearbySecret(null);
    setPhase('defeat');
  }, []);

  const handlePlayerHpChange = useCallback((hp: number, maxHp: number) => {
    setPlayerHp(hp);
    setMaxPlayerHp(maxHp);
  }, []);

  const handleAbilityCooldown = useCallback((remaining: number, total: number) => {
    setAbilityCooldown({ remaining, total });
  }, []);

  const handleWaveChange = useCallback(
    (
      stageIndex: 1 | 2 | 3,
      stageLabel: string,
      zombiesRemaining: number,
      bossInfo: BossHudInfo | null,
    ) => {
      setWaveStatus({
        stageIndex,
        stageLabel,
        zombiesRemaining,
        bossInfo,
      });
    },
    [],
  );

  const handleOpenChest = useCallback(
    (chest: TreasureChestDef) => {
      soundEngine.playChest();
      updateSave((prev) => {
        if (prev.openedChests.includes(chest.id)) return prev;
        const awarded = awardCurrency(
          prev,
          chest.rewardCoins,
          chest.rewardGems,
          chest.rewardXp,
          Date.now(),
          false,
        );
        showToast(
          `${chest.name}: +${awarded.coinsAwarded} Coins & +${awarded.gemsAwarded} Gems!`,
        );
        return {
          ...awarded.save,
          openedChests: [...awarded.save.openedChests, chest.id],
          questStats: {
            ...awarded.save.questStats,
            chests_opened: (awarded.save.questStats.chests_opened ?? 0) + 1,
          },
        };
      });
    },
    [updateSave, showToast],
  );

  const handlePositionCommit = useCallback(
    (pos: PlayerPosition, distanceDelta: number, jumped: boolean) => {
      updateSave((prev) => ({
        ...prev,
        position: pos,
        questStats: {
          ...prev.questStats,
          distance_walked:
            (prev.questStats.distance_walked ?? 0) + distanceDelta,
          jumps_performed:
            (prev.questStats.jumps_performed ?? 0) + (jumped ? 1 : 0),
        },
      }));
    },
    [updateSave],
  );

  const handleInteractZone = useCallback((_zone: InteractZone) => {
    // Combat arena does not interrupt battle with shops
  }, []);

  const handleFellOut = useCallback(() => {
    showToast('Arenaga qaytarildingiz!');
  }, [showToast]);

  // Economy Actions
  const handleBuyEgg = useCallback(
    (eggId: string) => {
      const egg = EGG_CATALOG.find((e) => e.id === eggId);
      if (!egg) return;
      const res = purchaseAndHatchEgg(saveRef.current, eggId);
      if (!res.ok) {
        if (res.error) showToast(res.error);
        return;
      }
      commitSave(res.save);
      if (res.hatchedPet) {
        soundEngine.playHatch();
        setActiveModal(null);
        setHatchReveal({ egg, pet: res.hatchedPet });
      }
    },
    [commitSave, showToast],
  );

  const handleBuySkin = useCallback(
    (skinId: string) => {
      const res = purchaseSkin(saveRef.current, skinId);
      if (!res.ok) {
        if (res.error) showToast(res.error);
        return;
      }
      commitSave(res.save);
      soundEngine.playLevelUp();
      const stats = computePlayerCombatStats(res.save);
      showToast(`Skin kiydi! Maksimal HP: ${stats.maxHp}`);
    },
    [commitSave, showToast],
  );

  const handleEquipSkin = useCallback(
    (skinId: string) => {
      const res = equipSkin(saveRef.current, skinId);
      if (!res.ok) return;
      commitSave(res.save);
      soundEngine.playClick();
      const stats = computePlayerCombatStats(res.save);
      showToast(`Skin kiydi! Maksimal HP: ${stats.maxHp}`);
    },
    [commitSave, showToast],
  );

  const handleBuyWeapon = useCallback(
    (weaponId: string) => {
      const res = purchaseWeapon(saveRef.current, weaponId);
      if (!res.ok) {
        if (res.error) showToast(res.error);
        return;
      }
      commitSave(res.save);
      const w = WEAPON_MAP[weaponId];
      setAbilityCooldown({ remaining: 0, total: w?.abilityCooldown ?? 4.5 });
      soundEngine.playLevelUp();
      showToast(`${w?.name ?? 'Weapon'} kiydi!`);
    },
    [commitSave, showToast],
  );

  const handleEquipWeapon = useCallback(
    (weaponId: string) => {
      const res = equipWeapon(saveRef.current, weaponId);
      if (!res.ok) {
        if (res.error) showToast(res.error);
        return;
      }
      commitSave(res.save);
      const w = WEAPON_MAP[weaponId];
      setAbilityCooldown({ remaining: 0, total: w?.abilityCooldown ?? 4.5 });
      soundEngine.playClick();
      showToast(`${w?.name ?? 'Weapon'} kiydi!`);
    },
    [commitSave, showToast],
  );

  const handleBuyShield = useCallback(
    (shieldId: string) => {
      const res = purchaseShield(saveRef.current, shieldId);
      if (!res.ok) {
        if (res.error) showToast(res.error);
        return;
      }
      commitSave(res.save);
      const s = SHIELD_MAP[shieldId];
      const stats = computePlayerCombatStats(res.save);
      soundEngine.playLevelUp();
      showToast(`${s?.name ?? 'Qalqon'} olindi! Maksimal HP: ${stats.maxHp}`);
    },
    [commitSave, showToast],
  );

  const handleEquipShield = useCallback(
    (shieldId: string) => {
      const res = equipShield(saveRef.current, shieldId);
      if (!res.ok) return;
      commitSave(res.save);
      const s = SHIELD_MAP[shieldId];
      const stats = computePlayerCombatStats(res.save);
      soundEngine.playClick();
      showToast(`${s?.name ?? 'Qalqon'} kiydi! HP: ${stats.maxHp}`);
    },
    [commitSave, showToast],
  );

  const handleBuyGear = useCallback(
    (gearId: string) => {
      const res = purchaseGear(saveRef.current, gearId);
      if (!res.ok) {
        if (res.error) showToast(res.error);
        return;
      }
      commitSave(res.save);
      const g = GEAR_MAP[gearId];
      const stats = computePlayerCombatStats(res.save);
      soundEngine.playLevelUp();
      showToast(
        `${g?.name ?? 'Jihoz'} jihozlandi! HP: ${stats.maxHp.toLocaleString()} · DMG ${stats.petDamageMultiplier}x`,
      );
    },
    [commitSave, showToast],
  );

  const handleEquipGear = useCallback(
    (gearId: string) => {
      const res = equipGear(saveRef.current, gearId);
      if (!res.ok) {
        if (res.error) showToast(res.error);
        return;
      }
      commitSave(res.save);
      const g = GEAR_MAP[gearId];
      const stats = computePlayerCombatStats(res.save);
      soundEngine.playClick();
      const equippedNow =
        res.save.equippedGear.helmId === gearId ||
        res.save.equippedGear.cloakId === gearId ||
        res.save.equippedGear.relicId === gearId;
      showToast(
        equippedNow
          ? `${g?.name ?? 'Jihoz'} taqildi! HP: ${stats.maxHp.toLocaleString()}`
          : `${g?.name ?? 'Jihoz'} yechildi! HP: ${stats.maxHp.toLocaleString()}`,
      );
    },
    [commitSave, showToast],
  );

  const handleTogglePet = useCallback(
    (uid: string) => {
      const res = toggleEquipPet(saveRef.current, uid);
      if (!res.ok) {
        if (res.error) showToast(res.error);
        return;
      }
      commitSave(res.save);
      soundEngine.playClick();
    },
    [commitSave, showToast],
  );

  const handleClaimQuest = useCallback(
    (questId: string) => {
      const res = claimQuestReward(saveRef.current, questId);
      if (!res.ok) {
        if (res.error) showToast(res.error);
        return;
      }
      commitSave(res.save);
      soundEngine.playLevelUp();
      showToast('Quest mukofoti olindi!');
    },
    [commitSave, showToast],
  );

  const handleClaimDaily = useCallback(() => {
    const res = claimDailyReward(saveRef.current);
    if (!res.ok) {
      if (res.error) showToast(res.error);
      return;
    }
    commitSave(res.save);
    soundEngine.playLevelUp();
    showToast(`Kunlik sovg‘a: +${res.coins} Coins & +${res.gems} Gems!`);
  }, [commitSave, showToast]);

  const handleClaimOwnerGift = useCallback(
    async (gift: OwnerGiftRecord) => {
      if (gift.claimed) return;
      const res = receiveOwnerGift(saveRef.current, {
        kind: gift.kind,
        itemId: gift.itemId,
        amount: gift.amount,
      });
      if (!res.ok) {
        showToast(res.error ?? 'Sovg‘ani olib bo‘lmadi.');
        return;
      }
      commitSave(res.save);
      await claimOwnerGiftInCloud(gift.id);
      soundEngine.playLevelUp();
      showToast(`Owner Gift olindi: ${gift.itemLabel}!`);
    },
    [commitSave, showToast],
  );

  const handleSendOwnerGift = useCallback(
    async (params: {
      toUid: string;
      toName: string;
      kind: OwnerGiftKind;
      itemId: string;
      itemLabel: string;
      amount: number;
      message: string;
    }) => {
      if (!authUser) throw new Error('Google bilan kiring.');
      await sendOwnerGift({
        fromUid: authUser.uid,
        fromName: saveRef.current.displayName,
        fromIsVip: Boolean(saveRef.current.isCreatorVip),
        ...params,
      });
      soundEngine.playCoin();
    },
    [authUser],
  );

  const handleUpdateAppearance = useCallback(
    (next: CharacterAppearance) => {
      updateSave((prev) => ({
        ...prev,
        appearance: next,
      }));
    },
    [updateSave],
  );

  const handleUpdateSettings = useCallback(
    (next: GameSettings) => {
      soundEngine.enabled = next.soundEnabled;
      updateSave((prev) => ({
        ...prev,
        settings: next,
      }));
    },
    [updateSave],
  );

  const handleSaveProfile = useCallback(
    (name: string, nextAppearance: CharacterAppearance) => {
      const res = updatePlayerProfile(saveRef.current, {
        displayName: name,
        skinColor: nextAppearance.skinColor,
        shirtColor: nextAppearance.shirtColor,
        pantsColor: nextAppearance.pantsColor,
        badgeId: nextAppearance.badgeId,
      });
      if (!res.ok) {
        if (res.error) showToast(res.error);
        return;
      }
      commitSave(res.save);
      soundEngine.playLevelUp();
      setActiveModal(null);
      showToast('Profil muvaffaqiyatli saqlandi!');
    },
    [commitSave, showToast],
  );

  const handleLogoutAccount = useCallback(() => {
    soundEngine.playClick();
    leaveMultiplayerSession();
    void signOutFirebase().catch(() => {});
    const next = logoutAccount(saveRef.current);
    saveRef.current = next;
    gameStorage.save(next);
    setSave(next);
    setTemporaryWeaponId(null);
    setSecretCodeModalKind(null);
    setSecretUnlockSignal(null);
    setNearbySecret(null);
    setVictorySummary(null);
    setActiveModal(null);
    setPhase('account');
    showToast('Akkauntdan chiqdingiz!');
  }, [leaveMultiplayerSession, showToast]);

  const handleResetProgress = useCallback(() => {
    leaveMultiplayerSession();
    const fresh = gameStorage.reset();
    soundEngine.enabled = fresh.settings.soundEnabled;
    setSave(fresh);
    setTemporaryWeaponId(null);
    setSecretCodeModalKind(null);
    setSecretUnlockSignal(null);
    setNearbySecret(null);
    setResetSignal((n) => n + 1);
    setActiveModal(null);
    setPhase('account');
    showToast('Progress tozalandi!');
  }, [leaveMultiplayerSession, showToast]);

  const handleOpenLobbyModal = useCallback(
    (modal: ActiveModal, shopTab?: ShopTabId) => {
      soundEngine.playClick();
      if (shopTab) setShopInitialTab(shopTab);
      if (modal !== 'ownerGift') setGiftTargetFriendUid(null);
      setActiveModal(modal);
    },
    [],
  );

  const language = save.language ?? 'uz';

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Persistent Horror 3D World Viewport */}
      <BlockverseCanvas
        phase={phase}
        displayName={save.displayName}
        isCreatorVip={Boolean(save.isCreatorVip)}
        multiplayerSession={multiplayerSession}
        rematchSignal={rematchSignal}
        campaignLevel={campaignLevelCfg}
        waveTriggerKey={waveTriggerKey}
        initialPosition={save.position}
        appearance={save.appearance}
        equippedPetIds={equippedPetIds}
        equippedWeaponId={save.equippedWeaponId}
        temporaryWeaponId={temporaryWeaponId}
        equippedShieldId={save.equippedShieldId}
        playerMaxHp={combatStats.maxHp}
        petDamageMultiplier={combatStats.petDamageMultiplier}
        unlockedIslands={save.unlockedIslands}
        openedChests={save.openedChests}
        speedMultiplier={multipliers.speedMultiplier}
        pickupRadiusBonus={multipliers.pickupRadiusBonus}
        settings={save.settings}
        mobileInputRef={mobileInputRef}
        resetSignal={resetSignal}
        simulationPaused={secretCodeModalKind !== null}
        secretUnlockSignal={secretUnlockSignal}
        onTemporaryWeaponChange={setTemporaryWeaponId}
        onNearbySecretChange={setNearbySecret}
        onSecretInteractRequest={handleSecretInteractRequest}
        onCollectNode={handleCollectNode}
        onCollectDroppedCoin={handleCollectDroppedCoin}
        onSlayZombie={handleSlayZombie}
        onPlayerHpChange={handlePlayerHpChange}
        onAbilityCooldown={handleAbilityCooldown}
        onWaveChange={handleWaveChange}
        onWaveCleared={handleWaveCleared}
        onLevelVictory={handleLevelVictory}
        onLevelDefeat={handleLevelDefeat}
        onMultiplayerHudUpdate={setMultiplayerHud}
        onMultiplayerEnded={setMultiplayerEnded}
        onShieldBlockState={setShieldBlocking}
        onCombatFeedback={showToast}
        onOpenChest={handleOpenChest}
        onInteractZone={handleInteractZone}
        onNearbyZoneChange={() => {}}
        onPositionCommit={handlePositionCommit}
        onFellOut={handleFellOut}
      />

      {/* First-Entry Story Cutscene Video */}
      {phase === 'intro' && <IntroStoryModal onFinish={handleFinishIntro} />}

      {/* Entry Account Screen (Visible 5-slot roster with Creator VIP, hashed PIN lock, zero saved/copyable codes) */}
      {phase === 'account' && (
        <CreateAccountModal
          language={language}
          savedAccounts={accountsVault}
          activeAccountId={save.profileCreated ? save.playerId : null}
          existingIsVip={Boolean(save.isCreatorVip)}
          authUserEmail={authUser?.email ?? null}
          initialSkinColor={save.appearance.skinColor}
          initialShirtColor={save.appearance.shirtColor}
          initialPantsColor={save.appearance.pantsColor}
          onSelectLanguage={handleSelectLanguage}
          onUnlockAccount={handleUnlockAccount}
          onDeleteAccount={handleDeleteAccount}
          onReplayIntro={() => {
            soundEngine.playClick();
            setPhase('intro');
          }}
          onGoogleSignIn={handleGoogleSignIn}
          onCreateAccount={handleCreateAccount}
          onCreateCreatorAccount={handleCreateCreatorAccount}
        />
      )}

      {/* Main Lobby Hub */}
      {phase === 'title' && (
        <TitleOverlay
          language={language}
          displayName={save.displayName}
          isCreatorVip={Boolean(save.isCreatorVip)}
          savedLevel={save.level}
          savedCoins={save.coins}
          savedGems={save.gems}
          maxHp={combatStats.maxHp}
          highestCampaignLevel={save.highestCampaignLevel}
          selectedCampaignLevel={save.selectedCampaignLevel}
          levelStars={save.levelStars}
          equippedCount={save.equippedPetUids.length}
          maxEquippedPets={save.maxEquippedPets}
          claimableQuestsCount={claimableQuestsCount}
          dailyAvailable={dailyAvailable}
          onlineFriendsCount={onlineFriendsCount}
          unclaimedGiftsCount={unclaimedGiftsCount}
          pendingGameInvites={pendingIncomingGameInvites}
          onAcceptGameInvite={(inv) => {
            void handleAcceptGameInvite(inv).catch((err) =>
              showToast(err instanceof Error ? err.message : 'Xatolik yuz berdi.'),
            );
          }}
          onDeclineGameInvite={(invId) => {
            void handleDeclineGameInvite(invId).catch(() => {});
          }}
          onSelectLevel={handleSelectCampaignLevel}
          onStart={handleStartGame}
          onOpenModal={handleOpenLobbyModal}
          onSwitchAccount={() => {
            soundEngine.playClick();
            setActiveModal(null);
            setPhase('account');
          }}
        />
      )}

      {/* Combat-Only HUD + Touch Controls (Phones & Touchscreen PCs) */}
      {phase === 'playing' && (
        <>
          <HudOverlay
            campaignLevelNumber={campaignLevelCfg.levelNumber}
            campaignLevelName={campaignLevelCfg.name}
            waveStageIndex={waveStatus.stageIndex}
            waveStageLabel={waveStatus.stageLabel}
            zombiesRemaining={waveStatus.zombiesRemaining}
            bossInfo={waveStatus.bossInfo}
            coins={save.coins}
            gems={save.gems}
            isCreatorVip={Boolean(save.isCreatorVip)}
            playerHp={playerHp}
            maxPlayerHp={maxPlayerHp}
            equippedWeaponId={save.equippedWeaponId}
            temporaryWeaponId={temporaryWeaponId}
            equippedShieldId={save.equippedShieldId}
            shieldBlocking={shieldBlocking}
            abilityRemainingSec={abilityCooldown.remaining}
            abilityTotalSec={abilityCooldown.total}
            coinMultiplier={multipliers.coinMultiplier}
            soundEnabled={save.settings.soundEnabled}
            toastMessage={toastMessage}
            onToggleSound={() =>
              handleUpdateSettings({
                ...save.settings,
                soundEnabled: !save.settings.soundEnabled,
              })
            }
            onPause={() => {
              soundEngine.playClick();
              setPhase('paused');
            }}
            onTriggerAttack={() => {
              mobileInputRef.current.attackQueued = true;
            }}
            onAttackHoldChange={(held) => {
              mobileInputRef.current.attackHeld = held;
            }}
            onTriggerAbility={() => {
              mobileInputRef.current.abilityQueued = true;
            }}
            onShieldBlockChange={(blocking) => {
              mobileInputRef.current.blockActive = blocking;
            }}
            touchControlsVisible={touchControlsVisible}
            nearbySecret={nearbySecret}
            onTriggerSecretInteract={handleSecretInteractRequest}
            multiplayerHud={multiplayerSession ? multiplayerHud : null}
          />
          <MobileControls
            mobileInputRef={mobileInputRef}
            visible={
              touchControlsVisible &&
              secretCodeModalKind === null &&
              multiplayerEnded === null
            }
          />
          {multiplayerSession && multiplayerEnded && (
            <MultiplayerResultModal
              mode={multiplayerSession.mode}
              myUid={multiplayerSession.myUid}
              endedInfo={multiplayerEnded}
              onRematch={() => {
                soundEngine.playClick();
                setRematchSignal((n) => n + 1);
              }}
              onReturnLobby={() => {
                soundEngine.playClick();
                leaveMultiplayerSession();
                setTemporaryWeaponId(null);
                setSecretCodeModalKind(null);
                setSecretUnlockSignal(null);
                setNearbySecret(null);
                setPhase('title');
              }}
            />
          )}
          {secretCodeModalKind !== null && (
            <SecretCodeModal
              kind={secretCodeModalKind}
              onCancel={() => setSecretCodeModalKind(null)}
              onSubmitCode={(code) => {
                if (!verifyCreatorCode(code)) {
                  return {
                    ok: false,
                    error: 'Kod noto‘g‘ri! Creator kodini kiriting.',
                  };
                }
                const unlockedKind = secretCodeModalKind;
                setSecretUnlockSignal({
                  kind: unlockedKind,
                  nonce: Date.now(),
                });
                setSecretCodeModalKind(null);
                soundEngine.playLevelUp();
                const unlockToast =
                  unlockedKind === 'pink_border'
                    ? 'Chegara ochildi! Zombilar o‘tolmaydi.'
                    : unlockedKind === 'citadel_shrine_top'
                    ? 'Ziyoratgoh cho‘qqisi ochildi! Yashirin qurolni oling!'
                    : unlockedKind === 'timber_lodge_roof'
                    ? 'O‘rmon kulbasi tomi ochildi! Yashirin qurolni oling!'
                    : unlockedKind === 'shop_roof'
                    ? 'Magazin tomi ochildi! Yashirin qurolni oling!'
                    : 'Tom ochildi! Qurolni oling!';
                showToast(unlockToast);
                return { ok: true };
              }}
            />
          )}
        </>
      )}

      {/* Pause Modal */}
      {phase === 'paused' && (
        <PauseModal
          level={save.selectedCampaignLevel}
          coins={save.coins}
          petsCount={save.ownedPets.length}
          onResume={() => {
            soundEngine.playClick();
            setPhase('playing');
          }}
          onReturnTitle={() => {
            soundEngine.playClick();
            leaveMultiplayerSession();
            setTemporaryWeaponId(null);
            setSecretCodeModalKind(null);
            setSecretUnlockSignal(null);
            setNearbySecret(null);
            setActiveModal(null);
            setPhase('title');
          }}
        />
      )}

      {/* Post-Level Victory Screen */}
      {phase === 'victory' && victorySummary && !activeModal && (
        <LevelVictoryModal
          clearedLevel={victorySummary.clearedLevel}
          starsEarned={victorySummary.starsEarned}
          rewardCoins={victorySummary.coinsAwarded}
          rewardGems={victorySummary.gemsAwarded}
          rewardXp={victorySummary.xpAwarded}
          nextLevelNumber={victorySummary.nextLevelNumber}
          claimableQuestsCount={claimableQuestsCount}
          onNextLevel={handleStartGame}
          onOpenModal={handleOpenLobbyModal}
          onReturnLobby={() => {
            soundEngine.playClick();
            setTemporaryWeaponId(null);
            setSecretCodeModalKind(null);
            setSecretUnlockSignal(null);
            setNearbySecret(null);
            setVictorySummary(null);
            setPhase('title');
          }}
        />
      )}

      {/* Defeat Screen */}
      {phase === 'defeat' && !activeModal && (
        <LevelDefeatModal
          levelNumber={save.selectedCampaignLevel}
          onRetry={handleStartGame}
          onOpenShop={() => handleOpenLobbyModal('shop', 'shields')}
          onReturnLobby={() => {
            soundEngine.playClick();
            setTemporaryWeaponId(null);
            setSecretCodeModalKind(null);
            setSecretUnlockSignal(null);
            setNearbySecret(null);
            setPhase('title');
          }}
        />
      )}

      {/* Lobby & Post-Level Feature Modals */}
      {activeModal === 'shop' && (
        <ShopModal
          save={save}
          initialTab={shopInitialTab}
          onClose={() => setActiveModal(null)}
          onBuyWeapon={handleBuyWeapon}
          onBuyGear={handleBuyGear}
          onBuyShield={handleBuyShield}
          onBuyEgg={handleBuyEgg}
          onBuySkin={handleBuySkin}
        />
      )}

      {activeModal === 'inventory' && (
        <InventoryModal
          save={save}
          onClose={() => setActiveModal(null)}
          onTogglePet={handleTogglePet}
          onEquipSkin={handleEquipSkin}
          onEquipWeapon={handleEquipWeapon}
          onEquipGear={handleEquipGear}
          onEquipShield={handleEquipShield}
        />
      )}

      {activeModal === 'pets' && (
        <PetsCodexModal
          save={save}
          onClose={() => setActiveModal(null)}
          onTogglePet={handleTogglePet}
        />
      )}

      {activeModal === 'quests' && (
        <QuestsModal
          save={save}
          onClose={() => setActiveModal(null)}
          onClaimQuest={handleClaimQuest}
        />
      )}

      {activeModal === 'friends' && (
        <FriendsModal
          myUid={authUser?.uid ?? null}
          myDisplayName={save.displayName}
          authLoading={authLoading}
          language={language}
          players={playersDirectory}
          friendships={friendships}
          incomingInvites={incomingGameInvites}
          outgoingInvites={outgoingGameInvites}
          onSignInGoogle={handleGoogleSignIn}
          onSendFriendRequest={async (target) => {
            if (!authUser) return;
            await sendFriendRequest(authUser.uid, save.displayName, target);
            showToast(`${target.displayName} ga o‘rtoqlik tashlandi!`);
          }}
          onAcceptFriend={async (pairId) => {
            await acceptFriendRequest(pairId);
            showToast('Do‘st qabul qilindi!');
          }}
          onDeclineOrRemoveFriend={async (pairId) => {
            await removeOrDeclineFriendship(pairId);
          }}
          onSendGameInvite={handleSendGameInvite}
          onAcceptGameInvite={handleAcceptGameInvite}
          onDeclineGameInvite={handleDeclineGameInvite}
          onCancelGameInvite={handleCancelGameInvite}
          onOpenGiftForFriend={(friendUid) => {
            setGiftTargetFriendUid(friendUid);
            setActiveModal('ownerGift');
          }}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'ownerGift' && (
        <OwnerGiftModal
          myUid={authUser?.uid ?? null}
          myDisplayName={save.displayName}
          myIsVip={Boolean(save.isCreatorVip)}
          authLoading={authLoading}
          language={language}
          initialFriendUid={giftTargetFriendUid}
          friends={acceptedFriendsList}
          incomingGifts={incomingGifts}
          sentGifts={sentGifts}
          onSignInGoogle={handleGoogleSignIn}
          onSendGift={handleSendOwnerGift}
          onClaimGift={handleClaimOwnerGift}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'customize' && (
        <CustomizeModal
          displayName={save.displayName}
          isCreatorVip={Boolean(save.isCreatorVip)}
          appearance={save.appearance}
          onUpdateAppearance={handleUpdateAppearance}
          onSaveProfile={handleSaveProfile}
          onLogout={handleLogoutAccount}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'settings' && (
        <SettingsModal
          settings={save.settings}
          language={language}
          playerId={`${save.displayName} (${save.playerId})`}
          onUpdateSettings={handleUpdateSettings}
          onUpdateLanguage={handleSelectLanguage}
          onResetProgress={handleResetProgress}
          onClose={() => setActiveModal(null)}
        />
      )}

      {activeModal === 'daily' && (
        <DailyRewardModal
          save={save}
          onClaim={handleClaimDaily}
          onClose={() => setActiveModal(null)}
        />
      )}

      {hatchReveal && (
        <EggHatchModal
          egg={hatchReveal.egg}
          pet={hatchReveal.pet}
          onClose={() => setHatchReveal(null)}
        />
      )}
    </div>
  );
}
