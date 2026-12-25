import {
    FinanceTransaction, TransactionType, TransactionCategory,
    Invoice, InvoiceStatus, Candidate, WorkflowStage, Employer
} from '../types';
import { db, isLocalMode } from './firebase';
import { collection, doc, getDocs, getDoc, setDoc, updateDoc, deleteDoc, query, orderBy, getCountFromServer } from 'firebase/firestore';
import { AuditService } from './auditService';

const TX_COLLECTION = 'finance_transactions';
const INV_COLLECTION = 'invoices';

export class FinanceService {

    // --- TRANSACTIONS ---

    static async getTransactions(): Promise<FinanceTransaction[]> {
        if (isLocalMode) return [];
        try {
            const q = query(collection(db, TX_COLLECTION), orderBy('timestamp', 'desc'));
            const snapshot = await getDocs(q);

            return snapshot.docs.map((d) => {
                const row = d.data();
                return {
                    id: d.id,
                    candidateId: row.candidate_id || 'system',
                    employerId: row.employer_id || 'system',
                    type: row.type as TransactionType,
                    category: row.category as TransactionCategory,
                    amount: parseFloat(row.amount),
                    status: row.status as any,
                    timestamp: row.timestamp,
                    description: row.description,
                    referenceId: row.reference_id
                };
            });
        } catch (error) {
            console.error('Error fetching transactions:', error);
            return [];
        }
    }

    static async addTransaction(tx: Omit<FinanceTransaction, 'id' | 'timestamp' | 'status'>): Promise<FinanceTransaction | null> {
        if (isLocalMode) return null;
        const id = `tx-${Date.now()}`;

        const newTx = {
            candidate_id: tx.candidateId === 'system' ? null : tx.candidateId,
            employer_id: tx.employerId === 'system' ? null : tx.employerId,
            type: tx.type,
            category: tx.category,
            amount: tx.amount,
            status: 'Completed',
            timestamp: new Date().toISOString(),
            description: tx.description
        };

        try {
            await setDoc(doc(db, TX_COLLECTION, id), newTx);

            const result: FinanceTransaction = {
                id,
                candidateId: tx.candidateId || 'system',
                employerId: tx.employerId || 'system',
                type: tx.type,
                category: tx.category,
                amount: tx.amount,
                status: 'Completed' as any,
                timestamp: newTx.timestamp,
                description: tx.description,
                referenceId: undefined
            };

            const auditUserId = await AuditService.getCurrentUserId();
            AuditService.log('FINANCE_TRANSACTION_CREATED', {
                transactionId: result.id,
                type: result.type,
                amount: result.amount,
                candidateId: result.candidateId,
                employerId: result.employerId
            }, auditUserId);

            return result;
        } catch (error) {
            console.error('Error adding transaction:', error);
            return null;
        }
    }

    static async updateTransaction(id: string, updates: Partial<FinanceTransaction>): Promise<boolean> {
        if (isLocalMode) return false;
        const dbUpdates: any = {};
        if (updates.type) dbUpdates.type = updates.type;
        if (updates.category) dbUpdates.category = updates.category;
        if (updates.amount !== undefined) dbUpdates.amount = updates.amount;
        if (updates.description) dbUpdates.description = updates.description;
        if (updates.candidateId) dbUpdates.candidate_id = updates.candidateId === 'system' ? null : updates.candidateId;
        if (updates.employerId) dbUpdates.employer_id = updates.employerId === 'system' ? null : updates.employerId;

        try {
            await updateDoc(doc(db, TX_COLLECTION, id), dbUpdates);

            const auditUserId = await AuditService.getCurrentUserId();
            AuditService.log('FINANCE_TRANSACTION_UPDATED', { transactionId: id, updates: dbUpdates }, auditUserId);
            return true;
        } catch (error) {
            console.error('Error updating transaction:', error);
            return false;
        }
    }

    static async deleteTransaction(id: string): Promise<boolean> {
        if (isLocalMode) return false;
        try {
            await deleteDoc(doc(db, TX_COLLECTION, id));

            const auditUserId = await AuditService.getCurrentUserId();
            AuditService.log('FINANCE_TRANSACTION_DELETED', { transactionId: id }, auditUserId);
            return true;
        } catch (error) {
            console.error('Error deleting transaction:', error);
            return false;
        }
    }

    // --- INVOICES ---

    static async getInvoices(): Promise<Invoice[]> {
        if (isLocalMode) return [];
        try {
            const q = query(collection(db, INV_COLLECTION), orderBy('issued_date', 'desc'));
            const snapshot = await getDocs(q);

            return snapshot.docs.map((d) => {
                const row = d.data();
                return {
                    id: d.id,
                    employerId: row.employer_id,
                    candidateId: row.candidate_id,
                    amount: parseFloat(row.amount),
                    issuedDate: row.issued_date,
                    dueDate: row.due_date,
                    status: row.status as InvoiceStatus,
                    items: row.items,
                    billingAddress: row.billing_address
                };
            });
        } catch (error) {
            console.error('Error fetching invoices:', error);
            return [];
        }
    }

    static async generateInvoice(candidate: Candidate, employer: Employer): Promise<Invoice | null> {
        if (isLocalMode) return null;
        try {
            // Generate ID
            const year = new Date().getFullYear();
            const countSnap = await getCountFromServer(collection(db, INV_COLLECTION));
            const nextNum = countSnap.data().count + 101;
            const invId = `INV-${year}-${nextNum}`;

            const amount = employer.commissionPerHire || 450;

            const newInv = {
                employer_id: employer.id,
                candidate_id: candidate.id,
                amount,
                issued_date: new Date().toISOString(),
                due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
                status: InvoiceStatus.DRAFT,
                items: [
                    { description: `Recruitment Commission - ${candidate.role}`, amount }
                ],
                billing_address: `${employer.companyName}, ${employer.country}`
            };

            await setDoc(doc(db, INV_COLLECTION, invId), newInv);

            const result: Invoice = {
                id: invId,
                employerId: employer.id,
                candidateId: candidate.id,
                amount,
                issuedDate: newInv.issued_date,
                dueDate: newInv.due_date,
                status: InvoiceStatus.DRAFT,
                items: newInv.items,
                billingAddress: newInv.billing_address
            };

            const auditUserId = await AuditService.getCurrentUserId();
            AuditService.log('INVOICE_GENERATED', {
                invoiceId: result.id,
                amount: result.amount,
                candidateId: result.candidateId,
                employerId: result.employerId
            }, auditUserId);

            return result;
        } catch (error) {
            console.error('Error generating invoice:', error);
            return null;
        }
    }

    static async updateInvoice(id: string, updates: Partial<Invoice>): Promise<boolean> {
        if (isLocalMode) return false;
        const dbUpdates: any = {};
        if (updates.status) dbUpdates.status = updates.status;
        if (updates.amount !== undefined) dbUpdates.amount = updates.amount;
        if (updates.dueDate) dbUpdates.due_date = updates.dueDate;
        if (updates.billingAddress) dbUpdates.billing_address = updates.billingAddress;

        try {
            await updateDoc(doc(db, INV_COLLECTION, id), dbUpdates);

            const auditUserId = await AuditService.getCurrentUserId();
            AuditService.log('INVOICE_UPDATED', { invoiceId: id, updates: dbUpdates }, auditUserId);
            return true;
        } catch (error) {
            console.error('Error updating invoice:', error);
            return false;
        }
    }

    static async deleteInvoice(id: string): Promise<boolean> {
        if (isLocalMode) return false;
        try {
            await deleteDoc(doc(db, INV_COLLECTION, id));

            const auditUserId = await AuditService.getCurrentUserId();
            AuditService.log('INVOICE_DELETED', { invoiceId: id }, auditUserId);
            return true;
        } catch (error) {
            console.error('Error deleting invoice:', error);
            return false;
        }
    }

    // --- CALCULATIONS (Stateless) ---

    static getProjectedRevenue(candidates: Candidate[], employers: Employer[] = []): number {
        const HIGH_PROBABILITY_STAGES = [
            WorkflowStage.VISA_RECEIVED,
            WorkflowStage.SLBFE_REGISTRATION,
            WorkflowStage.TICKET_ISSUED
        ];

        return candidates.reduce((total, candidate) => {
            if (!candidate) return total;
            if (!HIGH_PROBABILITY_STAGES.includes(candidate.stage)) return total;

            const employer = employers.find(e => e.id === candidate.jobId || (candidate as Candidate & { employerId?: string }).employerId);
            const commission = employer?.commissionPerHire || 450;

            return total + commission;
        }, 0);
    }

    static calculateTotalActualRevenue(transactions: FinanceTransaction[]): number {
        return transactions
            .filter(tx => tx && tx.type === TransactionType.REVENUE && tx.status === 'Completed' && typeof tx.amount === 'number')
            .reduce((sum, tx) => sum + (tx.amount || 0), 0);
    }

    static calculateTotalExpenses(transactions: FinanceTransaction[]): number {
        return transactions
            .filter(tx => tx && tx.type === TransactionType.EXPENSE && tx.status === 'Completed' && typeof tx.amount === 'number')
            .reduce((sum, tx) => sum + (tx.amount || 0), 0);
    }

    static calculateNetProfit(revenue: number, expenses: number): number {
        return revenue - expenses;
    }
}
