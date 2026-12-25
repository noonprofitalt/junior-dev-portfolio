import { Job, JobStatus } from '../types';
import { db, isLocalMode } from './firebase';
import { collection, doc, getDocs, getDoc, setDoc, updateDoc, deleteDoc, query, where, orderBy, limit } from 'firebase/firestore';
import { OfflineSyncService } from './offlineSyncService';
import { AuditService } from './auditService';

const MOCK_JOBS: Job[] = [
    { id: 'job-1', title: 'Senior Nurse', company: 'Qatar Medical Group', location: 'Doha, Qatar', salaryRange: '$2,500-$3,500', type: 'Full-time' as any, description: 'Senior nursing position', status: JobStatus.OPEN, postedDate: '2024-12-01', requirements: ['BSc Nursing', '3+ years experience'], matchedCandidateIds: [], employerId: 'emp-3', category: 'Healthcare', positions: 5, filledPositions: 1 },
    { id: 'job-2', title: 'Construction Foreman', company: 'Al Rashid Construction', location: 'Riyadh, Saudi Arabia', salaryRange: '$1,800-$2,500', type: 'Full-time' as any, description: 'Lead construction team', status: JobStatus.OPEN, postedDate: '2024-11-15', requirements: ['5+ years experience'], matchedCandidateIds: [], employerId: 'emp-1', category: 'Construction', positions: 10, filledPositions: 3 },
    { id: 'job-3', title: 'Hotel Chef', company: 'Gulf Star Hotels', location: 'Dubai, UAE', salaryRange: '$2,000-$3,000', type: 'Full-time' as any, description: 'Executive chef position', status: JobStatus.OPEN, postedDate: '2024-10-20', requirements: ['Culinary degree', '4+ years experience'], matchedCandidateIds: [], employerId: 'emp-2', category: 'Hospitality', positions: 3, filledPositions: 0 },
    { id: 'job-4', title: 'Electrician', company: 'Al Rashid Construction', location: 'Jeddah, Saudi Arabia', salaryRange: '$1,500-$2,200', type: 'Full-time' as any, description: 'Industrial electrician', status: JobStatus.CLOSED, postedDate: '2024-09-01', requirements: ['Electrical certification'], matchedCandidateIds: [], employerId: 'emp-1', category: 'Construction', positions: 8, filledPositions: 8 },
];

export class JobService {
    private static _jobsCache: Job[] | null = null;
    private static _jobsCacheTime: number = 0;

    static async getJobs(forceRefresh: boolean = false): Promise<Job[]> {
        if (isLocalMode) return [...MOCK_JOBS];

        if (!forceRefresh && this._jobsCache && Date.now() - this._jobsCacheTime < 60000) {
            return this._jobsCache;
        }

        try {
            const q = query(collection(db, 'jobs'), orderBy('created_at', 'desc'));
            const qs = await getDocs(q);
            this._jobsCache = qs.docs.map(d => this.mapDatabaseToJob({ id: d.id, ...d.data() }));
            this._jobsCacheTime = Date.now();
            return this._jobsCache;
        } catch (error) {
            console.error('Error fetching jobs:', error);
            return [];
        }
    }

    static async searchJobs(
        limitNum: number = 20,
        offset: number = 0,
        filters?: { employerId?: string; status?: JobStatus | 'ALL'; query?: string }
    ): Promise<{ jobs: Job[], count: number }> {
        if (isLocalMode) {
            let filtered = [...MOCK_JOBS];
            if (filters?.status && filters.status !== 'ALL') filtered = filtered.filter(j => j.status === filters.status);
            if (filters?.employerId) filtered = filtered.filter(j => j.employerId === filters.employerId);
            if (filters?.query) { const q = filters.query.toLowerCase(); filtered = filtered.filter(j => j.title.toLowerCase().includes(q)); }
            return { jobs: filtered.slice(offset, offset + limitNum), count: filtered.length };
        }
        try {
            const qb: any[] = [];
            
            if (filters?.employerId) qb.push(where('employer_id', '==', filters.employerId));
            if (filters?.status && filters.status !== 'ALL') qb.push(where('status', '==', filters.status));
            
            // Note: Firebase doesn't support generic ILIKE OR queries natively well, this requires client-side filter
            // or an external search service like Algolia. For now we will rely on fetching and filtering if query provided.
            
            const q = query(collection(db, 'jobs'), orderBy('created_at', 'desc'), limit(limitNum + offset), ...qb);
            const qs = await getDocs(q);
            
            let data = qs.docs.map(d => ({ id: d.id, ...d.data() }));
            
            if (filters?.query) {
                const searchQ = filters.query.toLowerCase();
                data = data.filter((j: any) => 
                    (j.title || '').toLowerCase().includes(searchQ) || 
                    (j.location || '').toLowerCase().includes(searchQ) || 
                    (j.description || '').toLowerCase().includes(searchQ)
                );
            }
            
            // Naive pagination
            data = data.slice(offset, offset + limitNum);

            return { jobs: data.map(j => this.mapDatabaseToJob(j)), count: data.length };
        } catch (error) {
            console.error('Error paginating jobs:', error);
            return { jobs: [], count: 0 };
        }
    }

    static async getJobById(id: string): Promise<Job | undefined> {
        if (isLocalMode) return MOCK_JOBS.find(j => j.id === id);

        try {
            const docRef = doc(db, 'jobs', id);
            const docSnap = await getDoc(docRef);
            if (!docSnap.exists()) return undefined;
            return this.mapDatabaseToJob({ id: docSnap.id, ...docSnap.data() });
        } catch (error) {
            console.error('Error fetching job:', error);
            return undefined;
        }
    }

    static async getJobsByEmployerId(employerId: string): Promise<Job[]> {
        if (isLocalMode) return MOCK_JOBS.filter(j => j.employerId === employerId);

        try {
            const q = query(collection(db, 'jobs'), where('employer_id', '==', employerId));
            const qs = await getDocs(q);
            return qs.docs.map(d => this.mapDatabaseToJob({ id: d.id, ...d.data() }));
        } catch (error) {
            console.error('Error fetching jobs for employer:', error);
            return [];
        }
    }

    static async getJobsByStatus(status: JobStatus): Promise<Job[]> {
        if (isLocalMode) return MOCK_JOBS.filter(j => j.status === status);

        try {
            const q = query(collection(db, 'jobs'), where('status', '==', status));
            const qs = await getDocs(q);
            return qs.docs.map(d => this.mapDatabaseToJob({ id: d.id, ...d.data() }));
        } catch (error) {
            console.error('Error fetching jobs by status:', error);
            return [];
        }
    }

    static async getOpenJobs(): Promise<Job[]> {
        return this.getJobsByStatus(JobStatus.OPEN);
    }

    static async addJob(job: Job): Promise<Job | null> {
        const dbJob = {
            employer_id: job.employerId || null,
            demand_order_id: job.demandOrderId || null,
            title: job.title,
            category: job.category,
            location: job.location,
            salary: job.salaryRange,
            type: job.type,
            status: job.status,
            positions: job.positions,
            description: job.description,
            requirements: job.requirements,
            matched_candidate_ids: job.matchedCandidateIds,
            created_at: job.postedDate || new Date().toISOString(),
        };

        if (isLocalMode) {
            const newJob = this.mapDatabaseToJob({ id: `job_tmp_${Date.now()}`, ...dbJob });
            MOCK_JOBS.unshift(newJob);
            this._jobsCache = null;
            return newJob;
        }

        if (!OfflineSyncService.isAppOnline()) {
            OfflineSyncService.enqueue({ type: 'INSERT', table: 'jobs', payload: dbJob });
            return this.mapDatabaseToJob({ id: `job_tmp_${Date.now()}`, ...dbJob });
        }

        try {
            const newDocRef = doc(collection(db, 'jobs'));
            await setDoc(newDocRef, dbJob);
            
            const result = this.mapDatabaseToJob({ id: newDocRef.id, ...dbJob });

            const auditUserId = await AuditService.getCurrentUserId();
            AuditService.log('JOB_CREATED', {
                jobId: result.id,
                title: result.title,
                employerId: result.employerId
            }, auditUserId);

            this._jobsCache = null; 
            return result;
        } catch (error: any) {
            console.error('Error adding job:', error);
            if (error.message && error.message.includes('fetch')) {
                OfflineSyncService.enqueue({ type: 'INSERT', table: 'jobs', payload: dbJob });
                return this.mapDatabaseToJob({ id: `job_tmp_${Date.now()}`, ...dbJob });
            }
            return null;
        }
    }

    static async updateJob(updatedJob: Job): Promise<Job | null> {
        const dbUpdate = {
            title: updatedJob.title,
            category: updatedJob.category,
            location: updatedJob.location,
            salary: updatedJob.salaryRange,
            type: updatedJob.type,
            status: updatedJob.status,
            positions: updatedJob.positions,
            description: updatedJob.description,
            requirements: updatedJob.requirements,
            matched_candidate_ids: updatedJob.matchedCandidateIds,
            updated_at: new Date().toISOString(),
        };

        if (isLocalMode) {
            const index = MOCK_JOBS.findIndex(j => j.id === updatedJob.id);
            if (index !== -1) {
                MOCK_JOBS[index] = { ...this.mapDatabaseToJob({ id: updatedJob.id, ...dbUpdate }) };
            }
            this._jobsCache = null;
            return MOCK_JOBS[index] || null;
        }

        if (!OfflineSyncService.isAppOnline()) {
            OfflineSyncService.enqueue({ type: 'UPDATE', table: 'jobs', payload: { id: updatedJob.id, ...dbUpdate } });
            return this.mapDatabaseToJob({ id: updatedJob.id, ...dbUpdate });
        }

        try {
            const docRef = doc(db, 'jobs', updatedJob.id);
            await updateDoc(docRef, dbUpdate);

            const result = this.mapDatabaseToJob({ id: updatedJob.id, ...dbUpdate });

            const auditUserId = await AuditService.getCurrentUserId();
            AuditService.log('JOB_UPDATED', {
                jobId: result.id,
                title: result.title,
                status: result.status
            }, auditUserId);

            this._jobsCache = null;
            return result;
        } catch (error: any) {
            console.error('Error updating job:', error);
            if (error.message && error.message.includes('fetch')) {
                OfflineSyncService.enqueue({ type: 'UPDATE', table: 'jobs', payload: { id: updatedJob.id, ...dbUpdate } });
                return this.mapDatabaseToJob({ id: updatedJob.id, ...dbUpdate });
            }
            return null;
        }
    }

    static async deleteJob(id: string): Promise<boolean> {
        if (isLocalMode) {
            const index = MOCK_JOBS.findIndex(j => j.id === id);
            if (index !== -1) {
                MOCK_JOBS.splice(index, 1);
            }
            this._jobsCache = null;
            return true;
        }

        if (!OfflineSyncService.isAppOnline()) {
            OfflineSyncService.enqueue({ type: 'DELETE', table: 'jobs', payload: { id } });
            return true;
        }

        try {
            const docRef = doc(db, 'jobs', id);
            await deleteDoc(docRef);

            const auditUserId = await AuditService.getCurrentUserId();
            AuditService.log('JOB_DELETED', { jobId: id }, auditUserId);

            this._jobsCache = null;
            return true;
        } catch (error: any) {
            console.error('Error deleting job:', error);
            if (error.message && error.message.includes('fetch')) {
                OfflineSyncService.enqueue({ type: 'DELETE', table: 'jobs', payload: { id } });
                return true;
            }
            return false;
        }
    }

    private static mapDatabaseToJob(dbRecord: any): Job {
        return {
            id: dbRecord.id,
            title: dbRecord.title || '',
            company: 'Unknown',
            location: dbRecord.location || '',
            salaryRange: dbRecord.salary || '',
            type: (dbRecord.type as any) || 'Full-time',
            description: dbRecord.description || '',
            status: (dbRecord.status as JobStatus) || JobStatus.OPEN,
            postedDate: dbRecord.created_at,
            requirements: dbRecord.requirements || [],
            matchedCandidateIds: dbRecord.matched_candidate_ids || [],
            employerId: dbRecord.employer_id,
            demandOrderId: dbRecord.demand_order_id,
            category: dbRecord.category,
            positions: dbRecord.positions || 1,
            filledPositions: 0,
        };
    }
}
