import {
    Candidate,
    WorkflowStage,
    StageStatus,
    TimelineEvent,
    CandidateComment,
    ComplianceFlag
} from '../types';
import { db, isLocalMode } from './firebase';
import {
    collection, doc, getDocs, getDoc, setDoc, updateDoc, deleteDoc,
    query, orderBy, where, limit as firestoreLimit, startAfter,
    getCountFromServer
} from 'firebase/firestore';
import { logger } from './loggerService';
import WorkflowEngine from './workflowEngine.v2';
import { OfflineSyncService } from './offlineSyncService';
import { AuditService } from './auditService';
import { DataSyncService } from './dataSyncService';

const COLLECTION = 'candidates';

const MOCK_CANDIDATES: Candidate[] = Array.from({ length: 30 }).map((_, i) => ({
    id: `mock-candidate-${i + 1}`,
    candidateCode: `GW-MOCK-${i + 1}`,
    name: `Local Mock Candidate ${i + 1}`,
    email: `mock${i + 1}@localhost.dev`,
    phone: `+947000000${i.toString().padStart(2, '0')}`,
    stage: Object.values(WorkflowStage)[i % Object.values(WorkflowStage).length] as WorkflowStage,
    stageStatus: StageStatus.PENDING,
    profileCompletionPercentage: Math.floor(Math.random() * 100),
    preferredCountries: ['UAE', 'Romania', 'Saudi Arabia'].slice(0, (i % 3) + 1),
    jobRoles: ['Developer', 'Engineer', 'Nurse', 'Chef'].slice(i % 4, (i % 4) + 1),
    updated_at: new Date().toISOString(),
    personalInfo: { fullName: `Local Mock Candidate ${i + 1}`, nic: `9000000${i}V`, dob: '1990-01-01', gender: 'Male' },
    contactInfo: { primaryPhone: `+947000000${i.toString().padStart(2, '0')}`, email: `mock${i + 1}@localhost.dev` },
    professionalProfile: { experienceYears: i % 10, skills: ['Communication', 'Leadership'] },
    audit: {
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    },
    timelineEvents: []
} as unknown as Candidate));

export class CandidateService {

    private static _candidatesCache: Candidate[] | null = null;
    private static _candidatesCacheTime: number = 0;

    // Fetch all candidates from Firestore
    static async getCandidates(forceRefresh: boolean = false): Promise<Candidate[]> {
        if (isLocalMode) {
            return [...MOCK_CANDIDATES];
        }

        if (!forceRefresh && this._candidatesCache && Date.now() - this._candidatesCacheTime < 60000) {
            console.log('[CandidateService] Returning cached candidates:', this._candidatesCache.length);
            return this._candidatesCache;
        }

        console.log('[CandidateService] Fetching candidates from Firestore... (force:', forceRefresh, ')');
        try {
            const q = query(collection(db, COLLECTION), orderBy('updated_at', 'desc'));
            const snapshot = await getDocs(q);

            console.log('[CandidateService] Firestore returned:', snapshot.size, 'docs');
            this._candidatesCache = snapshot.docs.map(d => this.mapRowToCandidate({ id: d.id, ...d.data() }));
            this._candidatesCacheTime = Date.now();
            console.log('[CandidateService] Mapped', this._candidatesCache.length, 'candidates');
            return this._candidatesCache;
        } catch (error: any) {
            console.error('[CandidateService] Firestore ERROR:', error.message);
            logger.error('Error fetching candidates:', error);
            return [];
        }
    }

    // Server-side paginated & filtered search for CandidateList
    static async searchCandidates(
        limitCount: number = 50,
        offset: number = 0,
        filters?: {
            status?: string | 'ALL',
            stage?: WorkflowStage | 'ALL',
            query?: string,
            countries?: string[]
        }
    ): Promise<{ candidates: Candidate[], count: number }> {
        if (isLocalMode) {
            let filtered = [...MOCK_CANDIDATES];
            if (filters?.stage && filters.stage !== 'ALL') {
                filtered = filtered.filter(c => c.stage === filters.stage);
            }
            if (filters?.query) {
                const q = filters.query.toLowerCase();
                filtered = filtered.filter(c => c.name.toLowerCase().includes(q) || c.candidateCode?.toLowerCase().includes(q));
            }
            return {
                candidates: filtered.slice(offset, offset + limitCount),
                count: filtered.length
            };
        }

        try {
            // Use getCandidates to leverage the 60-second memory cache
            // and avoid downloading the entire collection from Firestore on every search/pagination.
            let allCandidates = await this.getCandidates();

            // Client-side filtering for stage
            if (filters?.stage && filters.stage !== 'ALL') {
                allCandidates = allCandidates.filter(c => c.stage === filters.stage);
            }

            // Client-side filtering for text search
            if (filters?.query) {
                const searchTerm = filters.query.toLowerCase().trim();
                allCandidates = allCandidates.filter(c =>
                    c.name?.toLowerCase().includes(searchTerm) ||
                    c.candidateCode?.toLowerCase().includes(searchTerm) ||
                    c.nic?.toLowerCase().includes(searchTerm) ||
                    c.phone?.toLowerCase().includes(searchTerm) ||
                    c.regNo?.toLowerCase().includes(searchTerm)
                );
            }

            // Client-side filtering for countries
            if (filters?.countries && filters.countries.length > 0) {
                allCandidates = allCandidates.filter(c =>
                    c.preferredCountries?.some(country => filters.countries!.includes(country))
                );
            }

            // Client-side filtering for status
            if (filters?.status && filters.status !== 'ALL') {
                if (filters.status === 'COMPLETE') {
                    allCandidates = allCandidates.filter(c => (c.profileCompletionPercentage || 0) >= 75);
                } else if (filters.status === 'PARTIAL') {
                    allCandidates = allCandidates.filter(c => (c.profileCompletionPercentage || 0) < 75);
                }
            }

            const count = allCandidates.length;
            const paginated = allCandidates.slice(offset, offset + limitCount);

            return { candidates: paginated, count };
        } catch (error: any) {
            logger.error('Error in searchCandidates:', error);
            return { candidates: [], count: 0 };
        }
    }

    static async getCandidate(id: string): Promise<Candidate | undefined> {
        if (isLocalMode) {
            return MOCK_CANDIDATES.find(c => c.id === id);
        }

        try {
            const docSnap = await getDoc(doc(db, COLLECTION, id));
            if (!docSnap.exists()) return undefined;
            return this.mapRowToCandidate({ id: docSnap.id, ...docSnap.data() });
        } catch (error: any) {
            logger.error('Error fetching candidate (Firestore):', {
                message: error.message,
                id
            });
            return undefined;
        }
    }

    // Alias for backward compatibility
    static async getCandidateById(id: string): Promise<Candidate | undefined> {
        return this.getCandidate(id);
    }

    static async createCandidate(candidateData: Partial<Candidate>): Promise<Candidate | null> {
        const id = candidateData.id || crypto.randomUUID();
        const candidateCode = candidateData.candidateCode || this.generateCandidateCode();

        const fullCandidate = {
            ...candidateData,
            id,
            candidateCode,
            regNo: candidateData.regNo || candidateCode,
            regDate: candidateData.regDate || new Date().toISOString(),
            updated_at: new Date().toISOString()
        };

        // Standardize data structure before saving
        const syncedCandidate = DataSyncService.fullSync(fullCandidate as any);

        const row = {
            candidate_code: candidateCode,
            name: syncedCandidate.name,
            email: syncedCandidate.email || null,
            phone: syncedCandidate.phone,
            stage: syncedCandidate.stage || WorkflowStage.REGISTERED,
            stage_status: syncedCandidate.stageStatus || StageStatus.PENDING,
            nic: syncedCandidate.nic || null,
            dob: syncedCandidate.dob || null,
            gender: syncedCandidate.gender || null,
            data: JSON.parse(JSON.stringify(syncedCandidate)), // Deep clone to avoid circular refs
            updated_at: new Date().toISOString(),
            created_at: new Date().toISOString()
        };

        if (isLocalMode) {
            const newCandidate = this.mapRowToCandidate({ id, ...row });
            MOCK_CANDIDATES.unshift(newCandidate);
            this._candidatesCache = null; // Invalidate cache
            return newCandidate;
        }

        // OPTIMISTIC OFFLINE MODE
        if (!OfflineSyncService.isAppOnline()) {
            OfflineSyncService.enqueue({ type: 'INSERT', table: COLLECTION, payload: { id, ...row } });
            return this.mapRowToCandidate({ id, ...row });
        }

        try {
            await setDoc(doc(db, COLLECTION, id), row);

            // SYSLOG: Track Audit
            const auditUserId = await AuditService.getCurrentUserId();
            AuditService.log('CANDIDATE_CREATED', { candidateId: id, name: candidateData.name, candidateCode }, auditUserId);

            this._candidatesCache = null; // Invalidate cache

            return this.mapRowToCandidate({ id, ...row });
        } catch (error: any) {
            logger.error('Error creating candidate:', { error, candidateData });
            if (error.message === 'Failed to fetch' || error.code === 'unavailable') {
                OfflineSyncService.enqueue({ type: 'INSERT', table: COLLECTION, payload: { id, ...row } });
                return this.mapRowToCandidate({ id, ...row });
            }
            throw error;
        }
    }

    // Alias for backward compatibility
    static async addCandidate(candidate: Candidate): Promise<Candidate | null> {
        return this.createCandidate(candidate);
    }

    // Specialized quick add creation
    static async createQuickCandidate(formData: any): Promise<Candidate | null> {
        const candidateData: Partial<Candidate> = {
            ...formData,
            stage: WorkflowStage.REGISTERED,
            stageStatus: StageStatus.PENDING,
            registrationSource: 'QUICK_ADD' as any
        };
        return this.createCandidate(candidateData);
    }

    static async updateCandidate(candidate: Candidate): Promise<void> {
        // Ensure data parity before update
        const syncedCandidate = DataSyncService.fullSync(candidate);
        const row = this.mapCandidateToRow(syncedCandidate);

        if (isLocalMode) {
            const index = MOCK_CANDIDATES.findIndex(c => c.id === candidate.id);
            if (index !== -1) {
                MOCK_CANDIDATES[index] = { ...MOCK_CANDIDATES[index], ...candidate };
            }
            this._candidatesCache = null;
            return;
        }

        // OPTIMISTIC OFFLINE MODE
        if (!OfflineSyncService.isAppOnline()) {
            OfflineSyncService.enqueue({ type: 'UPDATE', table: COLLECTION, payload: { id: candidate.id, ...row } });
            return;
        }

        try {
            const { id, ...updateData } = row;
            await updateDoc(doc(db, COLLECTION, candidate.id), updateData);

            // SYSLOG: Track Audit
            const auditUserId = await AuditService.getCurrentUserId();
            AuditService.log('CANDIDATE_UPDATED', {
                candidateId: candidate.id,
                name: candidate.name,
                candidateCode: candidate.candidateCode,
                stage: candidate.stage,
                completionRate: candidate.profileCompletionPercentage
            }, auditUserId);

            this._candidatesCache = null; // Invalidate cache
        } catch (error: any) {
            if (error.message === 'Failed to fetch' || error.code === 'unavailable') {
                OfflineSyncService.enqueue({ type: 'UPDATE', table: COLLECTION, payload: { id: candidate.id, ...row } });
                return;
            }
            throw error;
        }
    }

    static async saveCandidates(candidates: Candidate[]): Promise<void> {
        const { writeBatch } = await import('firebase/firestore');
        const batch = writeBatch(db);

        candidates.forEach(c => {
            const row = this.mapCandidateToRow(c);
            const { id, ...data } = row;
            batch.set(doc(db, COLLECTION, c.id), data, { merge: true });
        });

        await batch.commit();
    }

    static async deleteCandidate(id: string): Promise<void> {
        if (isLocalMode) {
            const index = MOCK_CANDIDATES.findIndex(c => c.id === id);
            if (index !== -1) {
                MOCK_CANDIDATES.splice(index, 1);
            }
            this._candidatesCache = null;
            return;
        }

        // OPTIMISTIC OFFLINE MODE
        if (!OfflineSyncService.isAppOnline()) {
            OfflineSyncService.enqueue({ type: 'DELETE', table: COLLECTION, payload: { id } });
            return;
        }

        try {
            await deleteDoc(doc(db, COLLECTION, id));

            // SYSLOG: Track Audit
            const auditUserId = await AuditService.getCurrentUserId();
            AuditService.log('CANDIDATE_DELETED', { candidateId: id }, auditUserId);

            this._candidatesCache = null; // Invalidate cache
        } catch (error: any) {
            if (error.message === 'Failed to fetch' || error.code === 'unavailable') {
                OfflineSyncService.enqueue({ type: 'DELETE', table: COLLECTION, payload: { id } });
                return;
            }
            throw error;
        }
    }

    // --- Helpers for mapping between Firestore doc and Typed Object ---

    private static mapRowToCandidate(row: any): Candidate {
        if (!row) return {} as Candidate;

        // The 'data' field holds the complex nested structure
        const json = row.data || {};

        // Extract top-level flat fields with row-level overrides
        const name = row.name || json.name || 'Unknown Candidate';
        const email = row.email || json.email || '';
        const phone = row.phone || json.phone || '';
        const nic = row.nic || json.nic || '';
        const dob = row.dob || json.dob || '';
        const gender = row.gender || json.gender || '';

        // Construct personalInfo with fallbacks from flat fields
        const personalInfo = {
            fullName: name,
            firstName: json.firstName || '',
            middleName: json.middleName || '',
            nic,
            dob,
            gender,
            address: json.address || '',
            city: json.city || '',
            district: json.district || '',
            province: json.province || '',
            divisionalSecretariat: json.divisionalSecretariat || '',
            gsDivision: json.gsDivision || '',
            drivingLicenseNo: json.drivingLicenseNo || '',
            height: json.height,
            weight: json.weight,
            religion: json.religion || '',
            maritalStatus: json.maritalStatus || 'Single',
            spouseName: json.spouseName || '',
            fatherName: json.fatherName || '',
            motherName: json.motherName || '',
            school: json.school || '',
            ...(json.personalInfo || {}),
        };

        // Construct contactInfo with fallbacks from flat fields
        const contactInfo = {
            primaryPhone: phone,
            whatsappPhone: json.whatsapp || '',
            email,
            additionalPhones: Array.isArray(json.additionalContactNumbers) ? json.additionalContactNumbers : [],
            ...(json.contactInfo || {}),
        };

        // Construct professionalProfile with fallbacks from flat fields
        const professionalProfile = {
            jobRoles: Array.isArray(json.jobRoles) ? json.jobRoles : [],
            experienceYears: json.experienceYears || 0,
            skills: Array.isArray(json.skills) ? json.skills : [],
            education: Array.isArray(json.education) ? json.education : [],
            educationalQualifications: Array.isArray(json.educationalQualifications) ? json.educationalQualifications : [],
            employmentHistory: Array.isArray(json.employmentHistory) ? json.employmentHistory : [],
            school: json.school || '',
            ...(json.professionalProfile || {}),
        };

        const candidate = {
            ...json,
            id: row.id,
            candidateCode: row.candidate_code || json.candidateCode || 'N/A',
            regNo: json.regNo || row.candidate_code || json.candidateCode || 'N/A',
            regDate: json.regDate || row.created_at || new Date().toISOString(),
            name,
            email,
            phone,
            nic,
            dob,
            gender,
            stage: (row.stage || json.stage || WorkflowStage.REGISTERED) as WorkflowStage,
            stageStatus: (row.stage_status || json.stageStatus || StageStatus.PENDING) as StageStatus,

            // Normalized nested objects (with flat fallbacks baked in)
            personalInfo,
            contactInfo,
            professionalProfile,

            // Ensure nested objects exist
            skills: Array.isArray(json.skills) ? json.skills : [],
            preferredCountries: Array.isArray(json.preferredCountries) ? json.preferredCountries : [],
            jobRoles: Array.isArray(json.jobRoles) ? json.jobRoles : [],
            documents: Array.isArray(json.documents) ? json.documents : [],
            avatarUrl: json.avatarUrl || (Array.isArray(json.documents) ? json.documents.find((d: any) => d.type === 'Full Photo (1)' && d.status === 'Approved')?.url : undefined) || '',
            timelineEvents: Array.isArray(json.timelineEvents) ? json.timelineEvents : [],

            // Reconstruct nested stageData if missing
            stageData: {
                paymentHistory: [],
                ...(json.stageData || {})
            },

            // Ensure ID matches and audit dates are fresh from DB
            audit: {
                createdAt: row.created_at || new Date().toISOString(),
                updatedAt: row.updated_at || new Date().toISOString(),
                ...(json.audit || {})
            }
        };

        // RETURN DIRECTLY: Skip DataSyncService.fullSync on bulk reads for massive performance gains.
        // The mapping logic above already builds a safe, well-structured object. 
        // DataSyncService will still be used during create/update operations to ensure integrity.
        return candidate as Candidate;
    }

    static mapCandidateToRow(candidate: Candidate): any {
        return {
            id: candidate.id,
            candidate_code: candidate.candidateCode,
            name: candidate.name,
            email: candidate.email,
            phone: candidate.phone,
            stage: candidate.stage,
            stage_status: candidate.stageStatus,
            nic: candidate.nic || null,
            dob: candidate.dob || null,
            gender: candidate.gender || null,
            data: JSON.parse(JSON.stringify(candidate)), // Deep clone for Firestore
            updated_at: new Date().toISOString()
        };
    }

    // --- Helper for generating codes ---
    static generateCandidateCode(): string {
        const year = new Date().getFullYear();
        const random = Math.floor(1000 + Math.random() * 9000);
        return `GW-${year}-${random}`;
    }

    static async addComment(candidateId: string, author: string, text: string, isInternal: boolean = true): Promise<void> {
        const candidate = await this.getCandidate(candidateId);
        if (!candidate) return;

        const newComment: CandidateComment = {
            id: `msg-${Date.now()}`,
            candidateId,
            author,
            text,
            timestamp: new Date().toISOString(),
            isInternal
        };

        candidate.comments = [newComment, ...(candidate.comments || [])];
        await this.updateCandidate(candidate);

        await this.addTimelineEvent(candidateId, {
            type: 'SYSTEM',
            title: isInternal ? 'Internal Comment Added' : 'Comment Added',
            description: `Author: ${author} - Content: ${text.substring(0, 50)}${text.length > 50 ? '...' : ''}`,
            actor: author
        });
    }

    static async addComplianceFlag(candidateId: string, flag: Partial<ComplianceFlag>): Promise<void> {
        const candidate = await this.getCandidate(candidateId);
        if (!candidate) return;

        const newFlag: ComplianceFlag = {
            id: `flag-${Date.now()}`,
            type: flag.type || 'OTHER',
            severity: flag.severity || 'WARNING',
            reason: flag.reason || 'No reason provided',
            createdBy: flag.createdBy || 'System',
            createdAt: new Date().toISOString(),
            isResolved: false,
            ...flag
        } as ComplianceFlag;

        candidate.complianceFlags = [newFlag, ...(candidate.complianceFlags || [])];
        await this.updateCandidate(candidate);

        await this.addTimelineEvent(candidateId, {
            type: flag.severity === 'CRITICAL' ? 'ALERT' : 'SYSTEM',
            title: `Compliance Flag Added: ${flag.type}`,
            description: flag.reason,
            actor: flag.createdBy,
            isCritical: flag.severity === 'CRITICAL'
        });
    }

    static async resolveComplianceFlag(candidateId: string, flagId: string, notes: string, resolvedBy: string): Promise<void> {
        const candidate = await this.getCandidate(candidateId);
        if (!candidate) return;

        candidate.complianceFlags = (candidate.complianceFlags || []).map(f => {
            if (f.id === flagId) {
                return { ...f, isResolved: true, resolvedAt: new Date().toISOString(), resolvedBy, resolutionNotes: notes };
            }
            return f;
        });

        await this.updateCandidate(candidate);

        await this.addTimelineEvent(candidateId, {
            type: 'SYSTEM',
            title: `Compliance Flag Resolved`,
            description: notes,
            actor: resolvedBy
        });
    }

    // --- Helper for adding timeline events ---
    static async addTimelineEvent(candidateId: string, event: Partial<TimelineEvent>): Promise<void> {
        const candidate = await this.getCandidate(candidateId);
        if (!candidate) return;

        const newEvent: TimelineEvent = {
            id: `evt-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            timestamp: new Date().toISOString(),
            type: event.type || 'SYSTEM',
            title: event.title || 'Action Performed',
            description: event.description || '',
            actor: event.actor || 'System',
            userId: event.userId,
            stage: candidate.stage,
            metadata: event.metadata
        };

        candidate.timelineEvents = [newEvent, ...(candidate.timelineEvents || [])];
        await this.updateCandidate(candidate);
    }

    // --- Workflow Integration methods ---

    static async advanceStage(candidateId: string, userId: string, reason?: string): Promise<{ success: boolean, error?: string }> {
        const candidate = await this.getCandidate(candidateId);
        if (!candidate) return { success: false, error: 'Candidate not found' };

        const nextStage = WorkflowEngine.getNextStage(candidate.stage);
        if (!nextStage) return { success: false, error: 'No next stage available' };

        const result = WorkflowEngine.performTransition(candidate, nextStage, userId, reason);
        if (!result.success) return { success: false, error: result.error };

        candidate.stage = nextStage;
        candidate.stageEnteredAt = new Date().toISOString();
        if (result.event) {
            candidate.timelineEvents = [result.event as any, ...(candidate.timelineEvents || [])];
        }
        await this.updateCandidate(candidate);
        return { success: true };
    }

    static async rollbackStage(candidateId: string, toStage: WorkflowStage, userId: string, reason: string): Promise<{ success: boolean, error?: string }> {
        const candidate = await this.getCandidate(candidateId);
        if (!candidate) return { success: false, error: 'Candidate not found' };

        const result = WorkflowEngine.performTransition(candidate, toStage, userId, reason);
        if (!result.success) return { success: false, error: result.error };

        candidate.stage = toStage;
        candidate.stageEnteredAt = new Date().toISOString();
        if (result.event) {
            candidate.timelineEvents = [result.event as any, ...(candidate.timelineEvents || [])];
        }
        await this.updateCandidate(candidate);
        return { success: true };
    }
}
