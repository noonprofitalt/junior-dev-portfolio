import { Employer, EmployerStatus, EmployerActivity } from '../types';
import { db, isLocalMode } from './firebase';
import { collection, doc, getDocs, getDoc, setDoc, updateDoc, deleteDoc, query, orderBy, limit } from 'firebase/firestore';
import { OfflineSyncService } from './offlineSyncService';
import { AuditService } from './auditService';

const MOCK_EMPLOYERS: Employer[] = [
    { id: 'emp-1', companyName: 'Al Rashid Construction', regNumber: 'CR-2024-001', country: 'Saudi Arabia', contactPerson: 'Ahmed Al-Rashid', email: 'ahmed@alrashid.sa', phone: '+966500000001', status: EmployerStatus.ACTIVE, joinedDate: '2024-01-15', commissionPerHire: 500, paymentTermDays: 30, quotaTotal: 50, quotaUsed: 12, documents: [], activityLog: [] },
    { id: 'emp-2', companyName: 'Gulf Star Hotels', regNumber: 'CR-2024-002', country: 'UAE', contactPerson: 'Sara Khan', email: 'sara@gulfstar.ae', phone: '+971500000002', status: EmployerStatus.ACTIVE, joinedDate: '2024-03-20', commissionPerHire: 400, paymentTermDays: 45, quotaTotal: 30, quotaUsed: 8, documents: [], activityLog: [] },
    { id: 'emp-3', companyName: 'Qatar Medical Group', regNumber: 'CR-2024-003', country: 'Qatar', contactPerson: 'Dr. Hamad', email: 'hamad@qmed.qa', phone: '+974500000003', status: EmployerStatus.ACTIVE, joinedDate: '2024-06-10', commissionPerHire: 750, paymentTermDays: 60, quotaTotal: 20, quotaUsed: 5, documents: [], activityLog: [] },
];

export class PartnerService {
    private static _employersCache: Employer[] | null = null;
    private static _employersCacheTime: number = 0;

    static async getEmployers(forceRefresh: boolean = false): Promise<Employer[]> {
        if (isLocalMode) return [...MOCK_EMPLOYERS];

        if (!forceRefresh && this._employersCache && Date.now() - this._employersCacheTime < 60000) {
            return this._employersCache;
        }

        try {
            const q = query(collection(db, 'employers'), orderBy('name', 'asc'));
            const qs = await getDocs(q);
            this._employersCache = qs.docs.map(d => this.mapDatabaseToEmployer({ id: d.id, ...d.data() }));
            this._employersCacheTime = Date.now();
            return this._employersCache;
        } catch (error) {
            console.error('Error fetching employers:', error);
            return [];
        }
    }

    static async getEmployerById(id: string): Promise<Employer | undefined> {
        if (isLocalMode) return MOCK_EMPLOYERS.find(e => e.id === id);

        try {
            const docRef = doc(db, 'employers', id);
            const docSnap = await getDoc(docRef);
            if (!docSnap.exists()) return undefined;
            return this.mapDatabaseToEmployer({ id: docSnap.id, ...docSnap.data() });
        } catch (error) {
            console.error('Error fetching employer:', error);
            return undefined;
        }
    }

    static async addEmployer(employer: Employer): Promise<Employer | null> {
        const dbEmployer = {
            name: employer.companyName,
            industry: 'N/A', 
            location: employer.country,
            contact_person: employer.contactPerson,
            email: employer.email,
            phone: employer.phone,
            status: employer.status,
            data: {
                regNumber: employer.regNumber,
                website: employer.website,
                joinedDate: employer.joinedDate,
                commissionPerHire: employer.commissionPerHire,
                paymentTermDays: employer.paymentTermDays,
                quotaTotal: employer.quotaTotal,
                quotaUsed: employer.quotaUsed,
                selectionRatio: employer.selectionRatio,
                documents: employer.documents,
                activityLog: employer.activityLog,
                notes: employer.notes
            }
        };

        if (isLocalMode) {
            const newEmployer = this.mapDatabaseToEmployer({ id: `emp_tmp_${Date.now()}`, ...dbEmployer });
            MOCK_EMPLOYERS.unshift(newEmployer);
            this._employersCache = null;
            return newEmployer;
        }

        if (!OfflineSyncService.isAppOnline()) {
            OfflineSyncService.enqueue({ type: 'INSERT', table: 'employers', payload: dbEmployer });
            return this.mapDatabaseToEmployer({ id: `emp_tmp_${Date.now()}`, ...dbEmployer });
        }

        try {
            const newDocRef = doc(collection(db, 'employers'));
            await setDoc(newDocRef, dbEmployer);
            
            const result = this.mapDatabaseToEmployer({ id: newDocRef.id, ...dbEmployer });

            const auditUserId = await AuditService.getCurrentUserId();
            AuditService.log('EMPLOYER_CREATED', { employerId: result.id, name: dbEmployer.name }, auditUserId);

            this._employersCache = null; 
            return result;
        } catch (error: any) {
            console.error('Error adding employer:', error);
            if (error.message && error.message.includes('fetch')) {
                OfflineSyncService.enqueue({ type: 'INSERT', table: 'employers', payload: dbEmployer });
                return this.mapDatabaseToEmployer({ id: `emp_tmp_${Date.now()}`, ...dbEmployer });
            }
            return null;
        }
    }

    static async updateEmployer(updated: Employer): Promise<Employer | null> {
        const dbUpdate = {
            name: updated.companyName,
            location: updated.country,
            contact_person: updated.contactPerson,
            email: updated.email,
            phone: updated.phone,
            status: updated.status,
            updated_at: new Date().toISOString(),
            data: {
                regNumber: updated.regNumber,
                website: updated.website,
                joinedDate: updated.joinedDate,
                commissionPerHire: updated.commissionPerHire,
                paymentTermDays: updated.paymentTermDays,
                quotaTotal: updated.quotaTotal,
                quotaUsed: updated.quotaUsed,
                selectionRatio: updated.selectionRatio,
                documents: updated.documents,
                activityLog: updated.activityLog,
                notes: updated.notes
            }
        };

        if (isLocalMode) {
            const index = MOCK_EMPLOYERS.findIndex(e => e.id === updated.id);
            if (index !== -1) {
                MOCK_EMPLOYERS[index] = { ...this.mapDatabaseToEmployer({ id: updated.id, ...dbUpdate }) };
            }
            this._employersCache = null;
            return MOCK_EMPLOYERS[index] || null;
        }

        if (!OfflineSyncService.isAppOnline()) {
            OfflineSyncService.enqueue({ type: 'UPDATE', table: 'employers', payload: { id: updated.id, ...dbUpdate } });
            return this.mapDatabaseToEmployer({ id: updated.id, ...dbUpdate });
        }

        try {
            const docRef = doc(db, 'employers', updated.id);
            await updateDoc(docRef, dbUpdate);

            const result = this.mapDatabaseToEmployer({ id: updated.id, ...dbUpdate });

            const auditUserId = await AuditService.getCurrentUserId();
            AuditService.log('EMPLOYER_UPDATED', { employerId: updated.id, status: updated.status }, auditUserId);

            this._employersCache = null;
            return result;
        } catch (error: any) {
            console.error('Error updating employer:', error);
            if (error.message && error.message.includes('fetch')) {
                OfflineSyncService.enqueue({ type: 'UPDATE', table: 'employers', payload: { id: updated.id, ...dbUpdate } });
                return this.mapDatabaseToEmployer({ id: updated.id, ...dbUpdate });
            }
            return null;
        }
    }

    static async deleteEmployer(id: string): Promise<boolean> {
        if (isLocalMode) {
            const index = MOCK_EMPLOYERS.findIndex(e => e.id === id);
            if (index !== -1) {
                MOCK_EMPLOYERS.splice(index, 1);
            }
            this._employersCache = null;
            return true;
        }

        if (!OfflineSyncService.isAppOnline()) {
            OfflineSyncService.enqueue({ type: 'DELETE', table: 'employers', payload: { id } });
            return true;
        }

        try {
            const docRef = doc(db, 'employers', id);
            await deleteDoc(docRef);

            const auditUserId = await AuditService.getCurrentUserId();
            AuditService.log('EMPLOYER_DELETED', { employerId: id }, auditUserId);

            this._employersCache = null;
            return true;
        } catch (error: any) {
            console.error('Error deleting employer:', error);
            if (error.message && error.message.includes('fetch')) {
                OfflineSyncService.enqueue({ type: 'DELETE', table: 'employers', payload: { id } });
                return true;
            }
            return false;
        }
    }

    private static mapDatabaseToEmployer(dbRecord: any): Employer {
        return {
            id: dbRecord.id,
            companyName: dbRecord.name,
            regNumber: dbRecord.data?.regNumber || '',
            country: dbRecord.location || '',
            contactPerson: dbRecord.contact_person || '',
            email: dbRecord.email || '',
            phone: dbRecord.phone || '',
            status: (dbRecord.status as EmployerStatus) || EmployerStatus.ACTIVE,
            joinedDate: dbRecord.data?.joinedDate || dbRecord.created_at,
            website: dbRecord.data?.website,
            commissionPerHire: dbRecord.data?.commissionPerHire,
            paymentTermDays: dbRecord.data?.paymentTermDays,
            quotaTotal: dbRecord.data?.quotaTotal,
            quotaUsed: dbRecord.data?.quotaUsed,
            selectionRatio: dbRecord.data?.selectionRatio,
            documents: dbRecord.data?.documents || [],
            activityLog: dbRecord.data?.activityLog || [],
            notes: dbRecord.data?.notes
        };
    }

    static async addActivity(employerId: string, activity: Omit<EmployerActivity, 'id' | 'timestamp'>): Promise<boolean> {
        const employer = await this.getEmployerById(employerId);
        if (!employer) return false;

        const newActivity: EmployerActivity = {
            id: `act-${Date.now()}`,
            timestamp: new Date().toISOString(),
            ...activity
        };

        employer.activityLog = [...(employer.activityLog || []), newActivity];
        const updated = await this.updateEmployer(employer);
        return updated !== null;
    }
}
