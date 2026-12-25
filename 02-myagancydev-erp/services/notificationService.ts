import { AppNotification } from '../types';
import { db, auth, isLocalMode } from './firebase';
import { collection, doc, getDocs, addDoc, updateDoc, query, where, orderBy, limit as firestoreLimit } from 'firebase/firestore';
import { logger } from './loggerService';

const COLLECTION = 'notifications';

export class NotificationService {
    static async getNotifications(): Promise<AppNotification[]> {
        if (isLocalMode) return [];
        try {
            const q = query(
                collection(db, COLLECTION),
                where('type', 'in', ['INFO', 'WARNING', 'SUCCESS', 'DELAY', 'ERROR']),
                orderBy('created_at', 'desc'),
                firestoreLimit(50)
            );
            const snapshot = await getDocs(q);

            return snapshot.docs.map(d => {
                const n = d.data();
                return {
                    id: d.id,
                    type: n.type,
                    title: n.title,
                    message: n.message,
                    timestamp: n.created_at,
                    isRead: n.is_read,
                    link: n.link
                };
            });
        } catch (err) {
            logger.error('Error in getNotifications', err);
            return [];
        }
    }

    static async addNotification(notification: Omit<AppNotification, 'id' | 'timestamp' | 'isRead'>): Promise<void> {
        if (isLocalMode) return;
        try {
            const user = auth.currentUser;
            const userId = user?.uid || null;

            const newNotification = {
                user_id: userId,
                type: notification.type,
                title: notification.title,
                message: notification.message,
                link: notification.link || null,
                is_read: false,
                created_at: new Date().toISOString()
            };

            await addDoc(collection(db, COLLECTION), newNotification);
        } catch (err) {
            logger.error('Error adding notification', err);
        }
    }

    static async markAsRead(id: string): Promise<void> {
        if (isLocalMode) return;
        try {
            await updateDoc(doc(db, COLLECTION, id), { is_read: true });
        } catch (err) {
            logger.error('Error in markAsRead', err);
        }
    }

    static async markAllAsRead(): Promise<void> {
        if (isLocalMode) return;
        try {
            const user = auth.currentUser;
            if (!user) return;

            // Fetch unread notifications for this user and mark them read
            const q = query(
                collection(db, COLLECTION),
                where('user_id', '==', user.uid),
                where('is_read', '==', false)
            );
            const snapshot = await getDocs(q);

            const promises = snapshot.docs.map(d =>
                updateDoc(doc(db, COLLECTION, d.id), { is_read: true })
            );
            await Promise.all(promises);

            // Also mark global notifications (user_id == null) as read
            const globalQ = query(
                collection(db, COLLECTION),
                where('user_id', '==', null),
                where('is_read', '==', false)
            );
            const globalSnapshot = await getDocs(globalQ);
            const globalPromises = globalSnapshot.docs.map(d =>
                updateDoc(doc(db, COLLECTION, d.id), { is_read: true })
            );
            await Promise.all(globalPromises);
        } catch (err) {
            logger.error('Error in markAllAsRead', err);
        }
    }

    static async clearOld(): Promise<void> {
        // cleanup logic typically handled by backend job
    }
}
