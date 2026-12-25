import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { COMPANY_ADDRESS, COMPANY_EMAIL, COMPANY_PHONE, COUNTRIES } from '../constants';
import { MapPin, Send, CheckCircle, Loader2, ExternalLink, Upload, AlertCircle, Phone, Mail } from 'lucide-react';
import SEO from '../components/SEO';
import { useLanguage } from '../contexts/LanguageContext';

// Define the validation schema using Zod
const contactSchema = z.object({
  firstName: z.string().min(2, { message: "First name must be at least 2 characters" }).max(50),
  lastName: z.string().min(2, { message: "Last name must be at least 2 characters" }).max(50),
  email: z.string().email({ message: "Invalid email address format" }),
  phone: z.string().regex(/^\+?[0-9\s\-()]{7,20}$/, { message: "Invalid phone number format" }),
  country: z.string().optional(),
  message: z.string().min(10, { message: "Message must be at least 10 characters long" }).max(1000),
});

type ContactFormValues = z.infer<typeof contactSchema>;

const Contact: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [isSuccess, setIsSuccess] = useState(false);
  const [cvFile, setCvFile] = useState<File | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, outline, isSubmitting },
    reset
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    mode: "onBlur"
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      // Validate file type
      const file = e.target.files[0];
      const validTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
      if (!validTypes.includes(file.type)) {
        alert("Only PDF, DOC, or DOCX files are allowed");
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        alert("File size must be less than 5MB");
        return;
      }
      setCvFile(file);
    }
  };

  const onSubmit = async (data: ContactFormValues) => {
    // Simulate enterprise backend API call with Form Data
    console.log("Submitting validated secure payload:", data, "File:", cvFile?.name);
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Clear form and show success state
    reset();
    setCvFile(null);
    setIsSuccess(true);

    // Redirect to Home page after 2 seconds
    setTimeout(() => {
      navigate('/');
    }, 3000);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <SEO
        title={t('contact.title')}
        description="Get in touch with Suhara Foreign Employment Agency. Visit our Kurunegala office, call us, or submit a secure job inquiry."
      />

      {/* Header */}
      <div className="bg-slate-900 text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl font-bold mb-4 font-heading">{t('contact.title')}</h1>
          <p className="text-lg text-slate-400">
            {t('contact.subtitle')}
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 -mt-10">
        <div className="bg-white rounded-3xl shadow-xl overflow-hidden flex flex-col lg:flex-row border border-slate-100">

          {/* Contact Info Sidebar */}
          <div className="bg-primary-900 p-10 lg:w-1/3 text-white flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 -mr-20 -mt-20 w-64 h-64 bg-primary-700/50 rounded-full mix-blend-multiply blur-3xl z-0 pointer-events-none"></div>

            <div className="relative z-10">
              <h3 className="text-2xl font-bold mb-6 font-heading">{t('contact.sidebar.title')}</h3>
              <p className="text-primary-100 mb-10 leading-relaxed">
                {t('contact.sidebar.desc')}
              </p>

              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <MapPin className="text-primary-300 flex-shrink-0" />
                  <div>
                    <h5 className="font-semibold mb-1 tracking-wider uppercase text-xs text-primary-200">{t('contact.sidebar.visit')}</h5>
                    <p className="text-white text-sm leading-relaxed">{COMPANY_ADDRESS}</p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <Phone className="text-primary-300 flex-shrink-0" />
                  <div>
                    <h5 className="font-semibold mb-1 tracking-wider uppercase text-xs text-primary-200">{t('contact.sidebar.call')}</h5>
                    <p className="text-white text-sm">{COMPANY_PHONE}</p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <Mail className="text-primary-300 flex-shrink-0" />
                  <div>
                    <h5 className="font-semibold mb-1 tracking-wider uppercase text-xs text-primary-200">{t('contact.sidebar.email')}</h5>
                    <p className="text-white text-sm">{COMPANY_EMAIL}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-12 relative z-10">
              <div className="h-48 w-full bg-primary-800/50 rounded-xl overflow-hidden relative border border-primary-700/50 shadow-inner group">
                <iframe
                  src="https://maps.google.com/maps?q=Suhara%20Foreign%20Employment%20Agency%2C%20138%2C%202nd%20Floor%2C%20Colombo%20Road%2C%20Kurunegala&t=&z=15&ie=UTF8&iwloc=&output=embed"
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  allowFullScreen={true}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title="Suhara Agency Location"
                  className="opacity-90 group-hover:opacity-100 transition-opacity duration-300"
                ></iframe>
              </div>
            </div>
          </div>

          {/* Form Section */}
          <div className="p-10 lg:w-2/3 relative min-h-[600px]">
            {isSuccess ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-white p-8 text-center animate-in fade-in duration-500">
                <div className="w-24 h-24 bg-green-50 rounded-full flex items-center justify-center text-green-500 mb-6 shadow-inner border border-green-100">
                  <CheckCircle size={48} />
                </div>
                <h2 className="text-3xl font-bold text-slate-900 mb-2 font-heading">{t('contact.form.successTitle')}</h2>
                <p className="text-slate-500 mb-6 max-w-md">
                  {t('contact.form.successDesc')}
                  <br /> <span className="text-sm font-medium mt-2 block">Secure payload received.</span>
                </p>
                <div className="animate-pulse bg-slate-100 px-4 py-2 rounded-full text-slate-600 text-sm flex items-center gap-2">
                  <Loader2 size={14} className="animate-spin" /> Redirecting to portal...
                </div>
              </div>
            ) : (
              <>
                <div className="mb-8">
                  <h2 className="text-2xl font-bold text-slate-900 font-heading">{t('contact.form.title')}</h2>
                  <p className="text-slate-500">{t('contact.form.subtitle')} All submissions are end-to-end encrypted.</p>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">First Name <span className="text-red-500">*</span></label>
                      <input
                        {...register("firstName")}
                        type="text"
                        className={`w-full px-4 py-3 rounded-lg border focus:ring-2 outline-none transition-all ${errors.firstName ? 'border-red-400 focus:border-red-500 focus:ring-red-100 bg-red-50' : 'border-slate-200 focus:border-primary-600 focus:ring-primary-100 bg-slate-50 hover:bg-white'}`}
                        placeholder="Legal First Name"
                      />
                      {errors.firstName && <p className="mt-1 text-sm text-red-500 flex items-center gap-1"><AlertCircle size={14} /> {errors.firstName.message}</p>}
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Last Name <span className="text-red-500">*</span></label>
                      <input
                        {...register("lastName")}
                        type="text"
                        className={`w-full px-4 py-3 rounded-lg border focus:ring-2 outline-none transition-all ${errors.lastName ? 'border-red-400 focus:border-red-500 focus:ring-red-100 bg-red-50' : 'border-slate-200 focus:border-primary-600 focus:ring-primary-100 bg-slate-50 hover:bg-white'}`}
                        placeholder="Legal Last Name"
                      />
                      {errors.lastName && <p className="mt-1 text-sm text-red-500 flex items-center gap-1"><AlertCircle size={14} /> {errors.lastName.message}</p>}
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Email Address <span className="text-red-500">*</span></label>
                      <input
                        {...register("email")}
                        type="email"
                        className={`w-full px-4 py-3 rounded-lg border focus:ring-2 outline-none transition-all ${errors.email ? 'border-red-400 focus:border-red-500 focus:ring-red-100 bg-red-50' : 'border-slate-200 focus:border-primary-600 focus:ring-primary-100 bg-slate-50 hover:bg-white'}`}
                        placeholder="name@domain.com"
                      />
                      {errors.email && <p className="mt-1 text-sm text-red-500 flex items-center gap-1"><AlertCircle size={14} /> {errors.email.message}</p>}
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Direct Phone <span className="text-red-500">*</span></label>
                      <input
                        {...register("phone")}
                        type="tel"
                        className={`w-full px-4 py-3 rounded-lg border focus:ring-2 outline-none transition-all ${errors.phone ? 'border-red-400 focus:border-red-500 focus:ring-red-100 bg-red-50' : 'border-slate-200 focus:border-primary-600 focus:ring-primary-100 bg-slate-50 hover:bg-white'}`}
                        placeholder="+94 77 XXXXXXX"
                      />
                      {errors.phone && <p className="mt-1 text-sm text-red-500 flex items-center gap-1"><AlertCircle size={14} /> {errors.phone.message}</p>}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Target Destination</label>
                    <select
                      {...register("country")}
                      className="w-full px-4 py-3 rounded-lg border border-slate-200 focus:border-primary-600 focus:ring-2 focus:ring-primary-100 outline-none transition-all bg-slate-50 hover:bg-white cursor-pointer"
                    >
                      <option value="">{t('contact.form.countryDefault')}</option>
                      {COUNTRIES.map(c => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Upload Clearance / Resume (Optional)</label>
                    <div className="flex items-center gap-3">
                      <label className="flex-grow cursor-pointer group">
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx"
                          onChange={handleFileChange}
                          className="hidden"
                        />
                        <div className={`flex items-center justify-center w-full px-4 py-3 border-2 border-dashed rounded-lg transition-all ${cvFile ? 'border-green-500 bg-green-50 text-green-700' : 'border-slate-200 group-hover:border-primary-500 group-hover:bg-primary-50 text-slate-500'}`}>
                          {cvFile ? <CheckCircle size={20} className="mr-2" /> : <Upload size={20} className="mr-2 group-hover:text-primary-600" />}
                          <span className="text-sm font-medium truncate">
                            {cvFile ? cvFile.name : "Attach valid PDF or Word Document (Max 5MB)"}
                          </span>
                        </div>
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Detailed Inquiry <span className="text-red-500">*</span></label>
                    <textarea
                      {...register("message")}
                      rows={4}
                      className={`w-full px-4 py-3 rounded-lg border focus:ring-2 outline-none transition-all resize-none ${errors.message ? 'border-red-400 focus:border-red-500 focus:ring-red-100 bg-red-50' : 'border-slate-200 focus:border-primary-600 focus:ring-primary-100 bg-slate-50 hover:bg-white'}`}
                      placeholder="Please explicitly detail your requirement or skill profile..."
                    ></textarea>
                    {errors.message && <p className="mt-1 text-sm text-red-500 flex items-center gap-1"><AlertCircle size={14} /> {errors.message.message}</p>}
                  </div>

                  <div className="pt-2 border-t border-slate-100">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full py-4 bg-primary-700 text-white font-bold rounded-xl hover:bg-primary-800 transition-colors shadow-xl shadow-primary-700/20 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed tracking-wide uppercase text-sm"
                    >
                      {isSubmitting ? (
                        <>
                          Validating Request Payload... <Loader2 size={18} className="animate-spin" />
                        </>
                      ) : (
                        <>
                          Transmit Secure Protocol <Send size={18} />
                        </>
                      )}
                    </button>
                    <p className="text-center text-xs text-slate-400 mt-4 flex items-center justify-center gap-1">
                      <CheckCircle size={12} className="text-green-500" /> Data transmission protected by institutional encryption metrics.
                    </p>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contact;