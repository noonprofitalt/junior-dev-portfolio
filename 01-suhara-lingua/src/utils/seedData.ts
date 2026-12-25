import type { EmployerInquiry } from '../hooks/useEmployerInquiries';
import { supabase } from '../lib/supabase';

const MOCK_CANDIDATES = [
  { first_name: 'Kamal', last_name: 'Paranagama', gender: 'Male', phone: '+94 77 123 4567', whatsapp: '+94 77 123 4567', email: 'kamal.p@gmail.com', city: 'Colombo', status: 'Shortlisted', job_category: 'Construction', has_passport: true, has_experience: true, traffic_source: 'Facebook', utm_campaign: 'croatia_construction' },
  { first_name: 'Chamod', last_name: 'Eranga', gender: 'Male', phone: '+94 71 987 6543', whatsapp: '+94 71 987 6543', email: 'chamod.e@outlook.com', city: 'Kandy', status: 'New', job_category: 'Heavy Driver', has_passport: true, has_experience: false, traffic_source: 'TikTok', utm_campaign: 'romania_drivers' },
  { first_name: 'Nimal', last_name: 'Perera', gender: 'Male', phone: '+94 75 555 1234', whatsapp: '+94 75 555 1234', email: 'nimal.p@yahoo.com', city: 'Galle', status: 'Hired', job_category: 'Cleaning & Hospitality', has_passport: true, has_experience: true, traffic_source: 'WhatsApp', utm_campaign: 'kuwait_hotel' },
  { first_name: 'Sunethra', last_name: 'Kumari', gender: 'Female', phone: '+94 76 333 4444', whatsapp: '+94 76 333 4444', email: 'sunethra.k@gmail.com', city: 'Negombo', status: 'Interviewed', job_category: 'Care Giver', has_passport: true, has_experience: true, traffic_source: 'Facebook', utm_campaign: 'croatia_caregivers' },
  { first_name: 'Roshan', last_name: 'Silva', gender: 'Male', phone: '+94 70 111 2222', whatsapp: '+94 70 111 2222', email: 'roshan.s@gmail.com', city: 'Matara', status: 'New', job_category: 'Security', has_passport: false, has_experience: true, traffic_source: 'Direct', utm_campaign: null },
  { first_name: 'Dilki', last_name: 'Fernando', gender: 'Female', phone: '+94 72 666 7777', whatsapp: '+94 72 666 7777', email: 'dilki.f@gmail.com', city: 'Panadura', status: 'Shortlisted', job_category: 'Sales & Retail', has_passport: true, has_experience: true, traffic_source: 'Instagram', utm_campaign: 'dubai_sales' },
  { first_name: 'Anura', last_name: 'Wickramasinghe', gender: 'Male', phone: '+94 77 888 9999', whatsapp: '+94 77 888 9999', email: 'anura.w@gmail.com', city: 'Anuradhapura', status: 'New', job_category: 'Heavy Driver', has_passport: true, has_experience: true, traffic_source: 'Facebook', utm_campaign: 'romania_drivers' },
  { first_name: 'Gayani', last_name: 'Udugama', gender: 'Female', phone: '+94 71 222 3333', whatsapp: '+94 71 222 3333', email: 'gayani.u@gmail.com', city: 'Ratnapura', status: 'Hired', job_category: 'Nursing / Caregiver', has_passport: true, has_experience: true, traffic_source: 'Direct', utm_campaign: null },
  { first_name: 'Mahesh', last_name: 'Gunatilake', gender: 'Male', phone: '+94 75 666 5555', whatsapp: '+94 75 666 5555', email: 'mahesh.g@gmail.com', city: 'Jaffna', status: 'Interviewed', job_category: 'Electrician / Welder', has_passport: true, has_experience: true, traffic_source: 'TikTok', utm_campaign: 'poland_welders' },
];

const MOCK_JOBS = [
  { title: 'Care Giver (Nursing Home)', company: 'Suhara Foreign Employment Agency', location: 'Croatia', country: 'Croatia', industry: 'Healthcare & Caregiving', vacancies: 150, salary: '1000', currency: 'EUR', status: 'Published', is_urgent: true, gender: 'Any' },
  { title: 'Heavy Vehicle Driver', company: 'Suhara Foreign Employment Agency', location: 'Romania', country: 'Romania', industry: 'Logistics & Driving', vacancies: 125, salary: '3000', currency: 'RON', status: 'Published', is_urgent: true, gender: 'Male' },
  { title: 'Welder (MIG)', company: 'Suhara Foreign Employment Agency', location: 'Poland', country: 'Poland', industry: 'Construction & Engineering', vacancies: 38, salary: '7000', currency: 'PLN', status: 'Published', is_urgent: false, gender: 'Male' },
  { title: 'Waiter - General', company: 'Suhara Foreign Employment Agency', location: 'Kuwait', country: 'Kuwait', industry: 'Hospitality & Culinary', vacancies: 5, salary: '100', currency: 'KWD', status: 'Published', is_urgent: false, gender: 'Male' },
  { title: 'Mechanic - Heavy Equipment', company: 'Suhara Foreign Employment Agency', location: 'Serbia', country: 'Serbia', industry: 'Construction & Engineering', vacancies: 12, salary: '800', currency: 'USD', status: 'Published', is_urgent: false, gender: 'Male' },
];

const MOCK_EMPLOYERS: EmployerInquiry[] = [
  { id: '1', created_at: new Date().toISOString(), date: new Date().toISOString(), status: 'New', firstName: 'John', lastName: 'Doe', company: 'UAE Logistics Pro', email: 'hiring@uaelog.com', phone: '+971 4 123 456', enquiryType: 'hire', message: 'We need 50 heavy vehicle drivers for our expanding fleet in Abu Dhabi.' },
  { id: '2', created_at: new Date(Date.now() - 86400000).toISOString(), date: new Date(Date.now() - 86400000).toISOString(), status: 'Contacted', firstName: 'Sarah', lastName: 'Ahmed', company: 'Qatar Oasis Resorts', email: 's.ahmed@qoasis.qa', phone: '+974 44 987 65', enquiryType: 'partnership', message: 'Interested in a long-term partnership for seasonal hospitality staff.' },
  { id: '3', created_at: new Date(Date.now() - 172800000).toISOString(), date: new Date(Date.now() - 172800000).toISOString(), status: 'Proposal', firstName: 'Michael', lastName: 'Chen', company: 'Kuwait Industrial', email: 'm.chen@kuwaitind.kw', phone: '+965 22 555 44', enquiryType: 'hire', message: 'Looking for pipe fitters and welders with certification.' },
];

export async function seedTestData() {
  console.log('Starting data seeding to Supabase...');

  // 1. Seed Leads (Candidates)
  for (const c of MOCK_CANDIDATES) {
    try {
      await supabase.from('lead_submissions').insert([{
        ...c,
        created_at: new Date(Date.now() - Math.random() * 864000000).toISOString(),
        dob: '1992-05-15',
        age: 32,
      }]);
    } catch (e) {
      console.warn('Seed lead error:', e);
    }
  }

  // 2. Seed Jobs
  for (const j of MOCK_JOBS) {
    try {
      await supabase.from('jobs').insert([{
        ...j,
        description: 'Job opening for ' + j.title + ' through Suhara Agency.',
        requirements: 'Must have valid 2+ years experience in ' + j.industry + ' and valid passport.',
        benefits: 'Accommodation, Transportation, and Medical insurance provided.',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }]);
    } catch (e) {
      console.warn('Seed job error:', e);
    }
  }

  // 3. Seed Employer Inquiries (LocalStorage)
  localStorage.setItem('Suhara_employers', JSON.stringify(MOCK_EMPLOYERS));
  localStorage.setItem('suhara_employers', JSON.stringify(MOCK_EMPLOYERS));

  console.log('Supabase seeding complete!');
  return { success: true };
}
