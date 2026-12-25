import { db } from './firebase';
import { collection, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { logger } from './loggerService';

export interface QueuedMutation {
    id: string;
    type: 'INSERT' | 'UPDATE' | 'DELETE';
    table: string;
    payload: any;
    timestamp: string;
    status: 'pending' | 'syncing' | 'failed';
}

export class OfflineSyncService {
    private static QUEUE_KEY = 'myagancydev_offline_mutations';

    // We dynamically check this, but also track event listeners
    private static isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

    static init() {
        if (typeof window !== 'undefined') {
            window.addEventListener('online', () => {
                console.log('📡 OfflineSyncService: Network restored. Triggering sync...');
                this.isOnline = true;
                this.syncQueue();
            });
            window.addEventListener('offline', () => {
                console.log('📡 OfflineSyncService: Network dropped. Switching to queue mode...');
                window.dispatchEvent(new CustomEvent('myagancydev_offline'));
                this.isOnline = false;
            });

            // Initial sync attempt if online on boot
            if (this.isOnline) {
                this.syncQueue();
            }
        }
    }

    static isAppOnline(): boolean {
        return this.isOnline;
    }

    static getQueue(): QueuedMutation[] {
        try {
            const raw = localStorage.getItem(this.QUEUE_KEY);
            return raw ? JSON.parse(raw) : [];
        } catch {
            return [];
        }
    }

    static saveQueue(queue: QueuedMutation[]) {
        try {
            localStorage.setItem(this.QUEUE_KEY, JSON.stringify(queue));
        } catch (e) {
            console.error('Failed to save offline queue. Storage might be full.', e);
        }
    }

    static enqueue(mutation: Omit<QueuedMutation, 'id' | 'timestamp' | 'status'>) {
        const queue = this.getQueue();
        const newMutation: QueuedMutation = {
            ...mutation,
            id: `sync_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
            timestamp: new Date().toISOString(),
            status: 'pending'
        };
        queue.push(newMutation);
        this.saveQueue(queue);

        logger.info(`Enqueued offline mutation: ${mutation.type} on ${mutation.table}`);
    }

    static async syncQueue() {
        if (!this.isOnline) return;

        let queue = this.getQueue();
        const pending = queue.filter(m => m.status === 'pending' || m.status === 'failed');

        if (pending.length === 0) return;

        logger.info(`Starting offline sync for ${pending.length} queued mutations...`);

        // Mark as syncing
        queue = queue.map(m => (m.status === 'pending' || m.status === 'failed') ? { ...m, status: 'syncing' as const } : m);
        this.saveQueue(queue);

        const remainingQueue: QueuedMutation[] = queue.filter(m => m.status !== 'syncing');
        let successCount = 0;

        for (const item of pending) {
            try {
                if (item.type === 'INSERT') {
                    const { id, ...data } = item.payload;
                    if (id) {
                        const { setDoc } = await import('firebase/firestore');
                        await setDoc(doc(db, item.table, id), data);
                    } else {
                        await addDoc(collection(db, item.table), data);
                    }
                } else if (item.type === 'UPDATE') {
                    const { id, ...updateData } = item.payload;
                    if (!id) throw new Error("Missing ID for update payload");
                    await updateDoc(doc(db, item.table, id), updateData);
                } else if (item.type === 'DELETE') {
                    const id = item.payload.id;
                    if (!id) throw new Error("Missing ID for delete payload");
                    await deleteDoc(doc(db, item.table, id));
                }

                logger.info(`Successfully synced mutation: ${item.id}`);
                successCount++;
            } catch (err: any) {
                logger.error(`Failed to sync mutation: ${item.id}`, err);
                item.status = 'failed';

                // Drop duplicates
                if (err?.code === 'already-exists') {
                    logger.warn(`Dropping mutation ${item.id} due to duplicate (likely already synced).`);
                } else {
                    remainingQueue.push(item);
                }
            }
        }

        // Re-read queue in case user added more things while we were syncing
        const currentQueue = this.getQueue();
        const newlyAdded = currentQueue.filter(m => m.status === 'pending');

        this.saveQueue([...remainingQueue, ...newlyAdded]);

        if (successCount > 0) {
            console.log(`✅ Synced ${successCount} items to the cloud database.`);
            window.dispatchEvent(new CustomEvent('myagancydev_synced', { detail: { count: successCount } }));
        }
    }
}
