import React, { useState, useEffect } from 'react';
import { X, Calendar, CheckSquare, AlertCircle, Upload, FileText, Image as ImageIcon, Briefcase, FileSearch, Send, CheckCircle, ShieldCheck } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { ApplicationStatus } from '../types';

interface LeadCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
}

// Enterprise Validation Schema
const applicationSchema = z.object({
  firstName: z.string().min(2, "First name is required").max(50),
  lastName: z.string().min(2, "Last name is required").max(50),
  nic: z.string().regex(/^[0-9]{9}[vVxX]|[0-9]{12}$/, "Invalid Sri Lankan NIC format"),
  dob: z.string().min(1, "Date of birth is required"),
  age: z.string(),
  gender: z.enum(["Male", "Female"], { message: "Please select a gender" }),
  telephone: z.string().regex(/^\+?[0-9\s\-()]{9,15}$/, "Valid telephone number required"),
  whatsapp: z.string().regex(/^\+?[0-9\s\-()]{9,15}$/, "Valid WhatsApp number required"),
  email: z.string().email("Invalid email format").optional().or(z.literal('')),
  address: z.string().min(5, "Full address is required"),
  city: z.string().min(2, "City is required"),
  educationLevel: z.string().min(1, "Highest education level is required"),
  hasPassport: z.boolean(),
  hasWorkingExperience: z.boolean(),
});

type ApplicationFormValues = z.infer<typeof applicationSchema>;

const LeadCaptureModal: React.FC<LeadCaptureModalProps> = ({ isOpen, onClose }) => {
  const [status, setStatus] = useState<ApplicationStatus>(ApplicationStatus.IDLE);
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [passportFile, setPassportFile] = useState<File | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors }
  } = useForm<ApplicationFormValues>({
    resolver: zodResolver(applicationSchema),
    mode: "onBlur",
    defaultValues: {
      hasPassport: false,
      hasWorkingExperience: false
    }
  });

  const dobValue = watch("dob");

  // Reset form when modal closes
  useEffect(() => {
    if (!isOpen) {
      reset();
      setCvFile(null);
      setPassportFile(null);
      setStatus(ApplicationStatus.IDLE);
    }
  }, [isOpen, reset]);

  // Auto-calculate Age based on strict DOB parsing
  useEffect(() => {
    if (dobValue) {
      const birthDate = new Date(dobValue);
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const m = today.getMonth() - birthDate.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      setValue("age", age.toString(), { shouldValidate: true });
    }
  }, [dobValue, setValue]);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, fieldName: 'cv' | 'passport') => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const validTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/jpeg', 'image/png'];

      if (!validTypes.includes(file.type)) {
        alert("Invalid file format. Please upload PDF, Word Document, JPG, or PNG.");
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        alert("File limit exceeded. Upload must be under 5MB.");
        return;
      }

      if (fieldName === 'cv') setCvFile(file);
      else setPassportFile(file);
    }
  };

  const onSubmit = async (data: ApplicationFormValues) => {
    setStatus(ApplicationStatus.SUBMITTING);

    try {
      console.log("Secure Payload:", data);
      console.log("Documents:", { cv: cvFile?.name, passport: passportFile?.name });

      // Simulate enterprise backend processing API
      await new Promise(resolve => setTimeout(resolve, 2000));

      setStatus(ApplicationStatus.SUCCESS);

      setTimeout(() => {
        onClose();
      }, 4000);
    } catch (error) {
      setStatus(ApplicationStatus.ERROR);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      {/* Heavy Blur Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/80 backdrop-blur-md transition-opacity"
        onClick={onClose}
      ></div>

      {/* Modal Card */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl my-8 flex flex-col max-h-[92vh] border border-slate-200 overflow-hidden">

        {/* Enterprise Header - Fixed */}
        <div className="flex justify-between items-start p-6 bg-slate-900 border-b border-primary-800 z-10 shrink-0">
          <div className="text-white">
            <h2 className="text-2xl font-bold font-heading mb-1 flex items-center gap-2">
              <Briefcase size={24} className="text-primary-400" />
              Candidate Profile Registry
            </h2>
            <p className="text-slate-400 text-sm font-medium">
              SLBFE Approved Database Entry. All fields marked with (*) are required.
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-2 hover:bg-slate-800 rounded-full transition-colors flex-shrink-0"
          >
            <X size={24} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto w-full p-6 md:p-8 bg-slate-50">
          {status === ApplicationStatus.SUCCESS ? (
            <div className="flex flex-col items-center justify-center py-16 text-center animate-in fade-in duration-500">
              <div className="w-24 h-24 bg-green-50 border-2 border-green-200 rounded-full flex items-center justify-center text-green-500 mb-6 shadow-inner">
                <CheckCircle size={48} />
              </div>
              <h3 className="text-3xl font-bold text-slate-900 mb-3 font-heading">Application Securely Logged</h3>
              <p className="text-slate-600 max-w-md mx-auto leading-relaxed">
                Thank you. Your profile has been securely uploaded to our recruitment portal. Our talent acquisition team will review your credentials.
              </p>
              <div className="mt-8 inline-flex items-center gap-2 px-4 py-2 bg-slate-100 rounded-full text-sm font-bold text-slate-500">
                <CheckSquare size={16} /> Reference code generated
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">

              {/* Error Alert */}
              {status === ApplicationStatus.ERROR && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3 text-red-700 animate-in fade-in">
                  <AlertCircle className="w-6 h-6 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold">Transmission Failed</h4>
                    <p className="text-sm mt-1">Our servers could not process the request. Please verify your connection and try again.</p>
                  </div>
                </div>
              )}

              {/* Group 1: Personal Identification */}
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <h4 className="text-lg font-bold text-slate-800 mb-4 font-heading border-b border-slate-100 pb-2 flex items-center gap-2">
                  <span className="bg-primary-100 text-primary-700 w-6 h-6 rounded flex items-center justify-center text-xs">1</span>
                  Personal Identification
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">First Name <span className="text-red-500">*</span></label>
                    <input
                      {...register("firstName")}
                      type="text"
                      className={`w-full px-4 py-3 rounded-lg border focus:ring-2 outline-none transition-all ${errors.firstName ? 'border-red-400 focus:border-red-500 focus:ring-red-100 bg-red-50' : 'border-slate-300 focus:border-primary-500 focus:ring-primary-100 bg-slate-50 hover:bg-white'}`}
                    />
                    {errors.firstName && <p className="mt-1 text-xs text-red-500 flex items-center gap-1"><AlertCircle size={12} /> {errors.firstName.message}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Last Name <span className="text-red-500">*</span></label>
                    <input
                      {...register("lastName")}
                      type="text"
                      className={`w-full px-4 py-3 rounded-lg border focus:ring-2 outline-none transition-all ${errors.lastName ? 'border-red-400 focus:border-red-500 focus:ring-red-100 bg-red-50' : 'border-slate-300 focus:border-primary-500 focus:ring-primary-100 bg-slate-50 hover:bg-white'}`}
                    />
                    {errors.lastName && <p className="mt-1 text-xs text-red-500 flex items-center gap-1"><AlertCircle size={12} /> {errors.lastName.message}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">NIC Number <span className="text-red-500">*</span></label>
                    <input
                      {...register("nic")}
                      type="text"
                      placeholder="e.g. 199012345678"
                      className={`w-full px-4 py-3 rounded-lg border focus:ring-2 outline-none transition-all uppercase ${errors.nic ? 'border-red-400 focus:border-red-500 focus:ring-red-100 bg-red-50' : 'border-slate-300 focus:border-primary-500 focus:ring-primary-100 bg-slate-50 hover:bg-white'}`}
                    />
                    {errors.nic && <p className="mt-1 text-xs text-red-500 flex items-center gap-1"><AlertCircle size={12} /> {errors.nic.message}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Date of Birth <span className="text-red-500">*</span></label>
                    <div className="relative">
                      <input
                        {...register("dob")}
                        type="date"
                        className={`w-full px-4 py-3 rounded-lg border focus:ring-2 outline-none transition-all ${errors.dob ? 'border-red-400 focus:border-red-500 focus:ring-red-100 bg-red-50' : 'border-slate-300 focus:border-primary-500 focus:ring-primary-100 bg-slate-50 hover:bg-white'}`}
                      />
                    </div>
                    {errors.dob && <p className="mt-1 text-xs text-red-500 flex items-center gap-1"><AlertCircle size={12} /> {errors.dob.message}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Age</label>
                    <input
                      {...register("age")}
                      type="text"
                      readOnly
                      className="w-full px-4 py-3 rounded-lg border border-slate-200 bg-slate-100 text-slate-500 cursor-not-allowed outline-none font-medium"
                      placeholder="Auto"
                    />
                  </div>
                </div>
              </div>

              {/* Group 2: Contact Information */}
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <h4 className="text-lg font-bold text-slate-800 mb-4 font-heading border-b border-slate-100 pb-2 flex items-center gap-2">
                  <span className="bg-primary-100 text-primary-700 w-6 h-6 rounded flex items-center justify-center text-xs">2</span>
                  Contact Details
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Telephone <span className="text-red-500">*</span></label>
                    <input
                      {...register("telephone")}
                      type="tel"
                      className={`w-full px-4 py-3 rounded-lg border focus:ring-2 outline-none transition-all ${errors.telephone ? 'border-red-400 focus:border-red-500 focus:ring-red-100 bg-red-50' : 'border-slate-300 focus:border-primary-500 focus:ring-primary-100 bg-slate-50 hover:bg-white'}`}
                    />
                    {errors.telephone && <p className="mt-1 text-xs text-red-500 flex items-center gap-1"><AlertCircle size={12} /> {errors.telephone.message}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">WhatsApp <span className="text-red-500">*</span></label>
                    <input
                      {...register("whatsapp")}
                      type="tel"
                      className={`w-full px-4 py-3 rounded-lg border focus:ring-2 outline-none transition-all ${errors.whatsapp ? 'border-red-400 focus:border-red-500 focus:ring-red-100 bg-red-50' : 'border-slate-300 focus:border-primary-500 focus:ring-primary-100 bg-slate-50 hover:bg-white'}`}
                    />
                    {errors.whatsapp && <p className="mt-1 text-xs text-red-500 flex items-center gap-1"><AlertCircle size={12} /> {errors.whatsapp.message}</p>}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Email Address</label>
                    <input
                      {...register("email")}
                      type="email"
                      className={`w-full px-4 py-3 rounded-lg border focus:ring-2 outline-none transition-all ${errors.email ? 'border-red-400 focus:border-red-500 focus:ring-red-100 bg-red-50' : 'border-slate-300 focus:border-primary-500 focus:ring-primary-100 bg-slate-50 hover:bg-white'}`}
                    />
                    {errors.email && <p className="mt-1 text-xs text-red-500 flex items-center gap-1"><AlertCircle size={12} /> {errors.email.message}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">City / Hometown <span className="text-red-500">*</span></label>
                    <input
                      {...register("city")}
                      type="text"
                      className={`w-full px-4 py-3 rounded-lg border focus:ring-2 outline-none transition-all ${errors.city ? 'border-red-400 focus:border-red-500 focus:ring-red-100 bg-red-50' : 'border-slate-300 focus:border-primary-500 focus:ring-primary-100 bg-slate-50 hover:bg-white'}`}
                    />
                    {errors.city && <p className="mt-1 text-xs text-red-500 flex items-center gap-1"><AlertCircle size={12} /> {errors.city.message}</p>}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Residential Address <span className="text-red-500">*</span></label>
                  <input
                    {...register("address")}
                    type="text"
                    className={`w-full px-4 py-3 rounded-lg border focus:ring-2 outline-none transition-all ${errors.address ? 'border-red-400 focus:border-red-500 focus:ring-red-100 bg-red-50' : 'border-slate-300 focus:border-primary-500 focus:ring-primary-100 bg-slate-50 hover:bg-white'}`}
                  />
                  {errors.address && <p className="mt-1 text-xs text-red-500 flex items-center gap-1"><AlertCircle size={12} /> {errors.address.message}</p>}
                </div>
              </div>

              {/* Group 3: Qualifications */}
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                <h4 className="text-lg font-bold text-slate-800 mb-4 font-heading border-b border-slate-100 pb-2 flex items-center gap-2">
                  <span className="bg-primary-100 text-primary-700 w-6 h-6 rounded flex items-center justify-center text-xs">3</span>
                  Qualifications & Documentation
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Highest Education Level <span className="text-red-500">*</span></label>
                    <select
                      {...register("educationLevel")}
                      className={`w-full px-4 py-3 rounded-lg border focus:ring-2 outline-none transition-all ${errors.educationLevel ? 'border-red-400 focus:border-red-500 focus:ring-red-100 bg-red-50' : 'border-slate-300 focus:border-primary-500 focus:ring-primary-100 bg-slate-50 hover:bg-white'}`}
                    >
                      <option value="">Select Level</option>
                      <option value="O/L">G.C.E O/L</option>
                      <option value="A/L">G.C.E A/L</option>
                      <option value="Diploma">Diploma / NVQ</option>
                      <option value="Degree">Bachelor's Degree</option>
                      <option value="Masters">Master's Degree</option>
                      <option value="Other">Other Certificate</option>
                    </select>
                    {errors.educationLevel && <p className="mt-1 text-xs text-red-500 flex items-center gap-1"><AlertCircle size={12} /> {errors.educationLevel.message}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Biological Gender <span className="text-red-500">*</span></label>
                    <select
                      {...register("gender")}
                      className={`w-full px-4 py-3 rounded-lg border focus:ring-2 outline-none transition-all ${errors.gender ? 'border-red-400 focus:border-red-500 focus:ring-red-100 bg-red-50' : 'border-slate-300 focus:border-primary-500 focus:ring-primary-100 bg-slate-50 hover:bg-white'}`}
                    >
                      <option value="">Select Gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                    {errors.gender && <p className="mt-1 text-xs text-red-500 flex items-center gap-1"><AlertCircle size={12} /> {errors.gender.message}</p>}
                  </div>
                </div>

                {/* Document Upload Section */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
                  {/* CV Upload */}
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Resume / CV</label>
                    <label className="flex-grow cursor-pointer group block">
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                        onChange={(e) => handleFileChange(e, 'cv')}
                        className="hidden"
                      />
                      <div className={`flex flex-col items-center justify-center w-full px-4 py-6 border-2 border-dashed rounded-xl transition-all ${cvFile ? 'border-green-500 bg-green-50 shadow-inner' : 'border-slate-300 group-hover:border-primary-500 group-hover:bg-primary-50 bg-slate-50 hover:shadow-md'}`}>
                        {cvFile ? <CheckCircle size={28} className="text-green-500 mb-2" /> : <FileText size={28} className="text-slate-400 mb-2 group-hover:text-primary-500" />}
                        <span className={`text-sm font-semibold text-center truncate w-full ${cvFile ? 'text-green-700' : 'text-slate-600'}`}>
                          {cvFile ? cvFile.name : "Tap to browse files"}
                        </span>
                        <span className="text-xs text-slate-400 mt-1">PDF, Word, or Image</span>
                      </div>
                    </label>
                  </div>

                  {/* Passport Upload */}
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Passport Data Page</label>
                    <label className="flex-grow cursor-pointer group block">
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={(e) => handleFileChange(e, 'passport')}
                        className="hidden"
                      />
                      <div className={`flex flex-col items-center justify-center w-full px-4 py-6 border-2 border-dashed rounded-xl transition-all ${passportFile ? 'border-green-500 bg-green-50 shadow-inner' : 'border-slate-300 group-hover:border-primary-500 group-hover:bg-primary-50 bg-slate-50 hover:shadow-md'}`}>
                        {passportFile ? <CheckCircle size={28} className="text-green-500 mb-2" /> : <ImageIcon size={28} className="text-slate-400 mb-2 group-hover:text-primary-500" />}
                        <span className={`text-sm font-semibold text-center truncate w-full ${passportFile ? 'text-green-700' : 'text-slate-600'}`}>
                          {passportFile ? passportFile.name : "Tap to browse files"}
                        </span>
                        <span className="text-xs text-slate-400 mt-1">Clear Scan or Photo</span>
                      </div>
                    </label>
                  </div>
                </div>

                {/* Checkboxes */}
                <div className="flex flex-col sm:flex-row gap-4 sm:gap-8 pt-2 pb-2">
                  <label className="flex items-center space-x-3 cursor-pointer group">
                    <input
                      type="checkbox"
                      {...register("hasPassport")}
                      className="w-5 h-5 text-primary-600 border-gray-300 rounded focus:ring-primary-500 transition-colors"
                    />
                    <span className="text-slate-700 font-medium group-hover:text-primary-700 transition-colors">I possess a valid passport</span>
                  </label>
                  <label className="flex items-center space-x-3 cursor-pointer group">
                    <input
                      type="checkbox"
                      {...register("hasWorkingExperience")}
                      className="w-5 h-5 text-primary-600 border-gray-300 rounded focus:ring-primary-500 transition-colors"
                    />
                    <span className="text-slate-700 font-medium group-hover:text-primary-700 transition-colors">I possess related work experience</span>
                  </label>
                </div>
              </div>

              {/* Submit Section */}
              <div className="pt-2 sticky bottom-0 bg-slate-50 border-t border-slate-200 mt-4 rounded-xl">
                <button
                  type="submit"
                  disabled={status === ApplicationStatus.SUBMITTING}
                  className="w-full bg-primary-700 text-white font-bold text-lg py-5 rounded-xl hover:bg-primary-800 transition-all shadow-xl shadow-primary-700/30 disabled:opacity-70 disabled:shadow-none font-heading uppercase tracking-wide flex items-center justify-center gap-3 relative overflow-hidden"
                >
                  {status === ApplicationStatus.SUBMITTING ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      Processing Verification...
                    </>
                  ) : (
                    <>
                      Submit Application <Send size={20} />
                    </>
                  )}
                  {status === ApplicationStatus.SUBMITTING && (
                    <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
                  )}
                </button>
                <p className="text-center text-xs font-semibold text-slate-400 mt-4 uppercase tracking-wider flex items-center justify-center gap-1"><ShieldCheck size={14} /> 256-bit Secure Transit Payload</p>
              </div>

            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default LeadCaptureModal;