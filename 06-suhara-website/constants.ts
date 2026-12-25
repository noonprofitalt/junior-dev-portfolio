import { Briefcase, Globe, Users, FileCheck, Award, Building2, Plane, Wrench, Utensils, HardHat } from 'lucide-react';
import { NavItem, Service, Country, FAQItem, Testimonial } from './types';

export const COMPANY_NAME = "Suhara Foreign Employment Agency";
export const COMPANY_TAGLINE = "Government Approval No. 2185";
export const COMPANY_PHONE = "070 700 8000";
export const COMPANY_EMAIL = "info@suharaagency.com";
export const COMPANY_ADDRESS = "138, 2nd Floor, Colombo Road, Kurunegala";
export const LICENSE_NUMBER = "LL No: 2185";

export const NAV_ITEMS: NavItem[] = [
  { label: 'Home', path: '/' },
  { label: 'About Us', path: '/about-us' },
  { label: 'Countries', path: '/country' },
  { label: 'Our Services', path: '/our-services' },
  { label: 'Expertise', path: '/capabilities-expertise' },
  { label: 'FAQ', path: '/faq' },
  { label: 'Contact', path: '/contact' },
];

export const SERVICES: Service[] = [
  {
    id: 's1',
    title: 'Foreign Recruitment',
    description: 'Specialized in sourcing skilled workers for Europe (Romania, Croatia, Malta, Poland) and Middle East markets.',
    icon: Users
  },
  {
    id: 's2',
    title: 'Travel & Tours',
    description: 'Complete travel solutions including airline ticketing and tour operations for our candidates and clients.',
    icon: Plane
  },
  {
    id: 's3',
    title: 'Visa & Documentation',
    description: 'Expert handling of visa processing, SLBFE registration, and embassy documentation.',
    icon: FileCheck
  },
  {
    id: 's4',
    title: 'Corporate Consultancy',
    description: 'Strategic HR consultancy for foreign principals looking to hire reliable Sri Lankan talent.',
    icon: Briefcase
  }
];

export const COUNTRIES: Country[] = [
  { 
    id: 'c1', 
    name: 'Romania', 
    region: 'Europe', 
    jobsAvailable: 45, 
    imageUrl: 'https://images.unsplash.com/photo-1587974928442-77dc3e0dba72?auto=format&fit=crop&q=80&w=800' // Bran Castle / Mountains
  },
  { 
    id: 'c2', 
    name: 'Croatia', 
    region: 'Europe', 
    jobsAvailable: 32, 
    imageUrl: 'https://images.unsplash.com/photo-1559080463-5c7ddd3a4bbe?auto=format&fit=crop&q=80&w=800' // Dubrovnik Old Town
  },
  { 
    id: 'c3', 
    name: 'Malta', 
    region: 'Europe', 
    jobsAvailable: 28, 
    imageUrl: 'https://images.unsplash.com/photo-1596706077553-c9df2e21b01c?auto=format&fit=crop&q=80&w=800' // Valletta Harbor
  },
  { 
    id: 'c4', 
    name: 'Poland', 
    region: 'Europe', 
    jobsAvailable: 20, 
    imageUrl: 'https://images.unsplash.com/photo-1603513360661-7145d2bc502f?auto=format&fit=crop&q=80&w=800' // Warsaw Architecture
  },
  { 
    id: 'c5', 
    name: 'Dubai', 
    region: 'Middle East', 
    jobsAvailable: 50, 
    imageUrl: 'https://images.unsplash.com/photo-1518684079-3c830dcef6fb?auto=format&fit=crop&q=80&w=800' // Burj Khalifa
  },
  { 
    id: 'c6', 
    name: 'Qatar', 
    region: 'Middle East', 
    jobsAvailable: 30, 
    imageUrl: 'https://images.unsplash.com/photo-1575883833215-6453f66c0d8b?auto=format&fit=crop&q=80&w=800' // Doha Skyline
  },
  { 
    id: 'c7', 
    name: 'Singapore', 
    region: 'Asia', 
    jobsAvailable: 15, 
    imageUrl: 'https://images.unsplash.com/photo-1506318137071-a8bcbf67cc77?auto=format&fit=crop&q=80&w=800' // Marina Bay
  },
  { 
    id: 'c8', 
    name: 'Saudi Arabia', 
    region: 'Middle East', 
    jobsAvailable: 40, 
    imageUrl: 'https://images.unsplash.com/photo-1548685913-fe6678babe8d?auto=format&fit=crop&q=80&w=800' // Desert Landscape
  },
];

export const EXPERTISE_AREAS = [
  { title: "Hotel Section", icon: Utensils },
  { title: "Mechanic Section", icon: Wrench },
  { title: "Operator Section", icon: Building2 },
  { title: "Construction & General", icon: HardHat },
  { title: "Security Services", icon: Award },
  { title: "Domestic Assistance", icon: FileCheck },
];

export const FAQS: FAQItem[] = [
  {
    question: "What countries do you recruit for?",
    answer: "We specialize in Europe jobs (Romania, Croatia, Malta, Poland) as well as Middle East destinations like Dubai, Qatar, Kuwait, and Saudi Arabia."
  },
  {
    question: "Is Suhara Agency government approved?",
    answer: "Yes, we are a government-approved foreign employment agency holding License No. 2185 from the SLBFE."
  },
  {
    question: "Do you handle flight tickets?",
    answer: "Yes, we operate as a Travel & Tours Operator and handle Airline Ticketing for our candidates."
  },
  {
    question: "How can I apply?",
    answer: "You can visit our office in Kurunegala, email your CV to cv@suharaagency.com, or use the contact form on this website."
  },
];

export const TESTIMONIALS: Testimonial[] = [
  {
    id: 't1',
    name: 'Kasun Perera',
    role: 'Heavy Vehicle Driver',
    country: 'Romania',
    quote: 'Suhara Agency handled my visa process very quickly. I am now happily working in Bucharest with a good salary. The team was very supportive throughout the journey.',
    imageUrl: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=400'
  },
  {
    id: 't2',
    name: 'Fathima Riffka',
    role: 'Housekeeping Supervisor',
    country: 'Dubai',
    quote: 'The training provided before departure was very helpful. I felt safe and confident traveling abroad for the first time. I highly recommend Suhara for ladies seeking foreign jobs.',
    imageUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=400'
  },
  {
    id: 't3',
    name: 'Sanjeewa Kumara',
    role: 'Welder',
    country: 'Poland',
    quote: 'Transparent fees and genuine service. They found me a job that matches my skills perfectly. My accommodation and food facilities are exactly as promised.',
    imageUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400'
  },
  {
    id: 't4',
    name: 'Nimali Silva',
    role: 'Caregiver',
    country: 'Singapore',
    quote: 'I was looking for a secure job to support my family. Suhara Agency helped me find a great employer in Singapore. Thank you for changing my life!',
    imageUrl: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=400'
  }
];