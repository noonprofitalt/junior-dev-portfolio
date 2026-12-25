import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://tvupusehfmbsdxhpbung.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'REDACTED_SUPABASE_JWT_PLACEHOLDER';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true
  }
});

import type { CandidateRecord } from '@/types/assessment';

export type LeadSubmission = {
  id: string | number;
  first_name: string;
  last_name: string;
  nic?: string | null;
  dob?: string | null;
  age: number | null;
  gender: string;
  phone: string;
  whatsapp: string;
  email: string | null;
  address: string | null;
  city: string | null;
  district: string | null;
  education: string | null;
  has_passport: boolean;
  has_experience: boolean;
  cv_path: string | null;
  passport_path: string | null;
  created_at: string;
  updated_at?: string;
  status: string;
  admin_notes?: string | null;
  health_condition?: string | null;
  last_contacted_at?: string | null;
  last_message_sent?: string | null;
  job_category?: string | null;
  interview_date?: string | null;
  interview_status?: 'Pending' | 'Scheduled' | 'Completed' | 'Cancelled' | null;
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  traffic_source?: string | null;
  preferred_countries?: string[] | null;
  target_country?: string | null;
  
  // Assessment & Candidate Extensions
  token?: string;
  scorePercentage?: number;
  cefrLevel?: string;
  tabSwitchCount?: number;
  timeSpentSeconds?: number;
  testTrack?: string;
  isPractice?: boolean;
  spokenAudio?: string;
  candidateRecord?: CandidateRecord;
};

export type Job = {
  id: string | number;
  title: string;
  company?: string;
  location: string;
  country?: string;
  industry?: string;
  contract_type?: string;
  salary?: string;
  currency?: string;
  vacancies?: number;
  gender?: string;
  description?: string;
  requirements?: string | string[];
  benefits?: string;
  status: 'Published' | 'Draft' | 'Closed';
  is_urgent?: boolean;
  created_at: string;
  updated_at?: string;
};

export type WhatsAppTemplate = {
  id: string | number;
  title: string;
  message: string;
  text?: string;
  language: string;
  category?: string;
  created_at?: string;
};

export type EmployerInquiry = {
  id: string;
  first_name?: string;
  last_name?: string;
  company: string;
  email: string;
  phone?: string | null;
  enquiry_type?: string;
  message: string;
  status: 'New' | 'Contacted' | 'Meeting' | 'Proposal' | 'Closed';
  created_at: string;
  updated_at?: string;
  // Compatibility fields
  firstName?: string;
  lastName?: string;
  enquiryType?: string;
  date?: string;
};
