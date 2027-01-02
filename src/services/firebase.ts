import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { normalizeUsernameInput, sanitizeSaveForCloud } from '../game/accountHelpers';
import { parseSaveData } from '../game/rules';
import type { PlayerSaveData } from '../game/types';

export const FIREBASE_CONSOLE_AUTH_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/providers`;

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
  path: string | null,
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
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export interface CloudSaveRecord {
  ownerId: string;
  displayName: string;
  usernameKey: string;
  save: PlayerSaveData;
  updatedAtMs: number;
}

export function subscribeAuth(cb: (user: User | null) => void) {
  return onAuthStateChanged(auth, cb);
}

export function deriveUsernameKeyFromUser(user: User): string {
  const raw = (user.email || user.displayName || user.uid || 'player').toLowerCase();
  const base = raw.includes('@grandsea.local') ? raw.replace('@grandsea.local', '') : raw;
  const cleaned = base.replace(/[^a-z0-9_.@-]/g, '').slice(0, 64);
  return cleaned.length >= 3 ? cleaned : `player_${user.uid.slice(0, 8)}`.toLowerCase();
}

export function getDisplayNameFromUser(user: User): string {
  if (user.displayName && user.displayName.trim().length > 0) {
    return user.displayName.trim().slice(0, 32);
  }
  if (user.email) {
    return user.email.split('@')[0].slice(0, 32);
  }
  return 'Hải Tặc';
}

export async function registerWithCredentials(
  rawUsername: string,
  password: string,
): Promise<{ user: User; displayName: string; usernameKey: string }> {
  const norm = normalizeUsernameInput(rawUsername);
  if (!norm.valid) {
    throw new Error(norm.error || 'Tên tài khoản không hợp lệ.');
  }
  if (password.length < 6) {
    throw new Error('Mật khẩu cần ít nhất 6 ký tự.');
  }

  const cred = await createUserWithEmailAndPassword(auth, norm.email, password);
  await updateProfile(cred.user, { displayName: norm.displayName });
  return {
    user: cred.user,
    displayName: norm.displayName,
    usernameKey: norm.usernameKey,
  };
}

export async function loginWithCredentials(
  rawUsername: string,
  password: string,
): Promise<{ user: User; displayName: string; usernameKey: string }> {
  const norm = normalizeUsernameInput(rawUsername);
  if (!norm.valid) {
    throw new Error(norm.error || 'Tên tài khoản không hợp lệ.');
  }
  if (!password) {
    throw new Error('Vui lòng nhập mật khẩu.');
  }

  const cred = await signInWithEmailAndPassword(auth, norm.email, password);
  return {
    user: cred.user,
    displayName: getDisplayNameFromUser(cred.user) || norm.displayName,
    usernameKey: norm.usernameKey,
  };
}

export async function loginWithGoogle(): Promise<{
  user: User;
  displayName: string;
  usernameKey: string;
}> {
  const cred = await signInWithPopup(auth, googleProvider);
  return {
    user: cred.user,
    displayName: getDisplayNameFromUser(cred.user),
    usernameKey: deriveUsernameKeyFromUser(cred.user),
  };
}

export async function logoutAccount(): Promise<void> {
  await signOut(auth);
}

export async function loadCloudSave(uid: string): Promise<CloudSaveRecord | null> {
  const path = `playerSaves/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'playerSaves', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    const parsedSave = parseSaveData(JSON.stringify(data.save ?? null));
    if (!parsedSave) return null;
    const updatedAt = data.updatedAt as { toMillis?: () => number } | undefined;
    return {
      ownerId: typeof data.ownerId === 'string' ? data.ownerId : uid,
      displayName: typeof data.displayName === 'string' ? data.displayName : 'Player',
      usernameKey: typeof data.usernameKey === 'string' ? data.usernameKey : uid.toLowerCase(),
      save: sanitizeSaveForCloud(parsedSave),
      updatedAtMs: updatedAt?.toMillis ? updatedAt.toMillis() : Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function upsertCloudSave(params: {
  uid: string;
  displayName: string;
  usernameKey: string;
  save: PlayerSaveData;
  knownExists?: boolean;
}): Promise<void> {
  const { uid, displayName, usernameKey, save } = params;
  const path = `playerSaves/${uid}`;
  const cleanSave = sanitizeSaveForCloud(save);
  const safeDisplayName = (displayName.trim() || 'Player').slice(0, 32);
  const safeKey =
    usernameKey
      .toLowerCase()
      .replace(/[^a-z0-9_.@-]/g, '')
      .slice(0, 64) || uid.slice(0, 12).toLowerCase();

  try {
    const ref = doc(db, 'playerSaves', uid);
    let exists = params.knownExists;
    if (exists === undefined) {
      const snap = await getDoc(ref);
      exists = snap.exists();
    }

    if (exists) {
      await updateDoc(ref, {
        displayName: safeDisplayName,
        save: cleanSave,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        displayName: safeDisplayName,
        usernameKey: safeKey,
        save: cleanSave,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, params.knownExists ? OperationType.UPDATE : OperationType.WRITE, path);
  }
}

export function mapAuthErrorMessage(error: unknown): { message: string; needsProviderSetup?: boolean } {
  const raw = error instanceof Error ? error.message : String(error);
  const code = (error as { code?: string })?.code ?? '';

  if (code === 'auth/operation-not-allowed' || raw.includes('operation-not-allowed')) {
    return {
      needsProviderSetup: true,
      message:
        'Đăng nhập bằng Tên/Mật khẩu chưa được bật trong Firebase Console. Bạn có thể bấm nút Google bên dưới ngay hoặc bật "Email/Password" trong Firebase Console.',
    };
  }
  if (code === 'auth/email-already-in-use') {
    return { message: 'Tên tài khoản hoặc email này đã được đăng ký rồi.' };
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return { message: 'Sai tên tài khoản hoặc mật khẩu. Vui lòng kiểm tra lại.' };
  }
  if (code === 'auth/weak-password') {
    return { message: 'Mật khẩu quá yếu — hãy nhập ít nhất 6 ký tự.' };
  }
  if (code === 'auth/too-many-requests') {
    return { message: 'Bạn thao tác quá nhanh. Vui lòng đợi một lát rồi thử lại.' };
  }
  if (code === 'auth/popup-closed-by-user') {
    return { message: 'Bạn đã đóng cửa sổ đăng nhập Google.' };
  }
  if (code === 'auth/network-request-failed') {
    return { message: 'Lỗi kết nối mạng. Vui lòng thử lại.' };
  }
  if (raw.includes('permission') || raw.includes('PERMISSION_DENIED')) {
    return { message: 'Không thể truy cập dữ liệu đám mây lúc này.' };
  }
  return { message: raw || 'Có lỗi xảy ra khi xác thực tài khoản.' };
}
