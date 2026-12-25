import { CandidateSelection, SelectionStage } from '../types';
import { db, isLocalMode } from './firebase';
import { collection, doc, getDocs, getDoc, setDoc, updateDoc, deleteDoc, query, where } from 'firebase/firestore';
import { AuditService } from './auditService';

const COLLECTION = 'candidate_selections';

export class SelectionService {
    static async getAll(): Promise<CandidateSelection[]> {
        if (isLocalMode) return [];
        try {
            const snapshot = await getDocs(collection(db, COLLECTION));
            return snapshot.docs.map(d => this.mapRowToSelection({ id: d.id, ...d.data() }));
        } catch (error) {
            console.error('Error fetching selections:', error);
            return [];
        }
    }

    static async getById(id: string): Promise<CandidateSelection | undefined> {
        if (isLocalMode) return undefined;
        try {
            const docSnap = await getDoc(doc(db, COLLECTION, id));
            if (!docSnap.exists()) return undefined;
            return this.mapRowToSelection({ id: docSnap.id, ...docSnap.data() });
        } catch (error) {
            console.error('Error fetching selection:', error);
            return undefined;
        }
    }

    static async getByDemandOrderId(demandOrderId: string): Promise<CandidateSelection[]> {
        if (isLocalMode) return [];
        try {
            const q = query(collection(db, COLLECTION), where('demand_order_id', '==', demandOrderId));
            const snapshot = await getDocs(q);
            return snapshot.docs.map(d => this.mapRowToSelection({ id: d.id, ...d.data() }));
        } catch (error) {
            console.error('Error fetching selections by demand order:', error);
            return [];
        }
    }

    static async getByCandidateId(candidateId: string): Promise<CandidateSelection[]> {
        if (isLocalMode) return [];
        try {
            const q = query(collection(db, COLLECTION), where('candidate_id', '==', candidateId));
            const snapshot = await getDocs(q);
            return snapshot.docs.map(d => this.mapRowToSelection({ id: d.id, ...d.data() }));
        } catch (error) {
            console.error('Error fetching selections by candidate:', error);
            return [];
        }
    }

    static async getActiveByDemandOrderId(demandOrderId: string): Promise<CandidateSelection[]> {
        if (isLocalMode) return [];
        try {
            const q = query(
                collection(db, COLLECTION),
                where('demand_order_id', '==', demandOrderId)
            );
            const snapshot = await getDocs(q);
            // Filter out rejected on client-side (Firestore doesn't support != well in composite queries)
            return snapshot.docs
                .map(d => this.mapRowToSelection({ id: d.id, ...d.data() }))
                .filter(s => s.stage !== SelectionStage.REJECTED);
        } catch (error) {
            console.error('Error fetching active selections:', error);
            return [];
        }
    }

    static async add(selection: CandidateSelection): Promise<void> {
        if (isLocalMode) return;

        // Check for duplicates
        try {
            const q = query(
                collection(db, COLLECTION),
                where('candidate_id', '==', selection.candidateId),
                where('demand_order_id', '==', selection.demandOrderId)
            );
            const snapshot = await getDocs(q);
            if (!snapshot.empty) return; // Already exists

            const id = selection.id && !selection.id.startsWith('sel-') ? selection.id : crypto.randomUUID();
            const row = this.mapSelectionToRow(selection);

            await setDoc(doc(db, COLLECTION, id), row);

            const auditUserId = await AuditService.getCurrentUserId();
            AuditService.log('CANDIDATE_SELECTED_FOR_JOB', {
                candidateId: selection.candidateId,
                demandOrderId: selection.demandOrderId,
                stage: selection.stage
            }, auditUserId);
        } catch (error) {
            console.error('Error adding selection:', error);
        }
    }

    static async addBatch(newSelections: CandidateSelection[]): Promise<void> {
        if (isLocalMode) return;

        for (const sel of newSelections) {
            await this.add(sel);
        }
    }

    static async update(updated: CandidateSelection): Promise<void> {
        if (isLocalMode) return;
        try {
            const row = this.mapSelectionToRow(updated);
            await updateDoc(doc(db, COLLECTION, updated.id), row);

            const auditUserId = await AuditService.getCurrentUserId();
            AuditService.log('SELECTION_UPDATED', {
                selectionId: updated.id,
                stage: updated.stage
            }, auditUserId);
        } catch (error) {
            console.error('Error updating selection:', error);
        }
    }

    static async advanceStage(selectionId: string, toStage: SelectionStage): Promise<CandidateSelection | null> {
        if (isLocalMode) return null;
        try {
            await updateDoc(doc(db, COLLECTION, selectionId), {
                stage: toStage,
                updated_at: new Date().toISOString()
            });

            const auditUserId = await AuditService.getCurrentUserId();
            AuditService.log('SELECTION_STAGE_ADVANCED', {
                selectionId,
                newStage: toStage
            }, auditUserId);

            // Re-fetch the updated document
            const docSnap = await getDoc(doc(db, COLLECTION, selectionId));
            if (!docSnap.exists()) return null;
            return this.mapRowToSelection({ id: docSnap.id, ...docSnap.data() });
        } catch (error) {
            console.error('Error advancing stage:', error);
            return null;
        }
    }

    static async rejectCandidate(selectionId: string, reason: string): Promise<void> {
        if (isLocalMode) return;
        try {
            await updateDoc(doc(db, COLLECTION, selectionId), {
                stage: SelectionStage.REJECTED,
                rejection_reason: reason,
                updated_at: new Date().toISOString()
            });

            const auditUserId = await AuditService.getCurrentUserId();
            AuditService.log('SELECTION_REJECTED', {
                selectionId,
                reason
            }, auditUserId);
        } catch (error) {
            console.error('Error rejecting candidate:', error);
        }
    }

    static async delete(id: string): Promise<void> {
        if (isLocalMode) return;
        try {
            await deleteDoc(doc(db, COLLECTION, id));

            const auditUserId = await AuditService.getCurrentUserId();
            AuditService.log('SELECTION_DELETED', {
                selectionId: id
            }, auditUserId);
        } catch (error) {
            console.error('Error deleting selection:', error);
        }
    }

    static getStageOrder(): SelectionStage[] {
        return [
            SelectionStage.MATCHED,
            SelectionStage.CV_SUBMITTED,
            SelectionStage.SHORTLISTED,
            SelectionStage.INTERVIEW_SCHEDULED,
            SelectionStage.INTERVIEWED,
            SelectionStage.SELECTED,
            SelectionStage.OFFER_ISSUED,
            SelectionStage.OFFER_ACCEPTED,
        ];
    }

    static async getStageCounts(demandOrderId: string): Promise<Record<SelectionStage, number>> {
        const counts: Record<string, number> = {};
        for (const stage of Object.values(SelectionStage)) {
            counts[stage] = 0;
        }

        if (isLocalMode) return counts as Record<SelectionStage, number>;

        try {
            const q = query(collection(db, COLLECTION), where('demand_order_id', '==', demandOrderId));
            const snapshot = await getDocs(q);

            for (const docSnap of snapshot.docs) {
                const stage = docSnap.data().stage;
                counts[stage] = (counts[stage] || 0) + 1;
            }
        } catch (error) {
            console.error('Error fetching stage counts:', error);
        }

        return counts as Record<SelectionStage, number>;
    }

    private static mapRowToSelection(row: any): CandidateSelection {
        return {
            id: row.id,
            demandOrderId: row.demand_order_id,
            candidateId: row.candidate_id,
            candidateName: row.candidate_name || row.candidate?.name || 'Unknown',
            stage: row.stage as SelectionStage,
            interviewDate: row.interview_date,
            interviewType: row.interview_type,
            interviewNotes: row.interview_notes,
            employerFeedback: row.employer_feedback,
            offerSalary: row.offer_salary,
            offerDate: row.offer_date,
            rejectionReason: row.rejection_reason,
            matchScore: row.match_score,
            createdAt: row.created_at,
            updatedAt: row.updated_at
        };
    }

    private static mapSelectionToRow(selection: CandidateSelection): any {
        return {
            demand_order_id: selection.demandOrderId,
            candidate_id: selection.candidateId,
            candidate_name: selection.candidateName,
            stage: selection.stage,
            interview_date: selection.interviewDate || null,
            interview_type: selection.interviewType || null,
            interview_notes: selection.interviewNotes || null,
            employer_feedback: selection.employerFeedback || null,
            offer_salary: selection.offerSalary || null,
            offer_date: selection.offerDate || null,
            rejection_reason: selection.rejectionReason || null,
            match_score: selection.matchScore || null,
            updated_at: new Date().toISOString()
        };
    }
}
