import { db, auth, getUserProfile, isLocalMode } from './firebase';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { User, UserRole } from '../types';
import { AuditService } from './auditService';

const LOCAL_USER: User = {
    id: 'local-admin-001',
    email: 'admin@localhost.dev',
    name: 'Local Admin',
    role: 'Admin' as UserRole,
    avatar: 'https://ui-avatars.com/api/?name=Local+Admin&background=3b82f6&color=fff',
    status: 'Active',
    lastLogin: new Date().toISOString(),
};

export class AuthService {
    static async login(email: string, password: string): Promise<User> {
        if (isLocalMode) {
            console.log('[Auth] Local mode — bypassing Firebase auth');

            if (email !== 'admin@localhost.dev' || password !== '3214') {
                throw new Error('Invalid credentials. Use admin@localhost.dev / 3214');
            }

            const user = { ...LOCAL_USER };
            localStorage.setItem('myagancydev_local_user', JSON.stringify(user));
            return user;
        }

        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        if (!user) {
            throw new Error('Login failed: No user returned');
        }

        // Fetch profile to get name and role
        const profile = await getUserProfile(user.uid);

        // SYSLOG: Track User Login
        await AuditService.log('USER_LOGIN', { email: user.email }, user.uid);

        return {
            id: user.uid,
            email: user.email || '',
            name: profile?.full_name || email.split('@')[0],
            role: (profile?.role || 'Viewer') as UserRole,
            avatar: profile?.avatar_url || 'https://ui-avatars.com/api/?name=' + (profile?.full_name || 'User'),
            status: profile?.status || 'Active',
            lastLogin: new Date().toISOString()
        };
    }

    static async logout(): Promise<void> {
        if (isLocalMode) {
            localStorage.removeItem('myagancydev_local_user');
            return;
        }

        // SYSLOG: Track User Logout
        const user = auth.currentUser;
        if (user) {
            await AuditService.log('USER_LOGOUT', {}, user.uid);
        }

        await signOut(auth);
        localStorage.removeItem('myagancydev_auth_user'); // Clean up old legacy key if exists
    }

    static async getCurrentUser(): Promise<User | null> {
        if (isLocalMode) {
            const stored = localStorage.getItem('myagancydev_local_user');
            if (stored) {
                try {
                    return JSON.parse(stored) as User;
                } catch { return null; }
            }
            return null;
        }

        // Setup an explicit wait if the auth state is still resolving
        await new Promise(resolve => {
            const unsubscribe = auth.onAuthStateChanged(user => {
                unsubscribe();
                resolve(user);
            });
        });

        const user = auth.currentUser;

        if (!user) return null;

        try {
            const profile = await getUserProfile(user.uid);
            return {
                id: user.uid,
                email: user.email || '',
                name: profile?.full_name || user.email?.split('@')[0] || 'User',
                role: (profile?.role || 'Viewer') as UserRole,
                avatar: profile?.avatar_url || 'https://ui-avatars.com/api/?name=' + (profile?.full_name || 'User'),
                status: profile?.status || 'Active',
                lastLogin: new Date().toISOString()
            };
        } catch (e) {
            console.error('Error fetching user profile', e);
            return null; // Handle detached users gracefully
        }
    }
}
