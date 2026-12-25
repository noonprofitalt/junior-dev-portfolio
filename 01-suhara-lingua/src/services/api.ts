import { supabase } from '../lib/supabase';
import type { LeadSubmission, WhatsAppTemplate, Job, EmployerInquiry } from '../lib/supabase';
import type { CandidateRecord } from '../types/assessment';
import { clearAdminSession, getStoredAdminSession, PERMISSIONS } from '../utils/permissions';
import { StorageManager } from '../lib/storage';

export const LeadService = {
  async fetchLeads(): Promise<LeadSubmission[]> {
    const allLeads: LeadSubmission[] = [];

    // 1. Fetch real assessment candidates from Langly API (/api/candidates)
    try {
      const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
      let res = await fetch(`${baseUrl}/api/candidates`, { cache: 'no-store' });

      // Silently upgrade pre-cookie sessions holding a valid Supabase token, or clear stale client sessions
      if (res.status === 401 && typeof window !== 'undefined') {
        const { data: sessData } = await supabase.auth.getSession().catch(() => ({ data: { session: null } }));
        const accessToken = sessData?.session?.access_token;
        if (accessToken) {
          const syncRes = await fetch(`${baseUrl}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ supabaseAccessToken: accessToken }),
          });
          if (syncRes.ok) {
            res = await fetch(`${baseUrl}/api/candidates`, { cache: 'no-store' });
          }
        }
        if (res.status === 401) {
          clearAdminSession();
          if (window.location.pathname !== '/login') {
            window.location.reload();
          }
          return [];
        }
      }

      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.candidates)) {
          for (const c of json.candidates) {
            const names = (c.fullName || '').trim().split(' ');
            const fName = names[0] || 'Candidate';
            const lName = names.slice(1).join(' ') || '';
            const isCompleted = c.status === 'COMPLETED' || (!!c.attempt && c.status !== 'RETEST' && c.status !== 'REJECTED');
            let mappedStatus = 'Pending';
            const rawStatus = (c.status || '').toUpperCase();
            if (rawStatus === 'RETEST') mappedStatus = 'Retest';
            else if (rawStatus === 'IN_PROGRESS') mappedStatus = 'In Progress';
            else if (rawStatus === 'FLAGGED') mappedStatus = 'Flagged';
            else if (rawStatus === 'SHORTLISTED' || rawStatus === 'CLIENT-READY' || rawStatus === 'CLIENTREADY') mappedStatus = 'Client-Ready';
            else if (rawStatus === 'REJECTED') mappedStatus = 'Rejected';
            else if (rawStatus === 'COMPLETED') mappedStatus = 'Completed';
            else if (rawStatus === 'PENDING') mappedStatus = 'Pending';
            else if (c.status) mappedStatus = c.status;
            else if (c.attempt) mappedStatus = 'Completed';

            allLeads.push({
              id: c.token || c.id,
              first_name: fName,
              last_name: lName,
              gender: 'Male',
              phone: c.phone || '',
              whatsapp: c.phone || '',
              email: null,
              age: null,
              address: null,
              education: 'High School / Vocational',
              cv_path: null,
              passport_path: null,
              city: c.branchName || 'Kurunegala Head Office',
              district: c.branchName || 'Kurunegala',
              job_category: c.targetRole || c.testTrack || 'General Workplace English',
              status: mappedStatus,
              has_passport: true,
              has_experience: isCompleted,
              traffic_source: c.branchName || 'Direct Portal',
              created_at: c.createdAt || new Date().toISOString(),
              updated_at: c.updatedAt || c.createdAt || new Date().toISOString(),
              admin_notes: c.staffNotes || (c.attempt ? `CEFR ${c.attempt.cefrLevel} (${c.attempt.scorePercentage}%). ${c.attempt.workplaceReadiness || ''}` : ''),
              
              // Rich assessment attributes
              token: c.token,
              scorePercentage: c.attempt?.scorePercentage,
              cefrLevel: c.attempt?.cefrLevel,
              tabSwitchCount: c.attempt?.tabSwitchCount || 0,
              timeSpentSeconds: c.attempt?.timeSpentSeconds || 0,
              testTrack: c.testTrack,
              isPractice: Boolean(c.isPractice),
              spokenAudio: c.attempt?.spokenAudio,
              candidateRecord: c
            });
          }
        }
      }
    } catch (apiErr) {
      console.warn('Notice: /api/candidates fetch error:', apiErr);
    }

    // 2. Fetch from Supabase lead_submissions only if needed (non-blocking fast timeout)
    if (allLeads.length === 0) {
      try {
        const fetchPromise = supabase
          .from('lead_submissions')
          .select('*')
          .order('created_at', { ascending: false });

        const res = await Promise.race([
          fetchPromise,
          new Promise<{ data: LeadSubmission[] | null; error: unknown }>((resolve) =>
            setTimeout(() => resolve({ data: null, error: null }), 600)
          )
        ]);

        if (res?.data && res.data.length > 0) {
          for (const sub of res.data) {
            if (!allLeads.some(l => String(l.id) === String(sub.id) || (sub.phone && l.phone === sub.phone))) {
              allLeads.push(sub as LeadSubmission);
            }
          }
        }
      } catch (err) {
        console.warn('Notice: Supabase lead query exception:', err);
      }
    }

    // 3. Deduplicate candidates by token or normalized name, prioritizing completed tests
    const deduplicatedMap = new Map<string, LeadSubmission>();
    for (const lead of allLeads) {
      const normalizedName = `${(lead.first_name || '').toLowerCase()}_${(lead.last_name || '').toLowerCase()}`.trim();
      const dedupKey = lead.token ? `token_${lead.token}` : (normalizedName || `id_${lead.id}`);
      
      if (!deduplicatedMap.has(dedupKey)) {
        deduplicatedMap.set(dedupKey, lead);
      } else {
        const existing = deduplicatedMap.get(dedupKey)!;
        // Prioritize COMPLETED record or record with spoken audio / score
        if (lead.status === 'Completed' || lead.spokenAudio || (lead.scorePercentage !== undefined && lead.scorePercentage > 0)) {
          deduplicatedMap.set(dedupKey, lead);
        }
      }
    }

    return Array.from(deduplicatedMap.values());
  },

  async submitLead(payload: Partial<LeadSubmission>): Promise<LeadSubmission> {
    const sanitizedPayload = {
      gender: payload.gender || 'Male',
      status: payload.status || 'New',
      has_passport: !!payload.has_passport,
      has_experience: !!payload.has_experience,
      traffic_source: payload.traffic_source || 'Direct',
      ...payload
    };

    try {
      const { data: rpcRes, error: rpcErr } = await supabase.rpc('submit_lead_application', {
        payload: sanitizedPayload
      });

      if (!rpcErr && rpcRes && rpcRes.success) {
        return { id: rpcRes.id, ...sanitizedPayload } as LeadSubmission;
      }
      if (rpcErr) {
        console.warn('submit_lead_application RPC error, falling back:', rpcErr);
      }
    } catch (e) {
      console.warn('RPC submission error:', e);
    }

    const { data, error } = await supabase
      .from('lead_submissions')
      .insert([sanitizedPayload])
      .select('id')
      .single();

    if (error) {
      console.error('Error submitting lead to Supabase:', error);
      throw error;
    }
    const insertedId = data?.id;
    return { ...sanitizedPayload, id: insertedId } as LeadSubmission;
  },

  async trackApplication(queryRef: string) {
    try {
      const { data, error } = await supabase.rpc('track_lead_application', {
        query_ref: queryRef
      });
      if (error) throw error;
      return data as {
        found: boolean;
        id?: number;
        status?: string;
        created_at?: string;
        error?: string;
      };
    } catch (err) {
      console.warn('trackApplication error:', err);
      throw err;
    }
  },

  async getLeadById(id: string | number): Promise<LeadSubmission | null> {
    try {
      const { data, error } = await supabase
        .from('lead_submissions')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (!error && data) {
        return data as LeadSubmission;
      }
      return null;
    } catch (err) {
      console.warn('getLeadById error:', err);
      return null;
    }
  },

  async updateLead(id: string | number, payload: Partial<LeadSubmission>): Promise<LeadSubmission> {
    const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
    
    // 1. Update Neon PostgreSQL via /api/candidates/[id]
    const patchBody: Record<string, unknown> = {};
    if (payload.first_name !== undefined || payload.last_name !== undefined) {
      patchBody.fullName = `${payload.first_name || ''} ${payload.last_name || ''}`.trim();
      patchBody.first_name = payload.first_name;
      patchBody.last_name = payload.last_name;
    }
    if (payload.phone !== undefined) {
      patchBody.phone = payload.phone;
    }
    if (payload.job_category !== undefined) {
      patchBody.targetRole = payload.job_category;
      patchBody.job_category = payload.job_category;
    }
    if (payload.admin_notes !== undefined) {
      patchBody.staffNotes = payload.admin_notes;
      patchBody.admin_notes = payload.admin_notes;
    }
    if (payload.status !== undefined) {
      let candidateStatus = 'PENDING';
      const norm = (payload.status || '').toUpperCase();
      if (norm === 'COMPLETED' || norm === 'INTERVIEWED') candidateStatus = 'COMPLETED';
      else if (norm === 'SHORTLISTED' || norm === 'CLIENT-READY' || norm === 'CLIENTREADY') candidateStatus = 'SHORTLISTED';
      else if (norm === 'REJECTED') candidateStatus = 'REJECTED';
      else if (norm === 'RETEST' || norm === 'REQUIRES RE-TEST' || norm === 'REQUIRES RETEST') candidateStatus = 'RETEST';
      else if (norm === 'FLAGGED') candidateStatus = 'FLAGGED';
      else if (norm === 'PENDING' || norm === 'NEW') candidateStatus = 'PENDING';
      else candidateStatus = payload.status;
      patchBody.status = candidateStatus;
    }

    let updatedCandRecord: CandidateRecord | null = null;
    try {
      const res = await fetch(`${baseUrl}/api/candidates/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patchBody)
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.candidate) {
          updatedCandRecord = json.candidate;
        }
      }
    } catch (e) {
      console.warn('API updateLead candidate fetch error:', e);
    }

    // 2. Also update Supabase if present (non-blocking)
    let supabaseData: Record<string, unknown> | null = null;
    try {
      const { data } = await supabase
        .from('lead_submissions')
        .update({ ...payload, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .maybeSingle();
      supabaseData = data;
    } catch {
      // ignore
    }

    AuditService.logAction('update_candidate', { id, updated_fields: Object.keys(payload), status: payload.status });

    const fName = payload.first_name || (updatedCandRecord?.fullName ? updatedCandRecord.fullName.split(' ')[0] : 'Candidate');
    const lName = payload.last_name || (updatedCandRecord?.fullName ? updatedCandRecord.fullName.split(' ').slice(1).join(' ') : '');

    return {
      ...(supabaseData || {}),
      ...payload,
      id,
      first_name: fName,
      last_name: lName,
      phone: payload.phone || updatedCandRecord?.phone || '',
      whatsapp: payload.whatsapp || payload.phone || updatedCandRecord?.phone || '',
      job_category: payload.job_category || updatedCandRecord?.targetRole || 'General Workplace English',
      status: payload.status || (String(updatedCandRecord?.status) === 'COMPLETED' ? 'Completed' : String(updatedCandRecord?.status) === 'RETEST' ? 'Retest' : String(updatedCandRecord?.status) === 'FLAGGED' ? 'Flagged' : updatedCandRecord?.status || 'Pending'),
      admin_notes: payload.admin_notes || updatedCandRecord?.staffNotes || '',
      candidateRecord: updatedCandRecord || undefined
    } as LeadSubmission;
  },

  async updateStatus(id: string | number, status: string) {
    // 1. Update Neon PostgreSQL via Langly candidates API
    try {
      const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
      let candidateStatus = 'PENDING';
      const norm = (status || '').toUpperCase();
      if (norm === 'COMPLETED' || norm === 'INTERVIEWED') candidateStatus = 'COMPLETED';
      else if (norm === 'SHORTLISTED' || norm === 'CLIENT-READY' || norm === 'CLIENTREADY') candidateStatus = 'SHORTLISTED';
      else if (norm === 'REJECTED') candidateStatus = 'REJECTED';
      else if (norm === 'RETEST' || norm === 'REQUIRES RE-TEST' || norm === 'REQUIRES RETEST') candidateStatus = 'RETEST';
      else if (norm === 'FLAGGED') candidateStatus = 'FLAGGED';
      else if (norm === 'PENDING' || norm === 'NEW') candidateStatus = 'PENDING';
      else candidateStatus = status;

      const res = await fetch(`${baseUrl}/api/candidates/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: candidateStatus })
      });
      if (!res.ok) {
        console.warn('API updateStatus candidate error:', res.status, res.statusText);
      }
    } catch (e) {
      console.warn('API updateStatus candidate notice:', e);
    }

    // 2. Update Supabase
    try {
      await supabase
        .from('lead_submissions')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', id);
    } catch {
      // ignore
    }
  },

  async updateBulkStatus(ids: (string | number)[], status: string) {
    for (const id of ids) {
      await this.updateStatus(id, status);
    }
  },

  async deleteLead(id: string | number) {
    const session = getStoredAdminSession();
    if (!session || !PERMISSIONS.canDeleteCandidate(session.role)) {
      throw new Error('Unauthorized: Only administrators have permission to delete candidate applications.');
    }

    // 1. Delete from Neon PostgreSQL
    try {
      const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
      await fetch(`${baseUrl}/api/candidates/${id}`, {
        method: 'DELETE'
      });
    } catch (e) {
      console.warn('API delete candidate notice:', e);
    }

    // 2. Delete from Supabase
    try {
      await supabase
        .from('lead_submissions')
        .delete()
        .eq('id', id);
    } catch {
      // ignore
    }
  },

  async deleteBulkLeads(ids: (string | number)[]) {
    const session = getStoredAdminSession();
    if (!session || !PERMISSIONS.canBulkDeleteCandidates(session.role)) {
      throw new Error('Unauthorized: Only administrators have permission to delete candidate applications.');
    }

    for (const id of ids) {
      try {
        await this.deleteLead(id);
      } catch {
        // continue
      }
    }
  },

  async saveNotes(id: string | number, notes: string) {
    const { error } = await supabase
      .from('lead_submissions')
      .update({ admin_notes: notes, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) {
      console.error('Error saving admin notes:', error);
      throw error;
    }
  },

  async trackView(id: string | number, updateData: Partial<LeadSubmission>) {
    const { error } = await supabase
      .from('lead_submissions')
      .update({
        ...updateData,
        updated_at: new Date().toISOString()
      })
      .eq('id', id);

    if (error) {
      console.error('Error tracking lead view:', error);
    }
  },

  async scheduleInterview(id: string | number, date: string, status: LeadSubmission['interview_status'] = 'Scheduled') {
    const { error } = await supabase
      .from('lead_submissions')
      .update({
        interview_date: date,
        interview_status: status,
        updated_at: new Date().toISOString()
      })
      .eq('id', id);

    if (error) {
      console.error('Error scheduling interview:', error);
      throw error;
    }
  },

  async uploadFile(bucket: 'cvs' | 'passports', file: File): Promise<string> {
    return await StorageManager.upload(bucket, file);
  },

  async getSecureDocumentUrl(bucket: 'cvs' | 'passports', pathOrUrl: string): Promise<string> {
    return await StorageManager.getSecureUrl(bucket, pathOrUrl);
  }
};

export const StorageService = {
  getActiveProviderName(): string {
    return StorageManager.getActiveProviderName();
  },
  async uploadFile(bucket: 'cvs' | 'passports', file: File): Promise<string> {
    return await StorageManager.upload(bucket, file);
  },
  async getSecureDocumentUrl(bucket: 'cvs' | 'passports', pathOrUrl: string): Promise<string> {
    return await StorageManager.getSecureUrl(bucket, pathOrUrl);
  }
};

export const JobService = {
  async fetchAllJobs(): Promise<Job[]> {
    const { data, error } = await supabase
      .from('jobs')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching jobs:', error);
      return [];
    }
    return (data || []) as Job[];
  },

  async fetchPublishedJobs(): Promise<Job[]> {
    const { data, error } = await supabase
      .from('jobs')
      .select('*')
      .eq('status', 'Published')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching published jobs:', error);
      return [];
    }
    return (data || []) as Job[];
  },

  async createJob(job: Partial<Job>): Promise<Job> {
    const session = getStoredAdminSession();
    if (!session || !PERMISSIONS.canCreateJob(session.role)) {
      throw new Error('Unauthorized: Only administrators have permission to create job vacancies.');
    }

    const formatArray = (val: unknown): string[] => {
      if (Array.isArray(val)) return val;
      if (typeof val === 'string' && val.trim()) {
        return val.split('\n').map(s => s.trim()).filter(Boolean);
      }
      return [];
    };

    const payload: Record<string, unknown> = {
      ...job,
      requirements: formatArray(job.requirements),
      benefits: formatArray(job.benefits),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    const { data, error } = await supabase
      .from('jobs')
      .insert([payload])
      .select()
      .single();

    if (error) {
      console.error('Error creating job:', error);
      throw error;
    }
    return data as Job;
  },

  async updateJob(id: string | number, updates: Partial<Job>): Promise<Job> {
    const session = getStoredAdminSession();
    if (!session || !PERMISSIONS.canEditJob(session.role)) {
      throw new Error('Unauthorized: Only administrators have permission to edit job vacancies.');
    }

    const formatArray = (val: unknown): string[] => {
      if (Array.isArray(val)) return val;
      if (typeof val === 'string' && val.trim()) {
        return val.split('\n').map(s => s.trim()).filter(Boolean);
      }
      return [];
    };

    const payload: Record<string, unknown> = {
      ...updates,
      updated_at: new Date().toISOString()
    };
    if (updates.requirements !== undefined) {
      payload.requirements = formatArray(updates.requirements);
    }
    if (updates.benefits !== undefined) {
      payload.benefits = formatArray(updates.benefits);
    }

    const { data, error } = await supabase
      .from('jobs')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating job:', error);
      throw error;
    }
    return data as Job;
  },

  async deleteJob(id: string | number) {
    const session = getStoredAdminSession();
    if (!session || !PERMISSIONS.canDeleteJob(session.role)) {
      throw new Error('Unauthorized: Only administrators have permission to delete job vacancies.');
    }

    const { error } = await supabase
      .from('jobs')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting job:', error);
      throw error;
    }
  },

  async toggleStatus(id: string | number, currentStatus: string) {
    const session = getStoredAdminSession();
    if (!session || !PERMISSIONS.canToggleJobStatus(session.role)) {
      throw new Error('Unauthorized: Only administrators have permission to alter job publishing status.');
    }
    const nextStatus = currentStatus === 'Published' ? 'Draft' : 'Published';
    await this.updateJob(id, { status: nextStatus as Job['status'] });
    return nextStatus;
  }
};

const DEFAULT_WHATSAPP_TEMPLATES: WhatsAppTemplate[] = [
  {
    id: 'tpl-invite',
    title: 'Assessment Invite (English)',
    category: 'Invite',
    message: 'Hello {first_name}, your English Proficiency & CEFR Assessment link for Suhara Foreign Employment Agency (License L.L. 2185) is ready:\n\n{test_link}\n\nPosition: {role}\nPlease complete in a quiet room with good internet.',
    created_at: new Date().toISOString(),
    language: 'en'
  },
  {
    id: 'tpl-retest',
    title: 'Requires Re-test Directive',
    category: 'Retest',
    message: 'Hello {first_name}, your assessment link for Suhara Foreign Employment Agency (License L.L. 2185) has been refreshed. Please use this link to retake your evaluation:\n\n{test_link}\n\nPlease ensure you do not switch browser tabs during the test.',
    created_at: new Date().toISOString(),
    language: 'en'
  },
  {
    id: 'tpl-passed',
    title: 'European Client-Ready Notification',
    category: 'Status',
    message: 'Congratulations {first_name}! Your CEFR score has met European employment requirements for {target_country}. Our Kurunegala office will contact you for dossier processing.',
    created_at: new Date().toISOString(),
    language: 'en'
  }
];

export const TemplateService = {
  async fetchTemplates(): Promise<WhatsAppTemplate[]> {
    // Return pre-configured agency templates instantly (0ms delay)
    try {
      const fetchPromise = supabase
        .from('whatsapp_templates')
        .select('*')
        .order('created_at', { ascending: false });

      // Non-blocking timeout: if Supabase takes > 800ms, fall back immediately to defaults
      const res = await Promise.race([
        fetchPromise,
        new Promise<{ data: Array<Record<string, unknown>> | null; error: unknown }>((resolve) =>
          setTimeout(() => resolve({ data: null, error: null }), 800)
        )
      ]);

      if (res?.data && res.data.length > 0) {
        const remoteTemplates = res.data.map((t: Record<string, unknown>) => ({
          ...t,
          message: String(t.message || t.text || '')
        })) as WhatsAppTemplate[];
        return [...remoteTemplates, ...DEFAULT_WHATSAPP_TEMPLATES];
      }
    } catch (e) {
      console.warn('TemplateService fetchTemplates notice:', e);
    }

    return DEFAULT_WHATSAPP_TEMPLATES;
  },

  async saveTemplate(template: Partial<WhatsAppTemplate>) {
    const session = getStoredAdminSession();
    if (!session || !PERMISSIONS.canManageTemplates(session.role)) {
      throw new Error('Unauthorized: Only administrators have permission to create or modify messaging templates.');
    }

    const messageContent = template.message || template.text || '';
    
    const lang = template.language === 'Sinhala' || template.language === 'si' ? 'Sinhala' : 'English';
    
    if (template.id) {
      const { error } = await supabase
        .from('whatsapp_templates')
        .update({
          title: template.title,
          message: messageContent,
          text: messageContent,
          language: lang,
          category: template.category || 'General',
          updated_at: new Date().toISOString()
        })
        .eq('id', template.id);

      if (error) throw error;
    } else {
      const { error } = await supabase
        .from('whatsapp_templates')
        .insert([{
          title: template.title,
          message: messageContent,
          text: messageContent,
          language: lang,
          category: template.category || 'General',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }]);

      if (error) throw error;
    }
  },

  async deleteTemplate(id: string | number) {
    const session = getStoredAdminSession();
    if (!session || !PERMISSIONS.canManageTemplates(session.role)) {
      throw new Error('Unauthorized: Only administrators have permission to delete messaging templates.');
    }

    const { error } = await supabase
      .from('whatsapp_templates')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }
};

export const EmployerService = {
  async fetchInquiries(): Promise<EmployerInquiry[]> {
    // 1. Direct standard query
    try {
      const { data, error } = await supabase
        .from('employer_inquiries')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && data && data.length > 0) {
        return (data || []).map((inq) => ({
          ...inq,
          firstName: inq.first_name,
          lastName: inq.last_name,
          enquiryType: inq.enquiry_type,
          date: inq.created_at,
        })) as EmployerInquiry[];
      }
      if (error) {
        console.warn('Standard inquiries query notice:', error.message);
      }
    } catch (err) {
      console.warn('Standard inquiries query exception:', err);
    }

    // 2. High-resilience secure RPC fallback
    try {
      const { data: rpcData, error: rpcErr } = await supabase.rpc('get_admin_employer_inquiries');
      if (!rpcErr && rpcData && rpcData.length > 0) {
        return (rpcData || []).map((inq: Record<string, unknown>) => ({
          ...inq,
          firstName: inq.first_name,
          lastName: inq.last_name,
          enquiryType: inq.enquiry_type,
          date: inq.created_at,
        })) as EmployerInquiry[];
      }
    } catch (err) {
      console.warn('RPC get_admin_employer_inquiries exception:', err);
    }

    return [] as EmployerInquiry[];
  },

  async updateStatus(id: string, status: EmployerInquiry['status']) {
    const session = getStoredAdminSession();
    if (!session || !PERMISSIONS.canUpdateInquiryStatus(session.role)) {
      throw new Error('Unauthorized: Only administrators can update employer inquiries.');
    }

    const { error } = await supabase
      .from('employer_inquiries')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) {
      console.error('Error updating inquiry status:', error);
      throw error;
    }
  },

  async deleteInquiry(id: string) {
    const session = getStoredAdminSession();
    if (!session || !PERMISSIONS.canDeleteEmployerInquiry(session.role)) {
      throw new Error('Unauthorized: Only administrators can delete employer inquiries.');
    }

    const { error } = await supabase
      .from('employer_inquiries')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting employer inquiry:', error);
      throw error;
    }
  },

  async submitInquiry(payload: Partial<EmployerInquiry>) {
    try {
      const { data: rpcRes, error: rpcErr } = await supabase.rpc('submit_employer_inquiry', {
        payload: {
          first_name: payload.first_name || payload.firstName,
          last_name: payload.last_name || payload.lastName,
          company: payload.company,
          email: payload.email,
          phone: payload.phone,
          enquiry_type: payload.enquiry_type || payload.enquiryType || 'hire',
          message: payload.message,
        }
      });

      if (!rpcErr && rpcRes && rpcRes.success) {
        return rpcRes;
      }
    } catch (e) {
      console.warn('RPC submit_employer_inquiry error, falling back:', e);
    }

    const { data, error } = await supabase
      .from('employer_inquiries')
      .insert([{
        first_name: payload.first_name || payload.firstName,
        last_name: payload.last_name || payload.lastName,
        company: payload.company,
        email: payload.email,
        phone: payload.phone,
        enquiry_type: payload.enquiry_type || payload.enquiryType || 'hire',
        message: payload.message,
        status: 'New'
      }])
      .select('id')
      .single();

    if (error) throw error;
    return data;
  }
};

export const AuditService = {
  async logAction(action: string, details: Record<string, unknown> = {}) {
    try {
      const session = getStoredAdminSession();
      await supabase.rpc('log_audit_action', {
        p_action: action,
        p_details: {
          ...details,
          actor: session ? { email: session.email, role: session.role } : 'Anonymous'
        }
      });
    } catch (e) {
      console.warn('Audit log notice:', e);
    }
  }
};
