import { LucideIcon } from 'lucide-react';

export type Language = 'en' | 'si' | 'ta';

export interface NavItem {
  label: string;
  path: string;
}

export interface Service {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
}

export interface Country {
  id: string;
  name: string;
  region: string;
  jobsAvailable: number;
  imageUrl: string;
}

export interface FAQItem {
  question: string;
  answer: string;
}

export interface TeamMember {
  name: string;
  role: string;
  imageUrl: string;
}

// Updated Application Form Interface based on reference
export interface ApplicationForm {
  firstName: string;
  lastName: string;
  nic: string;
  dob: string;
  age: string;
  gender: string;
  telephone: string;
  whatsapp: string;
  email: string;
  address: string;
  city: string;
  hasPassport: boolean;
  educationLevel: string;
  hasWorkingExperience: boolean;
  cvFile?: File | null;
  passportPageFile?: File | null;
}

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  country: string;
  quote: string;
  imageUrl: string;
}

export enum ApplicationStatus {
  IDLE = 'IDLE',
  SUBMITTING = 'SUBMITTING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}