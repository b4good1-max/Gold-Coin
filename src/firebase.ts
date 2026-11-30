import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  getAuth,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  FirestoreError,
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { CoinAlloy } from './types/game';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  const serialized = JSON.stringify(errInfo);
  console.error('Firestore Error: ', serialized);
  throw new Error(serialized);
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export interface LeaderboardMinerEntry {
  uid: string;
  displayName: string;
  coinName: string;
  coinSymbol: string;
  alloy: CoinAlloy;
  totalTaps: number;
  totalEnergy: number;
  coinsMinted: number;
  streakDays: number;
  isPublic: boolean;
  updatedAtMs: number;
}

export interface SyncMinerInput {
  displayName: string;
  coinName: string;
  coinSymbol: string;
  alloy: CoinAlloy;
  totalTaps: number;
  totalEnergy: number;
  coinsMinted: number;
  streakDays: number;
}

export async function signInWithGooglePopup(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

function sanitizeMinerPayload(input: SyncMinerInput) {
  const displayName =
    input.displayName.trim().slice(0, 32) || 'Anonymous Miner';
  const coinName = input.coinName.trim().slice(0, 28) || 'ClickBank Genesis';
  const cleanedSymbol = input.coinSymbol
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
  const coinSymbol = cleanedSymbol || 'CBK1';
  const alloy: CoinAlloy =
    input.alloy === 'obsidian-gold' || input.alloy === 'platinum-mint'
      ? input.alloy
      : 'solid-gold';

  return {
    displayName,
    coinName,
    coinSymbol,
    alloy,
    totalTaps: Math.min(1000000000, Math.max(0, Math.floor(input.totalTaps))),
    totalEnergy: Math.min(100000000000, Math.max(0, Math.round(input.totalEnergy))),
    coinsMinted: Math.min(100000, Math.max(0, Math.floor(input.coinsMinted))),
    streakDays: Math.min(3650, Math.max(0, Math.floor(input.streakDays))),
  };
}

export function subscribeTopMiners(
  onData: (entries: LeaderboardMinerEntry[]) => void,
  onError: (message: string) => void
): () => void {
  const path = 'leaderboard_miners';
  const q = query(
    collection(db, path),
    where('totalTaps', '>=', 0),
    orderBy('totalTaps', 'desc'),
    limit(10)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const rows: LeaderboardMinerEntry[] = snapshot.docs.map((d) => {
        const data = d.data();
        const updatedAtField = data.updatedAt as Timestamp | undefined;
        return {
          uid: typeof data.uid === 'string' ? data.uid : d.id,
          displayName:
            typeof data.displayName === 'string' ? data.displayName : 'Miner',
          coinName:
            typeof data.coinName === 'string'
              ? data.coinName
              : 'ClickBank Genesis',
          coinSymbol:
            typeof data.coinSymbol === 'string' ? data.coinSymbol : 'CBK1',
          alloy:
            data.alloy === 'obsidian-gold' || data.alloy === 'platinum-mint'
              ? data.alloy
              : 'solid-gold',
          totalTaps: typeof data.totalTaps === 'number' ? data.totalTaps : 0,
          totalEnergy:
            typeof data.totalEnergy === 'number' ? data.totalEnergy : 0,
          coinsMinted:
            typeof data.coinsMinted === 'number' ? data.coinsMinted : 0,
          streakDays: typeof data.streakDays === 'number' ? data.streakDays : 0,
          isPublic: Boolean(data.isPublic),
          updatedAtMs: updatedAtField ? updatedAtField.toMillis() : Date.now(),
        };
      });
      onData(rows);
    },
    (error: FirestoreError) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(
          wrapped instanceof Error
            ? wrapped.message
            : 'Unable to load leaderboard.'
        );
      }
    }
  );
}

export async function syncMinerScore(
  user: User,
  input: SyncMinerInput
): Promise<void> {
  const docPath = `leaderboard_miners/${user.uid}`;
  const docRef = doc(db, 'leaderboard_miners', user.uid);
  const sanitized = sanitizeMinerPayload(input);

  let existingSnap;
  try {
    existingSnap = await getDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }

  if (!existingSnap.exists()) {
    try {
      await setDoc(docRef, {
        uid: user.uid,
        ...sanitized,
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
    return;
  }

  const prev = existingSnap.data();
  const prevTaps = typeof prev.totalTaps === 'number' ? prev.totalTaps : 0;
  const prevEnergy = typeof prev.totalEnergy === 'number' ? prev.totalEnergy : 0;
  const prevCoins = typeof prev.coinsMinted === 'number' ? prev.coinsMinted : 0;

  try {
    await updateDoc(docRef, {
      displayName: sanitized.displayName,
      coinName: sanitized.coinName,
      coinSymbol: sanitized.coinSymbol,
      alloy: sanitized.alloy,
      totalTaps: Math.max(prevTaps, sanitized.totalTaps),
      totalEnergy: Math.max(prevEnergy, sanitized.totalEnergy),
      coinsMinted: Math.max(prevCoins, sanitized.coinsMinted),
      streakDays: Math.max(
        typeof prev.streakDays === 'number' ? prev.streakDays : 0,
        sanitized.streakDays
      ),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}
