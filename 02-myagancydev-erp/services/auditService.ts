import { db, auth, isLocalMode } from './firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

// Cache the user ID to avoid repeated async lookups
let _cachedUserId: string | null = null;

export class AuditService {
    /**
     * Set the current user ID (call this on login/auth state change)
     * This ensures audit logs are always attributed correctly.
     */
    static setCurrentUser(userId: string | null) {
        _cachedUserId = userId;
    }

    /**
     * Get the current cached user ID, with a fallback to Firebase Auth
     */
    static async getCurrentUserId(): Promise<string | undefined> {
        if (_cachedUserId) return _cachedUserId;
        try {
            const user = auth.currentUser;
            if (user) {
                _cachedUserId = user.uid;
                return user.uid;
            }
        } catch { /* ignore */ }
        return undefined;
    }

    /**
     * Logs an action to the audit_logs collection for tracking user activity.
     */
    static async log(action: string, details?: any, userIdOverride?: string) {
        if (isLocalMode) {
            console.log(`[AUDIT-LOCAL] ${action}`, details);
            return;
        }

        try {
            // Priority: explicit override > cached ID > live lookup
            let user_id = userIdOverride || _cachedUserId;

            if (!user_id) {
                try {
                    const user = auth.currentUser;
                    if (user) {
                        user_id = user.uid;
                        _cachedUserId = user.uid; // Cache for future calls
                    }
                } catch { /* ignore */ }
            }

            const ip_address = 'Client-Side';

            const payload: any = {
                action,
                ip_address,
                created_at: serverTimestamp()
            };

            if (details) payload.details = details;
            if (user_id) payload.user_id = user_id;

            await addDoc(collection(db, 'audit_logs'), payload);
        } catch (e) {
            console.error('Audit log error:', e);
        }
    }
}
