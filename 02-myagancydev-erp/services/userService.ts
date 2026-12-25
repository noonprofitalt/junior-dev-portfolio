import { db, auth, isLocalMode } from './firebase';
import { collection, doc, getDocs, setDoc, updateDoc, deleteDoc, query, orderBy } from 'firebase/firestore';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { User, UserRole } from '../types';
import { AuditService } from './auditService';

const COLLECTION = 'profiles';

export class UserService {

    // Fetch all users from the 'profiles' collection
    static async getUsers(): Promise<User[]> {
        if (isLocalMode) {
            return [{
                id: 'local-admin-001',
                name: 'Local Admin',
                email: 'admin@localhost.dev',
                role: 'Admin' as UserRole,
                avatar: 'https://ui-avatars.com/api/?name=Local+Admin&background=3b82f6&color=fff',
                lastLogin: new Date().toISOString(),
                status: 'Active'
            }];
        }

        try {
            const q = query(collection(db, COLLECTION), orderBy('created_at', 'desc'));
            const snapshot = await getDocs(q);

            return snapshot.docs.map((d) => {
                const profile = d.data();
                return {
                    id: d.id,
                    name: profile.full_name || profile.email?.split('@')[0] || 'Unknown',
                    email: profile.email,
                    role: profile.role as UserRole,
                    avatar: profile.avatar_url || `https://ui-avatars.com/api/?name=${profile.full_name}`,
                    lastLogin: profile.last_login || profile.created_at,
                    status: profile.status
                };
            });
        } catch (error) {
            console.error('Error fetching users:', error);
            throw error;
        }
    }

    // Create a new user via Firebase Auth + Firestore profile
    static async createUser(user: Partial<User> & { password?: string }): Promise<void> {
        if (isLocalMode) return;

        if (!user.password || user.password.length < 8) {
            throw new Error("A strong password is required to create a new user.");
        }

        if (!user.email) {
            throw new Error("Email is required to create a new user.");
        }

        try {
            // Create Firebase Auth user
            const userCredential = await createUserWithEmailAndPassword(auth, user.email, user.password);
            const uid = userCredential.user.uid;

            // Create Firestore profile document
            await setDoc(doc(db, COLLECTION, uid), {
                full_name: user.name || user.email.split('@')[0],
                email: user.email,
                role: user.role || 'Viewer',
                status: 'Active',
                avatar_url: user.avatar || `https://ui-avatars.com/api/?name=${user.name || 'User'}`,
                created_at: new Date().toISOString()
            });

            const auditUserId = await AuditService.getCurrentUserId();
            AuditService.log('SYSTEM_USER_CREATED', {
                newUserEmail: user.email,
                newUserRole: user.role,
                newUserName: user.name
            }, auditUserId);
        } catch (error) {
            console.error('Error creating user:', error);
            throw error;
        }
    }

    // Delete a user (profile only — Firebase Admin SDK needed for auth deletion)
    static async deleteUser(userId: string): Promise<void> {
        if (isLocalMode) return;

        try {
            // Delete the Firestore profile
            await deleteDoc(doc(db, COLLECTION, userId));

            // Note: Deleting the Firebase Auth user requires Admin SDK (server-side).
            // For now, we mark the profile as deleted. A Cloud Function can handle auth cleanup.

            const auditUserId = await AuditService.getCurrentUserId();
            AuditService.log('SYSTEM_USER_DELETED', {
                deletedUserId: userId
            }, auditUserId);
        } catch (error) {
            console.error('Error deleting user:', error);
            throw error;
        }
    }

    // Update user profile (role, status, etc.)
    static async updateUser(userId: string, updates: Partial<User>): Promise<void> {
        if (isLocalMode) return;

        const updateData: any = {};
        if (updates.name) updateData.full_name = updates.name;
        if (updates.role) updateData.role = updates.role;
        if (updates.status) updateData.status = updates.status;

        await updateDoc(doc(db, COLLECTION, userId), updateData);

        const auditUserId = await AuditService.getCurrentUserId();
        AuditService.log('SYSTEM_USER_UPDATED', {
            targetUserId: userId,
            updates
        }, auditUserId);
    }
}
