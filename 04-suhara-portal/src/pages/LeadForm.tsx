import React, { useState, useEffect, useRef } from 'react';
import { Loader2, FileText, Image as ImageIcon, CheckCircle2, AlertTriangle, UploadCloud, Send, MessageCircle, Check, Search, Copy, X, Briefcase, Globe } from 'lucide-react';
import { LeadService } from '../services/api';
import { getCleanWhatsAppNumber } from '../utils/agencyConfig';
import { HeroBanner } from '../components/ui/HeroBanner';
import { CountrySelect } from '../components/ui/CountrySelect';
import { TARGET_COUNTRIES } from '../utils/constants';
import { compressImageToMax1MB } from '../utils/imageCompression';
import { ApplicationTrackModal } from '../components/ui/ApplicationTrackModal';

const DISTRICTS = [
  "Ampara / අම්පාර", "Anuradhapura / අනුරාධපුර", "Badulla / බදුල්ල", "Batticaloa / මඩකලපුව", 
  "Colombo / කොළඹ", "Galle / ගාල්ල", "Gampaha / ගම්පහ", "Hambantota / හම්බන්තොට", 
  "Jaffna / යාපනය", "Kalutara / කළුතර", "Kandy / මහනුවර", "Kegalle / කෑගල්ල", 
  "Kilinochchi / කිලිනොච්චි", "Kurunegala / කුරුණෑගල", "Mannar / මන්නාරම", "Matale / මාතලේ", 
  "Matara / මාතර", "Moneragala / මොණරාගල", "Mullaitivu / මුලතිව්", "Nuwara Eliya / නුවරඑලිය", 
  "Polonnaruwa / පොළොන්නරුව", "Puttalam / පුත්තලම", "Ratnapura / රත්නපුර", "Trincomalee / ත්‍රිකුණාමලය", 
  "Vavuniya / ව​වුනියාව"
];

const EDUCATION_LEVELS = [
  "O/L", "A/L", "Diploma", "Degree", "Masters", "Other"
];

const SECTION_LABELS = ['Personal', 'Contact', 'Professional'];

import { detectAndPersistAttribution } from '../utils/trafficTracker';

export default function LeadForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionSuccess, setSubmissionSuccess] = useState<{ id: string | number; name: string } | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);
  const [isTrackModalOpen, setIsTrackModalOpen] = useState(false);
  const [error, setError] = useState('');
  const [activeSection, setActiveSection] = useState(0);
  const [showStickySubmit, setShowStickySubmit] = useState(false);
  const [isInputFocused, setIsInputFocused] = useState(false);

  const sectionRefs = useRef<(HTMLDivElement | null)[]>([]);
  const submitRef = useRef<HTMLDivElement | null>(null);

  // Read ?job= URL param to pre-fill job details field
  const jobFromUrl = (() => {
    try { return new URLSearchParams(window.location.search).get('job') || ''; }
    catch { return ''; }
  })();

  // Read ?country= or ?destination= URL param to pre-fill preferred countries (case-insensitive & alias-aware)
  const countryFromUrl = (() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const c = params.get('country') || params.get('destination') || '';
      if (!c) return [];
      const rawList = c.split(',').map(s => s.trim()).filter(Boolean);
      const resolved = rawList.map(raw => {
        const lower = raw.toLowerCase();
        const found = TARGET_COUNTRIES.find(tc => 
          tc.name.toLowerCase() === lower ||
          tc.code.toLowerCase() === lower ||
          (tc.aliases && tc.aliases.some(a => a.toLowerCase() === lower)) ||
          (tc.nameSi && tc.nameSi.toLowerCase() === lower)
        );
        return found ? found.name : raw;
      });
      // Deduplicate and cap at 5
      return Array.from(new Set(resolved)).slice(0, 5);
    } catch {
      return [];
    }
  })();

  const [formData, setFormData] = useState({
    first_name: '', last_name: '', age: '', gender: '',
    phone: '', whatsapp: '', email: '', address: '', district: '',
    education: '', other_education: '', job_details: jobFromUrl, has_passport: false, has_experience: false,
    preferred_countries: countryFromUrl as string[],
    other_countries: '',
    target_country: countryFromUrl.join(', ')
  });
  
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [cvCompressing, setCvCompressing] = useState(false);
  const [cvStats, setCvStats] = useState<string | null>(null);

  const [passportFile, setPassportFile] = useState<File | null>(null);
  const [passportCompressing, setPassportCompressing] = useState(false);
  const [passportStats, setPassportStats] = useState<string | null>(null);

  const cvInputRef = useRef<HTMLInputElement | null>(null);
  const passportInputRef = useRef<HTMLInputElement | null>(null);

  const clearFile = (e: React.MouseEvent, type: 'cv' | 'passport') => {
    e.preventDefault();
    e.stopPropagation();
    if (type === 'cv') {
      setCvFile(null);
      setCvStats(null);
      if (cvInputRef.current) cvInputRef.current.value = '';
    } else {
      setPassportFile(null);
      setPassportStats(null);
      if (passportInputRef.current) passportInputRef.current.value = '';
    }
  };

  useEffect(() => {
    // Capture & persist ad attribution on mount
    detectAndPersistAttribution();

    const revealElements = document.querySelectorAll('.scroll-reveal');
    
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -20px 0px' });

    revealElements.forEach(el => observer.observe(el));

    // Section tracking for progress dots
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const index = sectionRefs.current.indexOf(entry.target as HTMLDivElement);
          if (index !== -1) setActiveSection(index);
        }
      });
    }, { threshold: 0.3 });

    sectionRefs.current.forEach(ref => {
      if (ref) sectionObserver.observe(ref);
    });

    // Sticky submit visibility (show when original submit is out of view on mobile)
    const submitObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        setShowStickySubmit(!entry.isIntersecting);
      });
    }, { threshold: 0.1 });

    if (submitRef.current) submitObserver.observe(submitRef.current);

    // Suppress sticky submit bar when virtual keyboard is active on mobile
    const handleFocusIn = (e: FocusEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        setIsInputFocused(true);
      }
    };
    const handleFocusOut = () => {
      setIsInputFocused(false);
    };

    window.addEventListener('focusin', handleFocusIn);
    window.addEventListener('focusout', handleFocusOut);

    return () => {
      observer.disconnect();
      sectionObserver.disconnect();
      submitObserver.disconnect();
      window.removeEventListener('focusin', handleFocusIn);
      window.removeEventListener('focusout', handleFocusOut);
    };
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target as HTMLInputElement;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
    }));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, type: 'cv' | 'passport') => {
    const rawFile = e.target.files?.[0] || null;
    if (!rawFile) {
      if (type === 'cv') { setCvFile(null); setCvStats(null); }
      else { setPassportFile(null); setPassportStats(null); }
      return;
    }

    if (error.includes('1MB') || error.includes('too large')) setError('');

    if (rawFile.type.startsWith('image/')) {
      if (type === 'cv') setCvCompressing(true);
      else setPassportCompressing(true);

      try {
        const res = await compressImageToMax1MB(rawFile, 1024 * 1024);
        if (type === 'cv') {
          setCvFile(res.file);
          setCvStats(res.wasCompressed ? `${res.formattedCompressed} (${res.savingsPercent}% optimized)` : `${res.formattedCompressed} ready`);
        } else {
          setPassportFile(res.file);
          setPassportStats(res.wasCompressed ? `${res.formattedCompressed} (${res.savingsPercent}% optimized)` : `${res.formattedCompressed} ready`);
        }
      } catch (err) {
        console.warn('Image compression fallback:', err);
        if (type === 'cv') setCvFile(rawFile);
        else setPassportFile(rawFile);
      } finally {
        if (type === 'cv') setCvCompressing(false);
        else setPassportCompressing(false);
      }
    } else {
      // Non-image (e.g. PDF)
      if (rawFile.size > 1024 * 1024) {
        setError(`File exceeds 1MB. Please upload a PDF under 1MB or choose a photo.`);
        e.target.value = '';
        return;
      }
      if (type === 'cv') { setCvFile(rawFile); setCvStats(null); }
      else { setPassportFile(rawFile); setPassportStats(null); }
    }
  };

  const executeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.first_name.trim() || !formData.last_name.trim() || !formData.phone.trim()) {
      setError('Please provide your First Name, Last Name, and Phone Number / කරුණාකර ඔබගේ නම සහ දුරකථන අංකය ඇතුළත් කරන්න.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (!formData.gender) {
      setError('Please select your Gender (Male / Female) / කරුණාකර ඔබගේ ස්ත්‍රී/පුරුෂ භාවය තෝරන්න.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      let cv_path = null;
      let passport_path = null;

      // Handle optional CV upload to Supabase Storage with 1MB guarantee
      if (cvFile) {
        try {
          const comp = await compressImageToMax1MB(cvFile, 1024 * 1024);
          cv_path = await LeadService.uploadFile('cvs', comp.file);
        } catch (uploadErr) {
          console.warn('CV upload warning:', uploadErr);
        }
      }

      // Handle optional Passport upload to Supabase Storage with 1MB guarantee
      if (passportFile) {
        try {
          const comp = await compressImageToMax1MB(passportFile, 1024 * 1024);
          passport_path = await LeadService.uploadFile('passports', comp.file);
        } catch (uploadErr) {
          console.warn('Passport upload warning:', uploadErr);
        }
      }

      const traffic = detectAndPersistAttribution();

      // Parse any custom typed other countries (split by comma, semicolon, slash)
      const customCountries = formData.other_countries
        ? formData.other_countries
            .split(/[,;/+]+/)
            .map(c => c.trim())
            .filter(Boolean)
        : [];

      // Combine dropdown selections + custom typed countries without duplicates
      const allPreferredCountries = Array.from(new Set([...formData.preferred_countries, ...customCountries]));
      const targetCountryStr = allPreferredCountries.length > 0 ? allPreferredCountries.join(', ') : null;

      const finalEducation = formData.education === 'Other'
        ? (formData.other_education.trim() ? `Other (${formData.other_education.trim()})` : 'Other')
        : (formData.education || null);

      const payload = {
        first_name: formData.first_name.trim(),
        last_name: formData.last_name.trim(),
        age: parseInt(formData.age) || null,
        gender: formData.gender,
        phone: formData.phone.trim(),
        whatsapp: (formData.whatsapp.trim() || formData.phone.trim()),
        email: formData.email.trim() || null,
        address: formData.address.trim() || '',
        city: formData.district || null,
        district: formData.district || null,
        education: finalEducation,
        job_category: formData.job_details.trim() || null,
        preferred_countries: allPreferredCountries.length > 0 ? allPreferredCountries : null,
        target_country: targetCountryStr,
        has_passport: formData.has_passport,
        has_experience: formData.has_experience,
        cv_path,
        passport_path,
        status: 'New',
        traffic_source: traffic.traffic_source,
        utm_source: traffic.utm_source,
        utm_medium: traffic.utm_medium,
        utm_campaign: traffic.utm_campaign,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const result = await LeadService.submitLead(payload);
      
      setSubmissionSuccess({
        id: result?.id || 'SUB-' + Math.floor(1000 + Math.random() * 9000),
        name: `${formData.first_name} ${formData.last_name}`
      });

      // Clear fields
      setFormData({
        first_name: '', last_name: '', age: '', gender: '',
        phone: '', whatsapp: '', email: '', address: '', district: '',
        education: '', other_education: '', job_details: '', has_passport: false, has_experience: false,
        preferred_countries: [],
        other_countries: '',
        target_country: ''
      });
      setCvFile(null);
      setCvStats(null);
      setPassportFile(null);
      setPassportStats(null);
      document.querySelectorAll('input[type="file"]').forEach(input => (input as HTMLInputElement).value = '');
      window.scrollTo({ top: 0, behavior: 'smooth' });

    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An error occurred during submission. Please check your connection and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen relative sm:py-12 bg-white sm:bg-linear-to-b sm:from-slate-50 sm:via-slate-50 sm:to-blue-50/30 flex flex-col sm:items-center justify-start font-sans font-inter pb-24 sm:pb-12">

      {/* Subtle dot background */}
      <div className="hidden sm:block fixed inset-0 dot-pattern opacity-[0.35] pointer-events-none" />
      
      {/* Floating Progress Dots */}
      <div className="hidden lg:flex fixed right-8 top-1/2 -translate-y-1/2 z-40 flex-col items-center gap-3">
        {SECTION_LABELS.map((label, i) => (
          <button
            key={label}
            onClick={() => sectionRefs.current[i]?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
            className="group flex items-center gap-2"
            title={label}
          >
            <span className={`text-[10px] font-bold uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity duration-300 ${activeSection === i ? 'text-blue-600' : 'text-slate-400'}`}>
              {label}
            </span>
            <div className={`progress-dot ${activeSection === i ? 'active' : 'inactive'}`} />
          </button>
        ))}
      </div>

      {/* Main Card */}
      <div className="relative z-10 w-full max-w-4xl mx-auto bg-white sm:shadow-[0_20px_50px_-12px_rgba(0,0,0,0.08)] sm:rounded-3xl overflow-hidden flex flex-col sm:border border-slate-100/80">
        
        {/* Header Logo */}
        <div className="w-full flex px-4 sm:px-8 py-3.5 sm:py-5 bg-white items-center justify-between border-b border-slate-100 flex-wrap gap-2">
          <img src="/logo.png" alt="Suhara Foreign Employment Agency Logo" className="h-[44px] sm:h-[60px] object-contain drop-shadow-sm" />

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsTrackModalOpen(true)}
              className="inline-flex items-center gap-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 text-[11px] sm:text-xs font-bold px-3 py-1.5 rounded-full border border-blue-200 transition-colors cursor-pointer shadow-2xs"
            >
              <Search className="w-3.5 h-3.5 text-blue-600" />
              <span>Track Application (අයදුම්පත සොයන්න)</span>
            </button>
            <span className="inline-block bg-slate-50 text-slate-700 text-[10px] sm:text-xs font-bold px-2.5 py-1.5 rounded-full border border-slate-200">
              Govt. Licensed L.L. 2185
            </span>
          </div>
        </div>

        {/* Split Traffic & Rotating Hero Banner */}
        <HeroBanner />

        {/* Form Instructions / Marketing Copy */}
        <div className="text-center py-8 px-5 sm:py-10 sm:px-6 border-b border-slate-100 bg-linear-to-b from-white to-slate-50/30 scroll-reveal">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight mb-2 sm:mb-3">
            Register for Job Vacancies
          </h2>
          <p className="text-[15px] sm:text-[17px] font-medium text-slate-500 max-w-xl mx-auto mb-2">
            Fill out the form below to apply for foreign employment openings in Europe & Middle East.
          </p>
          <p className="text-[14px] sm:text-[15px] font-medium text-blue-700 max-w-xl mx-auto leading-relaxed">
            විදේශ රැකියා පුරප්පාඩු සඳහා ලියාපදිංචි වීමට පහත පෝරමය සම්පූර්ණ කරන්න.
          </p>
          {jobFromUrl && (
            <div className="inline-flex items-center gap-2 mt-4 px-4 py-2 bg-blue-50 border border-blue-200 rounded-full text-blue-800 text-xs sm:text-sm font-semibold shadow-xs">
              <Briefcase className="w-4 h-4 text-blue-600" />
              <span>Applying for: <strong className="font-bold">{jobFromUrl}</strong></span>
            </div>
          )}
        </div>

        {/* The Form Content */}
        <div className="p-4 sm:p-8 lg:p-12 lg:px-16 bg-white overflow-x-hidden">
          
          {/* Success Card Confirmation State */}
          {submissionSuccess && (
            <div className="mb-8 p-6 sm:p-8 bg-emerald-50 border border-emerald-200 rounded-3xl text-center shadow-sm scroll-reveal is-visible">
              <div className="w-14 h-14 bg-emerald-500 text-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg shadow-emerald-500/20">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-xl sm:text-2xl font-black text-emerald-900 mb-2">Application Received!</h3>
              <p className="text-sm sm:text-base text-emerald-800 font-medium max-w-md mx-auto mb-2">
                Thank you, <span className="font-bold">{submissionSuccess.name}</span>. Your application has been successfully recorded.
              </p>

              {/* Dedicated Reference Number Badge Card with Copy Action */}
              <div className="my-5 py-3.5 px-4 sm:px-6 bg-white/95 border border-emerald-300 rounded-2xl max-w-md mx-auto shadow-xs flex items-center justify-between gap-3">
                <div className="text-left">
                  <span className="text-[10px] sm:text-[11px] uppercase tracking-wider text-emerald-700 font-bold block">
                    Application Reference Number (යොමු අංකය)
                  </span>
                  <span className="text-xl sm:text-2xl font-black font-mono text-emerald-950 tracking-tight">
                    Ref: #{submissionSuccess.id}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(`Ref: #${submissionSuccess.id}`);
                    setCopiedRef(true);
                    setTimeout(() => setCopiedRef(false), 2500);
                  }}
                  className="px-3 py-2 bg-emerald-100 hover:bg-emerald-200 text-emerald-900 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                  title="Copy Reference Number"
                >
                  {copiedRef ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Copy Ref #</span>
                    </>
                  )}
                </button>
              </div>

              <p className="text-xs sm:text-sm text-emerald-700 font-medium max-w-md mx-auto mb-2">
                Save this Reference Number. You can use it to track your application status or when contacting our agency helpline.
              </p>
              <p className="text-xs sm:text-sm text-emerald-700 font-medium max-w-md mx-auto mb-6">
                ඔබගේ අයදුම්පත පිළිබඳ විමසීමට මෙම යොමු අංකය (Ref #{submissionSuccess.id}) සුරක්ෂිතව තබා ගන්න. අපගේ බඳවා ගැනීමේ නිලධාරියෙකු ඔබව ළඟදීම සම්බන්ධ කර ගනු ඇත.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <a
                  href={`https://wa.me/${getCleanWhatsAppNumber()}?text=${encodeURIComponent(`Hello Suhara Agency, I have submitted an application for overseas employment. Ref: #${submissionSuccess.id}`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md transition-all active:scale-95"
                >
                  <MessageCircle className="w-4 h-4" /> WhatsApp Helpline
                </a>
                <button
                  type="button"
                  onClick={() => setSubmissionSuccess(null)}
                  className="w-full sm:w-auto px-5 py-3 rounded-xl bg-white border border-emerald-300 text-emerald-800 font-bold text-sm hover:bg-emerald-100/50 transition-colors cursor-pointer"
                >
                  Submit Another Application
                </button>
              </div>
            </div>
          )}

          {/* Error Toast */}
          {error && (
            <div className="mb-6 sm:mb-8 bg-red-500/95 text-white p-4 rounded-2xl flex items-start gap-3 shadow-lg shadow-red-500/20 scroll-reveal is-visible">
              <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <p className="font-semibold text-sm">{error}</p>
            </div>
          )}

          <form onSubmit={executeSubmit} className="space-y-8 sm:space-y-10">
            
            {/* 1. Personal Details */}
            <div ref={el => { sectionRefs.current[0] = el; }} className="space-y-5 sm:space-y-6 scroll-reveal">
              <div className="flex items-center gap-3">
                <span className="flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-blue-50 text-blue-600 font-bold text-xs sm:text-sm border border-blue-100">1</span>
                <h3 className="text-[17px] sm:text-lg font-extrabold text-slate-800 tracking-tight">Personal Details <span className="text-xs sm:text-sm font-normal text-slate-400 ml-1">/ පුද්ගලික විස්තර</span></h3>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 sm:pl-11">
                <div>
                  <label className="input-label" htmlFor="first_name">First Name <span className="text-slate-400 font-normal ml-1">/ මුල් නම *</span></label>
                  <input type="text" id="first_name" name="first_name" required value={formData.first_name} onChange={handleInputChange} className="input-field" placeholder="Enter first name" autoComplete="given-name" />
                </div>
                <div>
                  <label className="input-label" htmlFor="last_name">Last Name <span className="text-slate-400 font-normal ml-1">/ අවසාන නම *</span></label>
                  <input type="text" id="last_name" name="last_name" required value={formData.last_name} onChange={handleInputChange} className="input-field" placeholder="Enter last name" autoComplete="family-name" />
                </div>
                
                <div>
                  <label className="input-label" htmlFor="age">Age <span className="text-slate-400 font-normal ml-1">/ වයස</span></label>
                  <input type="number" inputMode="numeric" pattern="[0-9]*" id="age" name="age" value={formData.age} onChange={handleInputChange} className="input-field" placeholder="Enter age (e.g. 28)" />
                </div>
                <div>
                  <label className="input-label">Gender <span className="text-slate-400 font-normal ml-1">/ ස්ත්‍රී පුරුෂ භාවය *</span></label>
                  <div className="flex gap-3">
                    <button type="button" onClick={() => setFormData(prev => ({...prev, gender: 'Male'}))} className={`flex-1 py-3.5 px-3 rounded-xl border font-semibold text-[15px] sm:text-[16px] transition-all duration-200 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 active:scale-[0.98] ${formData.gender === 'Male' ? 'bg-blue-50 border-blue-500 text-blue-700 shadow-[0_0_0_1px_rgba(59,130,246,1)]' : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'}`}>Male <span className={`text-[11px] sm:text-xs font-normal ${formData.gender === 'Male' ? 'text-blue-600/80' : 'text-slate-400'}`}>/ පිරිමි</span></button>
                    <button type="button" onClick={() => setFormData(prev => ({...prev, gender: 'Female'}))} className={`flex-1 py-3.5 px-3 rounded-xl border font-semibold text-[15px] sm:text-[16px] transition-all duration-200 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 active:scale-[0.98] ${formData.gender === 'Female' ? 'bg-rose-50 border-rose-400 text-rose-700 shadow-[0_0_0_1px_rgba(251,113,133,1)]' : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'}`}>Female <span className={`text-[11px] sm:text-xs font-normal ${formData.gender === 'Female' ? 'text-rose-600/80' : 'text-slate-400'}`}>/ ගැහැණු</span></button>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="input-label" htmlFor="education">Highest Education <span className="text-slate-400 font-normal ml-1">/ ඉහළම අධ්‍යාපනය</span></label>
                  <select id="education" name="education" value={formData.education} onChange={handleInputChange} className="input-field cursor-pointer h-12 sm:h-auto py-0 px-4 sm:py-3.5">
                    <option value="">Select Level</option>
                    {EDUCATION_LEVELS.map(lvl => <option key={lvl} value={lvl}>{lvl}</option>)}
                  </select>
                  {formData.education === 'Other' && (
                    <div className="mt-2.5 animate-in fade-in slide-in-from-top-1 duration-150">
                      <input
                        type="text"
                        id="other_education"
                        name="other_education"
                        value={formData.other_education}
                        onChange={handleInputChange}
                        className="input-field text-sm bg-white border border-slate-200 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all placeholder:text-slate-400"
                        placeholder="Specify qualifications / සුදුසුකම් සඳහන් කරන්න..."
                        autoFocus
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 2. Contact & Location */}
            <div ref={el => { sectionRefs.current[1] = el; }} className="space-y-5 sm:space-y-6 pt-5 sm:pt-4 border-t border-slate-100/100 scroll-reveal">
              <div className="flex items-center gap-3">
                <span className="flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-blue-50 text-blue-600 font-bold text-xs sm:text-sm border border-blue-100">2</span>
                <h3 className="text-[17px] sm:text-lg font-extrabold text-slate-800 tracking-tight">Contact & Location <span className="text-xs sm:text-sm font-normal text-slate-400 ml-1">/ සම්බන්ධතා සහ ස්ථානය</span></h3>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 sm:pl-11">
                <div>
                  <label className="input-label" htmlFor="phone">Phone Number <span className="text-slate-400 font-normal ml-1">/ දුරකථන අංකය *</span></label>
                  <input type="tel" inputMode="tel" id="phone" name="phone" required value={formData.phone} onChange={handleInputChange} className="input-field" placeholder="07XXXXXXXX" autoComplete="tel" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2">
                    <label className="text-sm font-semibold text-slate-700 tracking-tight" htmlFor="whatsapp">WhatsApp <span className="text-slate-400 font-normal">/ අංකය</span></label>
                    {formData.phone && formData.whatsapp !== formData.phone && (
                      <button type="button" onClick={() => setFormData(prev => ({...prev, whatsapp: prev.phone}))} className="text-[11px] sm:text-xs font-semibold text-blue-700 hover:text-blue-800 bg-blue-100 hover:bg-blue-200 py-1.5 px-3 rounded-full transition-all active:scale-95 flex items-center gap-1.5 drop-shadow-sm touch-manipulation"><CheckCircle2 className="w-3.5 h-3.5" /> Same as Phone</button>
                    )}
                  </div>
                  <input type="tel" inputMode="tel" id="whatsapp" name="whatsapp" value={formData.whatsapp} onChange={handleInputChange} className="input-field" placeholder="07XXXXXXXX" />
                </div>
                <div className="sm:col-span-2">
                  <label className="input-label" htmlFor="email">Email Address <span className="text-slate-400 font-normal ml-1">/ ඊමේල් ලිපිනය</span></label>
                  <input type="email" inputMode="email" id="email" name="email" value={formData.email} onChange={handleInputChange} className="input-field" placeholder="example@email.com" autoComplete="email" />
                </div>
                <div className="sm:col-span-2">
                  <label className="input-label" htmlFor="address">Address <span className="text-slate-400 font-normal ml-1">/ ලිපිනය</span></label>
                  <textarea id="address" name="address" rows={2} value={formData.address} onChange={handleInputChange} className="input-field resize-none py-3 h-24 sm:h-auto" placeholder="Enter full address" />
                </div>
                <div className="sm:col-span-2">
                  <label className="input-label" htmlFor="district">District <span className="text-slate-400 font-normal ml-1">/ දිස්ත්‍රික්කය</span></label>
                  <select id="district" name="district" value={formData.district} onChange={handleInputChange} className="input-field cursor-pointer py-0 px-4 h-12 sm:h-auto">
                    <option value="">Select District / දිස්ත්‍රික්කය</option>
                    {DISTRICTS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              </div>
            </div>

            {/* 3. Professional Background */}
            <div ref={el => { sectionRefs.current[2] = el; }} className="space-y-5 sm:space-y-6 pt-5 sm:pt-4 border-t border-slate-100/100 scroll-reveal">
              <div className="flex items-center gap-3">
                <span className="flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-blue-50 text-blue-600 font-bold text-xs sm:text-sm border border-blue-100">3</span>
                <h3 className="text-[17px] sm:text-lg font-extrabold text-slate-800 tracking-tight">Professional Background <span className="text-xs sm:text-sm font-normal text-slate-400 ml-1">/ වෘත්තීය පසුබිම</span></h3>
              </div>
              
              <div className="sm:pl-11">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 mb-5 sm:mb-6">
                  {/* Target / Preferred Countries */}
                  <div className="md:col-span-2">
                    <label className="input-label" htmlFor="preferred_countries">
                      Target / Preferred Countries <span className="text-slate-400 font-normal ml-1">/ කැමති රටවල් (උපරිම 5ක් / Max 5)</span>
                    </label>
                    <CountrySelect
                      value={formData.preferred_countries}
                      onChange={(selected) => setFormData(prev => ({
                        ...prev,
                        preferred_countries: selected,
                        target_country: selected.join(', ')
                      }))}
                      placeholder="Select target / preferred countries (රටවල් තෝරන්න)..."
                      maxSelections={5}
                    />
                  </div>

                  {/* Other / Additional Preferred Countries */}
                  <div className="md:col-span-2">
                    <label className="input-label" htmlFor="other_countries">
                      Other Preferred Countries <span className="text-slate-400 font-normal ml-1">/ වෙනත් කැමති රටවල් (Optional)</span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <Globe className="w-4 h-4" />
                      </div>
                      <input
                        type="text"
                        id="other_countries"
                        name="other_countries"
                        value={formData.other_countries}
                        onChange={handleInputChange}
                        className="input-field pl-10 pr-4 py-2.5 sm:py-2 text-sm bg-white border border-zinc-200 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all placeholder:text-slate-400 placeholder:text-xs sm:placeholder:text-sm"
                        placeholder="E.g. Italy, South Korea, Canada..."
                      />
                    </div>
                  </div>

                  <div className="md:col-span-2">
                    <label className="input-label" htmlFor="job_details">Job Type & Desired Position <span className="text-slate-400 font-normal ml-1">/ කැමති රැකියාව</span></label>
                    <textarea id="job_details" name="job_details" rows={2} value={formData.job_details} onChange={handleInputChange} className="input-field resize-none h-24 sm:h-auto py-3" placeholder="E.g. Driver, Caregiver, Hospitality, Construction, Welder, etc." />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 mt-6 sm:mt-8">
                  <div className="group">
                    <p className="input-label mb-2 font-medium">CV / Resume <span className="text-slate-400 font-normal ml-1 inline">/ CV එක (Optional)</span></p>
                    <label className="relative flex flex-col items-center justify-center py-6 sm:py-8 px-4 border-2 border-dashed border-slate-200 rounded-2xl cursor-pointer hover:border-blue-400 hover:bg-blue-50/20 active:bg-blue-50 transition-all duration-300 bg-slate-50/30">
                      {cvFile && !cvCompressing && (
                        <button
                          type="button"
                          onClick={(e) => clearFile(e, 'cv')}
                          className="absolute top-3 right-3 p-1.5 rounded-full bg-slate-100 hover:bg-rose-100 text-slate-400 hover:text-rose-600 transition-colors z-10"
                          title="Remove file"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                      <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white rounded-full shadow-sm flex items-center justify-center mb-3 sm:mb-4 sm:group-hover:scale-110 sm:group-hover:shadow-md transition-all duration-300">
                        {cvFile ? <FileText className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" /> : <UploadCloud className="w-5 h-5 sm:w-6 sm:h-6 text-slate-400 sm:group-hover:text-blue-500 transition-colors duration-300" />}
                      </div>
                      <span className="text-[13px] sm:text-[14px] font-semibold text-slate-600 text-center px-2 truncate w-full">
                        {cvCompressing ? 'Optimizing CV...' : (cvFile ? cvFile.name : 'Upload CV')}
                      </span>
                      {cvCompressing ? (
                        <span className="text-[11px] text-blue-600 font-medium mt-1 flex items-center justify-center gap-1">
                          <Loader2 className="w-3 h-3 animate-spin" /> Optimizing...
                        </span>
                      ) : cvStats ? (
                        <span className="text-[11px] text-emerald-600 font-semibold mt-1">
                          ✓ {cvStats}
                        </span>
                      ) : (
                        !cvFile && <span className="text-[11px] sm:text-xs text-slate-400 mt-1">PDF / Image (Max 1MB)</span>
                      )}
                      <input ref={cvInputRef} type="file" className="hidden" accept=".pdf,.doc,.docx,image/*" onChange={e => handleFileChange(e, 'cv')} />
                    </label>
                  </div>
                  <div className="group">
                    <p className="input-label mb-2 font-medium">Passport Photo / Page <span className="text-slate-400 font-normal ml-1 inline">/ ගමන් බලපත්‍රය (Optional)</span></p>
                    <label className="relative flex flex-col items-center justify-center py-6 sm:py-8 px-4 border-2 border-dashed border-slate-200 rounded-2xl cursor-pointer hover:border-blue-400 hover:bg-blue-50/20 active:bg-blue-50 transition-all duration-300 bg-slate-50/30">
                      {passportFile && !passportCompressing && (
                        <button
                          type="button"
                          onClick={(e) => clearFile(e, 'passport')}
                          className="absolute top-3 right-3 p-1.5 rounded-full bg-slate-100 hover:bg-rose-100 text-slate-400 hover:text-rose-600 transition-colors z-10"
                          title="Remove file"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                      <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white rounded-full shadow-sm flex items-center justify-center mb-3 sm:mb-4 sm:group-hover:scale-110 sm:group-hover:shadow-md transition-all duration-300">
                        {passportCompressing ? <Loader2 className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600 animate-spin" /> : (passportFile ? <FileText className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" /> : <ImageIcon className="w-5 h-5 sm:w-6 sm:h-6 text-slate-400 sm:group-hover:text-blue-500 transition-colors duration-300" />)}
                      </div>
                      <span className="text-[13px] sm:text-[14px] font-semibold text-slate-600 text-center px-2 truncate w-full">
                        {passportCompressing ? 'Optimizing Passport...' : (passportFile ? passportFile.name : 'Upload Passport Photo')}
                      </span>
                      {passportCompressing ? (
                        <span className="text-[11px] text-blue-600 font-medium mt-1 flex items-center justify-center gap-1">
                          <Loader2 className="w-3 h-3 animate-spin" /> Optimizing...
                        </span>
                      ) : passportStats ? (
                        <span className="text-[11px] text-emerald-600 font-semibold mt-1">
                          ✓ {passportStats}
                        </span>
                      ) : (
                        !passportFile && <span className="text-[11px] sm:text-xs text-slate-400 mt-1">Image or PDF (Max 1MB)</span>
                      )}
                      <input ref={passportInputRef} type="file" className="hidden" accept="image/*,.pdf" onChange={e => handleFileChange(e, 'passport')} />
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mt-6 sm:mt-8">
                  {/* Valid Passport Toggle Card */}
                  <label
                    className={`group flex items-center gap-3.5 p-3.5 sm:p-4 rounded-xl border transition-all duration-150 cursor-pointer select-none touch-manipulation active:scale-[0.99] ${
                      formData.has_passport
                        ? 'bg-blue-50/50 border-blue-500 text-slate-900 shadow-xs active:bg-blue-100/60'
                        : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/50 active:bg-slate-100/70 text-slate-700'
                    }`}
                  >
                    <input
                      type="checkbox"
                      name="has_passport"
                      checked={formData.has_passport}
                      onChange={handleInputChange}
                      className="sr-only"
                    />
                    <div
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors duration-150 ${
                        formData.has_passport
                          ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                          : 'border-slate-300 bg-white group-hover:border-slate-400'
                      }`}
                    >
                      {formData.has_passport && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[13.5px] sm:text-sm font-semibold text-slate-800 leading-tight">
                        I currently have a valid passport
                      </div>
                      <div className="text-xs text-slate-500 mt-1 leading-relaxed">
                        මට දැනට වලංගු විදේශ ගමන් බලපත්‍රයක් ඇත
                      </div>
                    </div>
                  </label>

                  {/* Prior Experience Toggle Card */}
                  <label
                    className={`group flex items-center gap-3.5 p-3.5 sm:p-4 rounded-xl border transition-all duration-150 cursor-pointer select-none touch-manipulation active:scale-[0.99] ${
                      formData.has_experience
                        ? 'bg-blue-50/50 border-blue-500 text-slate-900 shadow-xs active:bg-blue-100/60'
                        : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/50 active:bg-slate-100/70 text-slate-700'
                    }`}
                  >
                    <input
                      type="checkbox"
                      name="has_experience"
                      checked={formData.has_experience}
                      onChange={handleInputChange}
                      className="sr-only"
                    />
                    <div
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors duration-150 ${
                        formData.has_experience
                          ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                          : 'border-slate-300 bg-white group-hover:border-slate-400'
                      }`}
                    >
                      {formData.has_experience && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[13.5px] sm:text-sm font-semibold text-slate-800 leading-tight">
                        I have prior working experience
                      </div>
                      <div className="text-xs text-slate-500 mt-1 leading-relaxed">
                        මට පෙර සේවා පළපුරුද්දක් ඇත
                      </div>
                    </div>
                  </label>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <div ref={submitRef} className="pt-6 sm:pt-8 sm:pl-11 scroll-reveal">
              <button type="submit" disabled={isSubmitting} className="w-full bg-[#1e40af] hover:bg-blue-800 active:bg-blue-900 active:scale-[0.98] text-white font-bold text-base sm:text-lg py-4 px-6 rounded-xl transition-all duration-300 ease-out flex items-center justify-center gap-2 sm:gap-3 shadow-[0_8px_20px_-6px_rgba(30,64,175,0.35)] sm:hover:shadow-[0_12px_28px_-6px_rgba(30,64,175,0.45)] sm:hover:-translate-y-0.5 disabled:opacity-70 disabled:hover:translate-y-0 disabled:hover:shadow-none disabled:active:scale-100 touch-manipulation">
                {isSubmitting ? (
                  <><Loader2 className="w-5 h-5 animate-spin" /> Submitting Application...</>
                ) : (
                  <><Send className="w-5 h-5" /> Submit Registration / ලියාපදිංචි වන්න</>
                )}
              </button>
              <p className="text-center text-[11px] sm:text-xs text-slate-400 mt-4 sm:mt-5 font-medium leading-relaxed">Your information is secure and will remain strictly confidential with Suhara Foreign Employment Agency.</p>
            </div>

          </form>

        </div>
      </div>

      {/* Sticky Submit Button on Mobile (Suppressed while virtual keyboard is active) */}
      {showStickySubmit && !isInputFocused && !submissionSuccess && (
        <div className="sm:hidden sticky-submit-bar animate-in fade-in duration-200">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => submitRef.current?.querySelector('button')?.click()}
            className="w-full bg-[#1e40af] active:bg-blue-900 text-white font-bold text-base py-3.5 px-6 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 shadow-lg disabled:opacity-70 touch-manipulation active:scale-[0.98]"
          >
            {isSubmitting ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Submitting...</>
            ) : (
              <><Send className="w-4 h-4" /> Submit Registration</>
            )}
          </button>
        </div>
      )}

      {/* Application Tracking Modal */}
      <ApplicationTrackModal
        isOpen={isTrackModalOpen}
        onClose={() => setIsTrackModalOpen(false)}
      />

    </div>
  );
}
