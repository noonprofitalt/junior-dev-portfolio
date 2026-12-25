/**
 * Suhara Unified Storage Engine
 * 
 * Provides transparent dual-storage architecture:
 * 1. Cloudflare R2 (Primary High-Volume: 10 GB Free, Zero Egress Fees)
 * 2. Firebase Cloud Storage (Secondary Free Tier: 5 GB Free)
 * 3. Supabase Storage (Fallback / Legacy: 1 GB Free)
 * 
 * The dashboard and applicant forms never know the difference.
 * If one provider is unavailable or fails, it automatically falls back
 * to ensure applicants never lose their submissions.
 */

import { supabase } from './supabase';

export type StorageBucket = 'cvs' | 'passports';

export interface StorageProvider {
  name: string;
  isAvailable(): boolean;
  upload(bucket: StorageBucket, file: File): Promise<string>;
  getSecureUrl(bucket: StorageBucket, pathOrUrl: string): Promise<string>;
}

/**
 * 1. Cloudflare R2 Provider
 * Communicates with Cloudflare Worker deployed with R2 bindings.
 * Unlimited free egress bandwidth + 10 GB free storage.
 */
export class CloudflareR2StorageProvider implements StorageProvider {
  name = 'Cloudflare R2';
  private workerUrl: string;

  constructor() {
    this.workerUrl = (process.env.NEXT_PUBLIC_R2_WORKER_URL || '').trim().replace(/\/+$/, '');
  }

  isAvailable(): boolean {
    return Boolean(this.workerUrl && this.workerUrl.startsWith('http'));
  }

  async upload(bucket: StorageBucket, file: File): Promise<string> {
    if (!this.isAvailable()) {
      throw new Error('Cloudflare R2 worker URL is not configured.');
    }

    const rawExt = file.name.includes('.') ? file.name.split('.').pop() : 'pdf';
    const ext = (rawExt || 'pdf').replace(/[^a-zA-Z0-9]/g, '');
    const cleanBase = file.name.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 30);
    const fileName = `${Date.now()}_${cleanBase}.${ext}`;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('bucket', bucket);
    formData.append('fileName', fileName);

    const uploadEndpoint = `${this.workerUrl}/upload`;
    const response = await fetch(uploadEndpoint, {
      method: 'POST',
      body: formData,
      headers: {
        'Accept': 'application/json'
      }
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(`R2 upload failed (${response.status}): ${errText || response.statusText}`);
    }

    const result = await response.json();
    if (!result.url && !result.key) {
      throw new Error('R2 Worker returned invalid response format.');
    }

    return result.url || `${this.workerUrl}/file/${bucket}/${result.key || fileName}`;
  }

  async getSecureUrl(bucket: StorageBucket, pathOrUrl: string): Promise<string> {
    if (!pathOrUrl) return '';

    // If it's already a full HTTP/HTTPS URL
    if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
      return pathOrUrl;
    }

    // Otherwise format against worker URL
    if (this.isAvailable()) {
      let cleanKey = pathOrUrl.replace(/^\/+/, '');
      if (cleanKey.startsWith(`${bucket}/`)) {
        cleanKey = cleanKey.slice(bucket.length + 1);
      }
      return `${this.workerUrl}/file/${bucket}/${cleanKey}`;
    }

    return pathOrUrl;
  }
}

/**
 * 2. Firebase Cloud Storage Provider
 * Uses direct Google Cloud / Firebase Storage REST API.
 * Free tier provides 5 GB storage with no extra server needed.
 */
export class FirebaseStorageProvider implements StorageProvider {
  name = 'Firebase Storage';
  private bucket: string;
  private apiKey: string;

  constructor() {
    this.bucket = (process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || '').trim();
    this.apiKey = (process.env.NEXT_PUBLIC_FIREBASE_API_KEY || '').trim();
  }

  isAvailable(): boolean {
    const preference = (process.env.NEXT_PUBLIC_STORAGE_PROVIDER || 'auto').toLowerCase();
    // Only engage Firebase if explicitly selected in environment variables
    return Boolean(this.bucket && this.apiKey && preference === 'firebase');
  }

  async upload(bucket: StorageBucket, file: File): Promise<string> {
    if (!this.isAvailable()) {
      throw new Error('Firebase Storage is not configured.');
    }

    const rawExt = file.name.includes('.') ? file.name.split('.').pop() : 'pdf';
    const ext = (rawExt || 'pdf').replace(/[^a-zA-Z0-9]/g, '');
    const cleanBase = file.name.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 30);
    const fileName = `${Date.now()}_${cleanBase}.${ext}`;
    const objectPath = `${bucket}/${fileName}`;
    const encodedPath = encodeURIComponent(objectPath);

    const uploadUrl = `https://firebasestorage.googleapis.com/v0/b/${this.bucket}/o?uploadType=media&name=${encodedPath}&key=${this.apiKey}`;

    const response = await fetch(uploadUrl, {
      method: 'POST',
      headers: {
        'Content-Type': file.type || 'application/octet-stream'
      },
      body: file
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(`Firebase Storage upload failed (${response.status}): ${errText}`);
    }

    const data = await response.json();
    const token = data.downloadTokens;
    if (token) {
      return `https://firebasestorage.googleapis.com/v0/b/${this.bucket}/o/${encodedPath}?alt=media&token=${token}`;
    }

    return `https://firebasestorage.googleapis.com/v0/b/${this.bucket}/o/${encodedPath}?alt=media`;
  }

  async getSecureUrl(_bucket: StorageBucket, pathOrUrl: string): Promise<string> {
    if (!pathOrUrl) return '';
    return pathOrUrl;
  }
}

/**
 * 3. Supabase Storage Provider
 * Existing Supabase Storage engine (1 GB free limit).
 * Preserved for fallback and backward-compatibility with older uploads.
 */
export class SupabaseStorageProvider implements StorageProvider {
  name = 'Supabase Storage';

  isAvailable(): boolean {
    return Boolean(supabase && supabase.storage);
  }

  async upload(bucket: StorageBucket, file: File): Promise<string> {
    const rawExt = file.name.includes('.') ? file.name.split('.').pop() : 'pdf';
    const ext = (rawExt || 'pdf').replace(/[^a-zA-Z0-9]/g, '');
    const fileName = `${Date.now()}_${Math.random().toString(36).slice(2, 10)}.${ext}`;

    // Note: upsert must be false so anonymous applicant uploads match the INSERT RLS policy without requiring UPDATE privileges
    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false
      });

    if (uploadError) {
      throw uploadError;
    }

    const { data: publicData } = supabase.storage
      .from(bucket)
      .getPublicUrl(fileName);

    return publicData.publicUrl;
  }

  async getSecureUrl(bucket: StorageBucket, pathOrUrl: string): Promise<string> {
    if (!pathOrUrl) return '';

    // Direct public URLs can be returned immediately without roundtrips
    if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
      return pathOrUrl;
    }

    try {
      const fileName = pathOrUrl.replace(/^\/+/, '');
      const { data: pubData } = supabase.storage
        .from(bucket)
        .getPublicUrl(decodeURIComponent(fileName));

      if (pubData?.publicUrl) {
        return pubData.publicUrl;
      }
    } catch (err) {
      console.warn(`Supabase URL resolution notice for ${bucket}:`, err);
    }

    return pathOrUrl;
  }
}

/**
 * Main Unified Storage Manager
 * Coordinates uploads and document resolution transparently.
 */
class UnifiedStorageManager {
  private r2Provider = new CloudflareR2StorageProvider();
  private firebaseProvider = new FirebaseStorageProvider();
  private supabaseProvider = new SupabaseStorageProvider();

  /**
   * Determine preferred provider from environment or availability.
   * Options: 'r2' | 'firebase' | 'supabase' | 'auto'
   */
  public getActiveProviderName(): string {
    const preference = (process.env.NEXT_PUBLIC_STORAGE_PROVIDER || 'auto').toLowerCase();

    if (preference === 'r2' && this.r2Provider.isAvailable()) {
      return 'Cloudflare R2 (10 GB Free - Active)';
    }
    if (preference === 'firebase' && this.firebaseProvider.isAvailable()) {
      return 'Firebase Storage (5 GB Free - Active)';
    }
    if (preference === 'supabase') {
      return 'Supabase Storage (1 GB Free - Active)';
    }

    // Auto mode prioritization: R2 -> Firebase -> Supabase
    if (this.r2Provider.isAvailable()) {
      return 'Cloudflare R2 (10 GB Free - Active)';
    }
    if (this.firebaseProvider.isAvailable()) {
      return 'Firebase Storage (5 GB Free - Active)';
    }
    return 'Supabase Storage (1 GB Free - Fallback)';
  }

  /**
   * Upload file to the best available free storage provider.
   * If primary fails, tries secondary and fallback seamlessly.
   */
  async upload(bucket: StorageBucket, file: File): Promise<string> {
    const preference = (process.env.NEXT_PUBLIC_STORAGE_PROVIDER || 'auto').toLowerCase();

    // Strategy 1: Explicit R2 or Auto with R2 available
    if ((preference === 'r2' || preference === 'auto') && this.r2Provider.isAvailable()) {
      try {
        const url = await this.r2Provider.upload(bucket, file);
        return url;
      } catch (err) {
        console.warn('Cloudflare R2 upload attempt failed, trying fallback:', err);
      }
    }

    // Strategy 2: Firebase Storage (5 GB free)
    if ((preference === 'firebase' || preference === 'auto') && this.firebaseProvider.isAvailable()) {
      try {
        const url = await this.firebaseProvider.upload(bucket, file);
        return url;
      } catch (err) {
        console.warn('Firebase Storage upload attempt failed, trying fallback:', err);
      }
    }

    // Strategy 3: Supabase Storage fallback
    return await this.supabaseProvider.upload(bucket, file);
  }

  /**
   * Resolves a stored path or URL to an accessible document URL.
   * Auto-detects whether the document was stored in R2, Firebase, or Supabase.
   */
  async getSecureUrl(bucket: StorageBucket, pathOrUrl: string): Promise<string> {
    if (!pathOrUrl) return '';

    // If it's a Firebase Storage URL, return directly (it has token or is public)
    if (pathOrUrl.includes('firebasestorage.googleapis.com')) {
      return pathOrUrl;
    }

    // If it's a Cloudflare R2 Worker URL, return directly
    if (pathOrUrl.includes('workers.dev') || (this.r2Provider.isAvailable() && pathOrUrl.includes(process.env.NEXT_PUBLIC_R2_WORKER_URL || ''))) {
      return pathOrUrl;
    }

    // If it's a Supabase URL or raw filename, resolve via Supabase provider
    return await this.supabaseProvider.getSecureUrl(bucket, pathOrUrl);
  }
}

export const StorageManager = new UnifiedStorageManager();

