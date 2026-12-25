import { DemandOrder, DemandOrderStatus, EmployerActivity } from '../types';
import { db, isLocalMode } from './firebase';
import { collection, doc, getDocs, getDoc, setDoc, updateDoc, deleteDoc, query, where, orderBy } from 'firebase/firestore';
import { OfflineSyncService } from './offlineSyncService';
import { AuditService } from './auditService';

const COLLECTION = 'demand_orders';
const MOCK_DEMAND_ORDERS: DemandOrder[] = [];

export class DemandOrderService {
    private static _ordersCache: DemandOrder[] | null = null;
    private static _ordersCacheTime: number = 0;

    static async getAll(forceRefresh: boolean = false): Promise<DemandOrder[]> {
        if (isLocalMode) return MOCK_DEMAND_ORDERS;

        if (!forceRefresh && this._ordersCache && Date.now() - this._ordersCacheTime < 60000) {
            return this._ordersCache;
        }

        try {
            const q = query(collection(db, COLLECTION), orderBy('created_at', 'desc'));
            const snapshot = await getDocs(q);

            this._ordersCache = snapshot.docs.map(d => this.mapDatabaseToOrder({ id: d.id, ...d.data() }));
            this._ordersCacheTime = Date.now();
            return this._ordersCache;
        } catch (error) {
            console.error('Error fetching demand orders:', error);
            return [];
        }
    }

    static async getById(id: string): Promise<DemandOrder | undefined> {
        if (isLocalMode) return MOCK_DEMAND_ORDERS.find(o => o.id === id);
        try {
            const docSnap = await getDoc(doc(db, COLLECTION, id));
            if (!docSnap.exists()) return undefined;
            return this.mapDatabaseToOrder({ id: docSnap.id, ...docSnap.data() });
        } catch (error) {
            console.error('Error fetching demand order:', error);
            return undefined;
        }
    }

    static async getByEmployerId(employerId: string): Promise<DemandOrder[]> {
        if (isLocalMode) return MOCK_DEMAND_ORDERS.filter(o => o.employerId === employerId);
        try {
            const q = query(
                collection(db, COLLECTION),
                where('employer_id', '==', employerId),
                orderBy('created_at', 'desc')
            );
            const snapshot = await getDocs(q);
            return snapshot.docs.map(d => this.mapDatabaseToOrder({ id: d.id, ...d.data() }));
        } catch (error) {
            console.error('Error fetching demand orders for employer:', error);
            return [];
        }
    }

    static async getOpenOrders(): Promise<DemandOrder[]> {
        if (isLocalMode) return MOCK_DEMAND_ORDERS.filter(o => o.status === DemandOrderStatus.OPEN || o.status === DemandOrderStatus.PARTIALLY_FILLED);
        try {
            const q = query(
                collection(db, COLLECTION),
                where('status', 'in', [DemandOrderStatus.OPEN, DemandOrderStatus.PARTIALLY_FILLED]),
                orderBy('created_at', 'desc')
            );
            const snapshot = await getDocs(q);
            return snapshot.docs.map(d => this.mapDatabaseToOrder({ id: d.id, ...d.data() }));
        } catch (error) {
            console.error('Error fetching open orders:', error);
            return [];
        }
    }

    static async add(order: DemandOrder): Promise<DemandOrder | null> {
        const id = order.id || `do-${Date.now()}`;
        const dbOrder: any = {
            employer_id: order.employerId || null,
            order_number: order.id || id,
            title: order.title,
            category: order.jobCategory,
            positions: order.positionsRequired,
            salary_range: order.salaryRange,
            location: order.location,
            status: order.status,
            requirements: order.requirements,
            created_at: order.createdAt || new Date().toISOString(),
            data: {
                positionsFilled: order.positionsFilled,
                contractDuration: order.contractDuration,
                benefits: order.benefits,
                deadline: order.deadline,
                notes: order.notes,
                country: order.country,
                activityLog: order.activityLog || [{
                    id: `act-${Date.now()}`,
                    type: 'Note',
                    content: 'Demand order manually created',
                    timestamp: new Date().toISOString(),
                    actor: 'System',
                }]
            }
        };

        // OPTIMISTIC OFFLINE MODE
        if (isLocalMode) {
            const newOrder = this.mapDatabaseToOrder({ id, ...dbOrder });
            MOCK_DEMAND_ORDERS.unshift(newOrder);
            this._ordersCache = null;
            return newOrder;
        }

        if (!OfflineSyncService.isAppOnline()) {
            OfflineSyncService.enqueue({ type: 'INSERT', table: COLLECTION, payload: { id, ...dbOrder } });
            return this.mapDatabaseToOrder({ id, ...dbOrder });
        }

        try {
            await setDoc(doc(db, COLLECTION, id), dbOrder);

            const auditUserId = await AuditService.getCurrentUserId();
            AuditService.log('DEMAND_ORDER_CREATED', { orderId: id, title: dbOrder.title }, auditUserId);

            this._ordersCache = null;
            return this.mapDatabaseToOrder({ id, ...dbOrder });
        } catch (error: any) {
            console.error('Error adding demand order:', error);
            if (error.message === 'Failed to fetch' || error.code === 'unavailable') {
                OfflineSyncService.enqueue({ type: 'INSERT', table: COLLECTION, payload: { id, ...dbOrder } });
                return this.mapDatabaseToOrder({ id, ...dbOrder });
            }
            return null;
        }
    }

    static async update(updated: DemandOrder): Promise<DemandOrder | null> {
        const dbUpdate: any = {
            title: updated.title,
            category: updated.jobCategory,
            positions: updated.positionsRequired,
            salary_range: updated.salaryRange,
            location: updated.location,
            status: updated.status,
            requirements: updated.requirements,
            updated_at: new Date().toISOString(),
            data: {
                positionsFilled: updated.positionsFilled,
                contractDuration: updated.contractDuration,
                benefits: updated.benefits,
                deadline: updated.deadline,
                notes: updated.notes,
                country: updated.country,
                activityLog: updated.activityLog || []
            }
        };

        // OPTIMISTIC OFFLINE MODE
        if (isLocalMode) {
            const index = MOCK_DEMAND_ORDERS.findIndex(o => o.id === updated.id);
            if (index !== -1) {
                MOCK_DEMAND_ORDERS[index] = { ...this.mapDatabaseToOrder({ id: updated.id, ...dbUpdate }) };
            }
            this._ordersCache = null;
            return MOCK_DEMAND_ORDERS[index] || null;
        }

        if (!OfflineSyncService.isAppOnline()) {
            OfflineSyncService.enqueue({ type: 'UPDATE', table: COLLECTION, payload: { id: updated.id, ...dbUpdate } });
            return this.mapDatabaseToOrder({ id: updated.id, ...dbUpdate });
        }

        try {
            await updateDoc(doc(db, COLLECTION, updated.id), dbUpdate);

            const auditUserId = await AuditService.getCurrentUserId();
            AuditService.log('DEMAND_ORDER_UPDATED', { orderId: updated.id, status: updated.status }, auditUserId);

            this._ordersCache = null;
            return this.mapDatabaseToOrder({ id: updated.id, ...dbUpdate });
        } catch (error: any) {
            console.error('Error updating demand order:', error);
            if (error.message === 'Failed to fetch' || error.code === 'unavailable') {
                OfflineSyncService.enqueue({ type: 'UPDATE', table: COLLECTION, payload: { id: updated.id, ...dbUpdate } });
                return this.mapDatabaseToOrder({ id: updated.id, ...dbUpdate });
            }
            return null;
        }
    }

    static async delete(id: string): Promise<boolean> {
        // OPTIMISTIC OFFLINE MODE
        if (isLocalMode) {
            const index = MOCK_DEMAND_ORDERS.findIndex(o => o.id === id);
            if (index !== -1) {
                MOCK_DEMAND_ORDERS.splice(index, 1);
            }
            this._ordersCache = null;
            return true;
        }

        if (!OfflineSyncService.isAppOnline()) {
            OfflineSyncService.enqueue({ type: 'DELETE', table: COLLECTION, payload: { id } });
            return true;
        }

        try {
            await deleteDoc(doc(db, COLLECTION, id));

            const auditUserId = await AuditService.getCurrentUserId();
            AuditService.log('DEMAND_ORDER_DELETED', { orderId: id }, auditUserId);

            this._ordersCache = null;
            return true;
        } catch (error: any) {
            console.error('Error deleting demand order:', error);
            if (error.message === 'Failed to fetch' || error.code === 'unavailable') {
                OfflineSyncService.enqueue({ type: 'DELETE', table: COLLECTION, payload: { id } });
                return true;
            }
            return false;
        }
    }

    static async incrementFilled(orderId: string): Promise<void> {
        const order = await this.getById(orderId);
        if (order) {
            order.positionsFilled = Math.min(order.positionsFilled + 1, order.positionsRequired);
            if (order.positionsFilled >= order.positionsRequired) {
                order.status = DemandOrderStatus.FILLED;
            } else if (order.positionsFilled > 0) {
                order.status = DemandOrderStatus.PARTIALLY_FILLED;
            }
            await this.update(order);
        }
    }

    private static mapDatabaseToOrder(dbRecord: any): DemandOrder {
        return {
            id: dbRecord.id,
            employerId: dbRecord.employer_id,
            title: dbRecord.title || '',
            jobCategory: dbRecord.category || '',
            country: dbRecord.data?.country || dbRecord.location?.split(',').pop()?.trim() || 'Qatar',
            location: dbRecord.location || '',
            positionsRequired: dbRecord.positions || 1,
            positionsFilled: dbRecord.data?.positionsFilled || 0,
            salaryRange: dbRecord.salary_range || '',
            contractDuration: dbRecord.data?.contractDuration || '',
            benefits: dbRecord.data?.benefits || [],
            requirements: dbRecord.requirements || [],
            status: (dbRecord.status as DemandOrderStatus) || DemandOrderStatus.OPEN,
            createdAt: dbRecord.created_at,
            deadline: dbRecord.data?.deadline,
            notes: dbRecord.data?.notes,
            activityLog: dbRecord.data?.activityLog || []
        };
    }

    static async addActivity(orderId: string, activity: Omit<EmployerActivity, 'id' | 'timestamp'>): Promise<boolean> {
        const order = await this.getById(orderId);
        if (!order) return false;

        const newActivity: EmployerActivity = {
            id: `act-${Date.now()}`,
            timestamp: new Date().toISOString(),
            ...activity
        };

        order.activityLog = [...(order.activityLog || []), newActivity];
        const updated = await this.update(order);
        return updated !== null;
    }
}
