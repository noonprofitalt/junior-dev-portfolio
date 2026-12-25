import { supabase } from '../lib/supabase';
import type { LeadSubmission, WhatsAppTemplate, Job, EmployerInquiry } from '../lib/supabase';
import { getStoredAdminSession, PERMISSIONS } from '../utils/permissions';
import { StorageManager } from '../lib/storage';

export const LeadService = {
  async fetchLeads(): Promise<LeadSubmission[]> {
    // 1. Direct standard query
    try {
      const { data, error } = await supabase
        .from('lead_submissions')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && data && data.length > 0) {
        return data as LeadSubmission[];
      }
      if (error) {
        console.warn('Standard lead query notice:', error.message);
      }
    } catch (err) {
      console.warn('Standard lead query exception:', err);
    }

    // 2. High-resilience secure RPC fallback (executes with security definer under authenticated staff/admin gate)
    try {
      const { data: rpcData, error: rpcErr } = await supabase.rpc('get_staff_admin_leads');
      if (!rpcErr && rpcData && rpcData.length > 0) {
        return rpcData as LeadSubmission[];
      }
      if (rpcErr) {
        console.warn('RPC get_staff_admin_leads error:', rpcErr.message);
      }
    } catch (err) {
      console.warn('RPC get_staff_admin_leads exception:', err);
    }

    return [] as LeadSubmission[];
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
    const { data, error } = await supabase
      .from('lead_submissions')
      .update({ ...payload, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating candidate:', error);
      throw error;
    }
    AuditService.logAction('update_candidate', { id, updated_fields: Object.keys(payload), status: payload.status });
    return data as LeadSubmission;
  },

  async updateStatus(id: string | number, status: string) {
    const { error } = await supabase
      .from('lead_submissions')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) {
      console.error('Error updating status:', error);
      throw error;
    }
  },

  async updateBulkStatus(ids: (string | number)[], status: string) {
    const { error } = await supabase
      .from('lead_submissions')
      .update({ status, updated_at: new Date().toISOString() })
      .in('id', ids);

    if (error) {
      console.error('Error bulk updating statuses:', error);
      throw error;
    }
  },

  async deleteLead(id: string | number) {
    const session = getStoredAdminSession();
    if (!session || !PERMISSIONS.canDeleteCandidate(session.role)) {
      throw new Error('Unauthorized: Only administrators have permission to delete candidate applications.');
    }

    const { error } = await supabase
      .from('lead_submissions')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting lead:', error);
      throw error;
    }
  },

  async deleteBulkLeads(ids: (string | number)[]) {
    const session = getStoredAdminSession();
    if (!session || !PERMISSIONS.canBulkDeleteCandidates(session.role)) {
      throw new Error('Unauthorized: Only administrators have permission to delete candidate applications.');
    }

    const { error } = await supabase
      .from('lead_submissions')
      .delete()
      .in('id', ids);

    if (error) {
      console.error('Error bulk deleting leads:', error);
      throw error;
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

export const TemplateService = {
  async fetchTemplates(): Promise<WhatsAppTemplate[]> {
    const { data, error } = await supabase
      .from('whatsapp_templates')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching templates:', error);
      return [];
    }
    return (data || []).map(t => ({
      ...t,
      message: t.message || t.text || ''
    })) as WhatsAppTemplate[];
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
