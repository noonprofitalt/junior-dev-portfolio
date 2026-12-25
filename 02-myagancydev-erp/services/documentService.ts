import { storage, isLocalMode } from './firebase';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { CandidateDocument, DocumentStatus, DocumentCategory, DocumentType } from '../types';
import { AuditService } from './auditService';

export class DocumentService {
    private static BUCKET_PATH = 'documents';

    /**
     * Uploads a file to Firebase Storage and returns the file metadata.
     * Use this before updating the Candidate profile with the new document record.
     */
    static async uploadDocument(
        file: File,
        candidateId: string,
        docType: DocumentType
    ): Promise<{ path: string; url: string; error?: any }> {
        if (isLocalMode) {
            console.log('[DocumentService] Local mode — skipping upload');
            return { path: '', url: '', error: 'Local mode — uploads disabled' };
        }

        try {
            // Generate a unique file path: documents/candidateId/docType_timestamp.ext
            const fileExt = file.name.split('.').pop();
            const fileName = `${docType}_${Date.now()}.${fileExt}`;
            const filePath = `${this.BUCKET_PATH}/${candidateId}/${fileName}`;

            const storageRef = ref(storage, filePath);
            await uploadBytes(storageRef, file, {
                contentType: file.type,
                cacheControl: 'public, max-age=3600'
            });

            // Get download URL
            const url = await getDownloadURL(storageRef);

            const auditUserId = await AuditService.getCurrentUserId();
            AuditService.log('DOCUMENT_UPLOADED', {
                candidateId,
                documentType: docType,
                fileName,
                path: filePath
            }, auditUserId);

            return { path: filePath, url };
        } catch (err) {
            console.error('Unexpected error during upload:', err);
            return { path: '', url: '', error: err };
        }
    }

    /**
     * Deletes a document from Firebase Storage.
     */
    static async deleteDocument(path: string): Promise<{ success: boolean; error?: any }> {
        if (isLocalMode) {
            return { success: false, error: 'Local mode — deletes disabled' };
        }

        try {
            const storageRef = ref(storage, path);
            await deleteObject(storageRef);

            const auditUserId = await AuditService.getCurrentUserId();
            AuditService.log('DOCUMENT_DELETED', { path }, auditUserId);

            return { success: true };
        } catch (err) {
            console.error('Unexpected error during delete:', err);
            return { success: false, error: err };
        }
    }
}
