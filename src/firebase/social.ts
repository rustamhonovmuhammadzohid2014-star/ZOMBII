import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type {
  GameInviteRecord,
  GameInviteStatus,
  MultiplayerMode,
} from '../game/multiplayer';
import type { PlayerSaveData } from '../game/types';
import { auth, db, handleFirestoreError, OperationType } from './client';

export const VALID_ID_REGEX = /^[a-zA-Z0-9_\-]+$/;
export const ONLINE_HEARTBEAT_TTL_MS = 60_000;

export interface PublicPlayerProfile {
  uid: string;
  displayName: string;
  displayNameLower: string;
  level: number;
  isCreatorVip: boolean;
  skinId: string;
  badgeId: string;
  online: boolean;
  lastSeenMs: number;
}

export interface FriendshipRecord {
  pairId: string;
  users: [string, string];
  requesterId: string;
  recipientId: string;
  senderName: string;
  recipientName: string;
  status: 'pending' | 'accepted';
}

export type OwnerGiftKind =
  | 'coins'
  | 'gems'
  | 'weapon'
  | 'skin'
  | 'gear'
  | 'shield'
  | 'pet';

export interface OwnerGiftRecord {
  id: string;
  fromUid: string;
  fromName: string;
  fromIsVip: boolean;
  toUid: string;
  toName: string;
  kind: OwnerGiftKind;
  itemId: string;
  itemLabel: string;
  amount: number;
  message: string;
  claimed: boolean;
  claimedAtMs: number;
}

export function isPlayerOnline(
  profile: Pick<PublicPlayerProfile, 'online' | 'lastSeenMs'>,
  nowMs = Date.now(),
): boolean {
  return Boolean(profile.online) && nowMs - profile.lastSeenMs <= ONLINE_HEARTBEAT_TTL_MS;
}

export function sanitizeDisplayName(raw: string): string {
  const cleaned = raw.trim().slice(0, 24);
  return cleaned.length >= 2 ? cleaned : 'Survivor';
}

export function makePairId(uidA: string, uidB: string): string {
  const sorted = [uidA, uidB].sort();
  return `${sorted[0]}_${sorted[1]}`.slice(0, 128);
}

export async function syncPlayerProfileToCloud(
  uid: string,
  save: PlayerSaveData,
  email: string | null,
  online: boolean,
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;
  if (!VALID_ID_REGEX.test(uid)) return;

  const displayName = sanitizeDisplayName(save.displayName);
  const profilePath = `playerProfiles/${uid}`;
  const profileRef = doc(db, 'playerProfiles', uid);
  const nowMs = Date.now();

  try {
    const snap = await getDoc(profileRef);
    const payload = {
      uid,
      displayName,
      displayNameLower: displayName.toLowerCase(),
      level: Math.max(1, Math.min(999, Math.floor(save.level || 1))),
      isCreatorVip: Boolean(save.isCreatorVip),
      skinId: (save.appearance.equippedSkinId || 'explorer').slice(0, 64),
      badgeId: (save.appearance.badgeId || 'slayer').slice(0, 32),
      online,
      lastSeenMs: nowMs,
      updatedAt: serverTimestamp(),
    };

    if (!snap.exists()) {
      await setDoc(profileRef, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(profileRef, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }

  const privatePath = `users/${uid}/private/info`;
  const privateRef = doc(db, 'users', uid, 'private', 'info');
  try {
    await setDoc(
      privateRef,
      {
        uid,
        ...(email ? { email: email.slice(0, 254) } : {}),
        language: (save.language || 'uz').slice(0, 8),
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }
}

export async function setCloudPresence(
  uid: string,
  online: boolean,
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) return;
  const path = `playerProfiles/${uid}`;
  try {
    const ref = doc(db, 'playerProfiles', uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    await updateDoc(ref, {
      online,
      lastSeenMs: Date.now(),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal presence heartbeat failure during unload/offline transitions
  }
}

export function subscribePlayersDirectory(
  onData: (players: PublicPlayerProfile[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  if (!auth.currentUser) {
    onData([]);
    return () => {};
  }
  const path = 'playerProfiles';
  const q = query(collection(db, path), where('level', '>=', 1), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: PublicPlayerProfile[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        if (typeof d.uid === 'string' && typeof d.displayName === 'string') {
          list.push({
            uid: d.uid,
            displayName: d.displayName,
            displayNameLower: String(d.displayNameLower ?? d.displayName).toLowerCase(),
            level: Number(d.level ?? 1),
            isCreatorVip: Boolean(d.isCreatorVip),
            skinId: String(d.skinId ?? 'explorer'),
            badgeId: String(d.badgeId ?? 'slayer'),
            online: Boolean(d.online),
            lastSeenMs: Number(d.lastSeenMs ?? 0),
          });
        }
      });
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export function subscribeFriendships(
  myUid: string,
  onData: (friendships: FriendshipRecord[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  if (!auth.currentUser || auth.currentUser.uid !== myUid) {
    onData([]);
    return () => {};
  }
  const path = 'friendships';
  const q = query(
    collection(db, path),
    where('users', 'array-contains', myUid),
    limit(100),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: FriendshipRecord[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        if (Array.isArray(d.users) && d.users.length === 2) {
          list.push({
            pairId: String(d.pairId ?? docSnap.id),
            users: [String(d.users[0]), String(d.users[1])],
            requesterId: String(d.requesterId ?? ''),
            recipientId: String(d.recipientId ?? ''),
            senderName: String(d.senderName ?? 'Player'),
            recipientName: String(d.recipientName ?? 'Player'),
            status: d.status === 'accepted' ? 'accepted' : 'pending',
          });
        }
      });
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export async function sendFriendRequest(
  myUid: string,
  myName: string,
  target: PublicPlayerProfile,
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== myUid) {
    throw new Error('Google akkaunt bilan kiring.');
  }
  if (target.uid === myUid) return;
  const pairId = makePairId(myUid, target.uid);
  const sortedUsers = [myUid, target.uid].sort();
  const path = `friendships/${pairId}`;
  try {
    await setDoc(doc(db, 'friendships', pairId), {
      pairId,
      users: sortedUsers,
      requesterId: myUid,
      recipientId: target.uid,
      senderName: sanitizeDisplayName(myName),
      recipientName: sanitizeDisplayName(target.displayName),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function acceptFriendRequest(pairId: string): Promise<void> {
  if (!auth.currentUser) throw new Error('Google akkaunt bilan kiring.');
  const path = `friendships/${pairId}`;
  try {
    await updateDoc(doc(db, 'friendships', pairId), {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeOrDeclineFriendship(pairId: string): Promise<void> {
  if (!auth.currentUser) throw new Error('Google akkaunt bilan kiring.');
  const path = `friendships/${pairId}`;
  try {
    await deleteDoc(doc(db, 'friendships', pairId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeIncomingGifts(
  myUid: string,
  onData: (gifts: OwnerGiftRecord[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  if (!auth.currentUser || auth.currentUser.uid !== myUid) {
    onData([]);
    return () => {};
  }
  const path = 'ownerGifts';
  const q = query(
    collection(db, path),
    where('toUid', '==', myUid),
    limit(100),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: OwnerGiftRecord[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        list.push({
          id: docSnap.id,
          fromUid: String(d.fromUid ?? ''),
          fromName: String(d.fromName ?? 'Owner'),
          fromIsVip: Boolean(d.fromIsVip),
          toUid: String(d.toUid ?? ''),
          toName: String(d.toName ?? ''),
          kind: (d.kind ?? 'coins') as OwnerGiftKind,
          itemId: String(d.itemId ?? ''),
          itemLabel: String(d.itemLabel ?? ''),
          amount: Number(d.amount ?? 1),
          message: String(d.message ?? ''),
          claimed: Boolean(d.claimed),
          claimedAtMs: Number(d.claimedAtMs ?? 0),
        });
      });
      list.sort((a, b) => Number(a.claimed) - Number(b.claimed));
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export function subscribeSentGifts(
  myUid: string,
  onData: (gifts: OwnerGiftRecord[]) => void,
): Unsubscribe {
  if (!auth.currentUser || auth.currentUser.uid !== myUid) {
    onData([]);
    return () => {};
  }
  const path = 'ownerGifts';
  const q = query(
    collection(db, path),
    where('fromUid', '==', myUid),
    limit(50),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: OwnerGiftRecord[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        list.push({
          id: docSnap.id,
          fromUid: String(d.fromUid ?? ''),
          fromName: String(d.fromName ?? ''),
          fromIsVip: Boolean(d.fromIsVip),
          toUid: String(d.toUid ?? ''),
          toName: String(d.toName ?? ''),
          kind: (d.kind ?? 'coins') as OwnerGiftKind,
          itemId: String(d.itemId ?? ''),
          itemLabel: String(d.itemLabel ?? ''),
          amount: Number(d.amount ?? 1),
          message: String(d.message ?? ''),
          claimed: Boolean(d.claimed),
          claimedAtMs: Number(d.claimedAtMs ?? 0),
        });
      });
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export async function sendOwnerGift(params: {
  fromUid: string;
  fromName: string;
  fromIsVip: boolean;
  toUid: string;
  toName: string;
  kind: OwnerGiftKind;
  itemId: string;
  itemLabel: string;
  amount: number;
  message: string;
}): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== params.fromUid) {
    throw new Error('Google akkaunt bilan kiring.');
  }
  const giftId = `gift_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
  const path = `ownerGifts/${giftId}`;
  try {
    await setDoc(doc(db, 'ownerGifts', giftId), {
      fromUid: params.fromUid,
      fromName: sanitizeDisplayName(params.fromName),
      fromIsVip: Boolean(params.fromIsVip),
      toUid: params.toUid,
      toName: sanitizeDisplayName(params.toName),
      kind: params.kind,
      itemId: (params.itemId || '').slice(0, 64),
      itemLabel: (params.itemLabel || 'Owner Gift').slice(0, 80),
      amount: Math.max(1, Math.min(100_000_000, Math.floor(params.amount))),
      message: (params.message || '').trim().slice(0, 140),
      claimed: false,
      claimedAtMs: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function claimOwnerGiftInCloud(giftId: string): Promise<void> {
  if (!auth.currentUser) throw new Error('Google akkaunt bilan kiring.');
  const path = `ownerGifts/${giftId}`;
  try {
    await updateDoc(doc(db, 'ownerGifts', giftId), {
      claimed: true,
      claimedAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function mapGameInviteDoc(id: string, d: Record<string, unknown>): GameInviteRecord {
  const statusRaw = String(d.status ?? 'pending');
  const status: GameInviteStatus =
    statusRaw === 'accepted' ||
    statusRaw === 'declined' ||
    statusRaw === 'cancelled' ||
    statusRaw === 'finished'
      ? statusRaw
      : 'pending';
  return {
    id,
    roomId: String(d.roomId ?? ''),
    mode: d.mode === 'coop' ? 'coop' : 'duel',
    fromUid: String(d.fromUid ?? ''),
    fromName: String(d.fromName ?? 'Player'),
    fromIsVip: Boolean(d.fromIsVip),
    toUid: String(d.toUid ?? ''),
    toName: String(d.toName ?? 'Player'),
    status,
    levelNumber: Math.max(1, Math.min(999, Math.floor(Number(d.levelNumber ?? 1)))),
  };
}

export function subscribeIncomingGameInvites(
  myUid: string,
  onData: (invites: GameInviteRecord[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  if (!auth.currentUser || auth.currentUser.uid !== myUid) {
    onData([]);
    return () => {};
  }
  const path = 'gameInvites';
  const q = query(
    collection(db, path),
    where('toUid', '==', myUid),
    limit(30),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: GameInviteRecord[] = [];
      snapshot.forEach((docSnap) => {
        list.push(mapGameInviteDoc(docSnap.id, docSnap.data()));
      });
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export function subscribeOutgoingGameInvites(
  myUid: string,
  onData: (invites: GameInviteRecord[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  if (!auth.currentUser || auth.currentUser.uid !== myUid) {
    onData([]);
    return () => {};
  }
  const path = 'gameInvites';
  const q = query(
    collection(db, path),
    where('fromUid', '==', myUid),
    limit(30),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: GameInviteRecord[] = [];
      snapshot.forEach((docSnap) => {
        list.push(mapGameInviteDoc(docSnap.id, docSnap.data()));
      });
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export async function sendGameInvite(params: {
  roomId: string;
  mode: MultiplayerMode;
  fromUid: string;
  fromName: string;
  fromIsVip: boolean;
  toUid: string;
  toName: string;
  levelNumber: number;
}): Promise<string> {
  if (!auth.currentUser || auth.currentUser.uid !== params.fromUid) {
    throw new Error('Google akkaunt bilan kiring.');
  }
  if (!VALID_ID_REGEX.test(params.roomId) || params.roomId.length < 4) {
    throw new Error('Noto‘g‘ri xona ID.');
  }
  const inviteId = `inv_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
  const path = `gameInvites/${inviteId}`;
  try {
    await setDoc(doc(db, 'gameInvites', inviteId), {
      roomId: params.roomId.slice(0, 128),
      mode: params.mode === 'coop' ? 'coop' : 'duel',
      fromUid: params.fromUid,
      fromName: sanitizeDisplayName(params.fromName),
      fromIsVip: Boolean(params.fromIsVip),
      toUid: params.toUid,
      toName: sanitizeDisplayName(params.toName),
      status: 'pending',
      levelNumber: Math.max(1, Math.min(999, Math.floor(params.levelNumber || 1))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return inviteId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    return inviteId;
  }
}

export async function updateGameInviteStatus(
  inviteId: string,
  status: 'accepted' | 'declined' | 'cancelled' | 'finished',
): Promise<void> {
  if (!auth.currentUser) throw new Error('Google akkaunt bilan kiring.');
  if (!VALID_ID_REGEX.test(inviteId)) return;
  const path = `gameInvites/${inviteId}`;
  try {
    await updateDoc(doc(db, 'gameInvites', inviteId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
