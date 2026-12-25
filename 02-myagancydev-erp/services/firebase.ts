import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth, User } from 'firebase/auth';
import { getFirestore, Firestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';
import { getStorage, FirebaseStorage } from 'firebase/storage';

// ─── Local Mode Detection ─────────────────────────
// Auto-enable local mode if Firebase keys are missing (prevents white-screen crashes)
const firebaseMissing = !import.meta.env.VITE_FIREBASE_API_KEY;
export const isLocalMode = import.meta.env.VITE_LOCAL_MODE === 'true' || firebaseMissing;

const isProd = import.meta.env.VITE_APP_ENV === 'production';

if (isProd && firebaseMissing) {
    console.warn('[MYAgancyDev ERP] Firebase env vars missing in production build. Falling back to local/demo mode. Set VITE_FIREBASE_* as GitHub Secrets.');
}

const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'local-mock-key',
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'localhost',
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'myagancydev-mock',
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '0',
    appId: import.meta.env.VITE_FIREBASE_APP_ID || 'local-mock-app-id',
};

// ─── Safe Firebase Initialization ──────────────────────────────────
let app: FirebaseApp;
let auth: Auth;
let db: Firestore;
let storage: FirebaseStorage;

try {
    app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
    auth = getAuth(app);
    try {
        db = initializeFirestore(app, {
            localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
        });
    } catch (dbError) {
        console.warn('Could not initialize persistent Firestore cache, falling back to getFirestore', dbError);
        db = getFirestore(app);
    }
    storage = getStorage(app);
} catch (err) {
    // In local mode, Firebase init failure is non-fatal — we mock everything
    if (isLocalMode) {
        console.warn('[Firebase] Initialization failed in local mode — using mock services.', err);
        // Create a minimal app so exports don't explode
        app = initializeApp({ ...firebaseConfig, apiKey: 'local-fallback' }, 'local-fallback');
        auth = getAuth(app);
        db = getFirestore(app);
        storage = getStorage(app);
    } else {
        throw err; // Re-throw in production
    }
}

export { auth, db, storage };

/**
 * Get the currently authenticated Firebase user.
 * Returns null if no user is signed in or in local mode.
 */
export async function getCurrentUser(): Promise<User | null> {
    if (isLocalMode) return null;
    return auth.currentUser;
}

/**
 * Fetch a user profile document from Firestore.
 */
export async function getUserProfile(userId: string) {
    if (isLocalMode) return null;
    try {
        const { doc, getDoc } = await import('firebase/firestore');
        const docRef = doc(db, 'profiles', userId);
        const docSnap = await getDoc(docRef);
        return docSnap.exists() ? docSnap.data() : null;
    } catch (e) {
        console.error('Error fetching profile from firebase', e);
        return null;
    }
}

export function hasRole(user: any, roles: string[]): boolean {
    if (!user || (!user.role && user.role !== 'Admin')) return false;
    return roles.includes(user.role);
}
