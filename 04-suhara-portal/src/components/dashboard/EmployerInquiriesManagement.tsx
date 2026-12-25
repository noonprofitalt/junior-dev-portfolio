import React, { useState } from 'react';
import { 
  Building2, Search, Mail, Phone, 
  Send, Trash2, Calendar, FileText, Briefcase,
  ShieldAlert, MessageCircle
} from 'lucide-react';
import { useEmployerInquiries, type EmployerInquiry } from '../../hooks/useEmployerInquiries';
import { useToast } from '../ui/Toast';
import { generateEmployerReport, exportEmployersToCSV } from '../../utils/reportUtils';
import type { UserRole } from '../../utils/permissions';

export function EmployerInquiriesManagement({ userRole = 'Admin' }: { userRole?: UserRole }) {
  const isAdmin = userRole === 'Admin';
  const { inquiries, loading, updateStatus, deleteInquiry } = useEmployerInquiries();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const { showToast } = useToast();

  const filteredInquiries = inquiries.filter(inq => {
    const matchesSearch = 
      inq.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inq.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inq.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inq.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'All' || inq.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: EmployerInquiry['status']) => {
    switch (status) {
      case 'New': return 'bg-blue-50 text-blue-600 border-blue-100';
      case 'Contacted': return 'bg-amber-50 text-amber-600 border-amber-100';
      case 'Meeting': return 'bg-violet-50 text-violet-600 border-violet-100';
      case 'Proposal': return 'bg-indigo-50 text-indigo-600 border-indigo-100';
      case 'Closed': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
      default: return 'bg-slate-100 text-slate-600 border-slate-200/80';
    }
  };

  const getEnquiryTypeLabel = (type: string) => {
    switch(type) {
        case 'hire': return 'Staffing / Hiring';
        case 'partnership': return 'Strategic Partnership';
        case 'other': return 'General Inquiry';
        default: return type;
    }
  };

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isAdmin) {
      showToast('Restricted: Staff members cannot delete employer inquiries', 'error');
      return;
    }
    if(window.confirm('Delete this inquiry?')) {
        deleteInquiry(id);
        showToast('Enquiry deleted', 'success');
    }
  };

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center max-w-md mx-auto min-h-[400px]">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center mb-4 text-rose-600 shadow-xs">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-base font-semibold text-slate-900 mb-1">Access Restricted</h2>
        <p className="text-xs text-slate-500 mb-4 leading-relaxed">
          B2B employer contracts, partner communications, and business inquiries are strictly restricted to Agency Administrators (Anu Madam).
        </p>
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
          Staff Account: Read-only candidate operations only
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 bg-white rounded-lg border border-slate-200/80">
        <div className="animate-spin w-6 h-6 border-2 border-slate-300 border-t-slate-900 rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4 fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-slate-400" />
            Employer Inquiries
          </h2>
          <p className="text-xs text-slate-400 mt-0.5 ml-6">Manage client requests and partnerships</p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Search company, name, or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 h-9 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:border-blue-500 focus:bg-white outline-none transition-colors placeholder:text-slate-400"
          />
        </div>
        <div className="flex gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 outline-none focus:border-blue-500 cursor-pointer"
          >
            <option value="All">All Statuses</option>
            <option value="New">New</option>
            <option value="Contacted">Contacted</option>
            <option value="Meeting">Meeting</option>
            <option value="Proposal">Proposal</option>
            <option value="Closed">Closed</option>
          </select>
          {isAdmin && (
            <>
              <button
                onClick={() => { exportEmployersToCSV(filteredInquiries); showToast('CSV exported', 'success'); }}
                className="h-9 px-3.5 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                CSV
              </button>
              <button
                onClick={() => { generateEmployerReport(filteredInquiries); showToast('PDF exported', 'success'); }}
                className="h-9 px-3.5 bg-[#1d4076] hover:bg-[#255093] text-white rounded-xl text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <FileText className="w-3.5 h-3.5" /> PDF
              </button>
            </>
          )}
        </div>
      </div>

      {/* Grid */}
      {filteredInquiries.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-lg border border-slate-200/80">
          <Building2 className="w-10 h-10 text-slate-200/80 mx-auto mb-3" />
          <h3 className="text-base font-medium text-slate-900">No inquiries found</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            {searchTerm || statusFilter !== 'All' 
              ? "No results match your filters." 
              : "Employer inquiries will appear here."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredInquiries.map((inq) => (
            <div key={inq.id} className="bg-white rounded-lg border border-slate-200/80 overflow-hidden flex flex-col hover:border-slate-300 transition-colors group">
                <div className="p-4 flex-1 flex flex-col">
                    <div className="flex justify-between items-start mb-3">
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 bg-slate-100 text-slate-500 rounded-md flex items-center justify-center text-sm font-medium">
                                {inq.company.charAt(0).toUpperCase()}
                            </div>
                            <div>
                                <h3 className="text-sm font-medium text-slate-900 leading-tight line-clamp-1">{inq.company}</h3>
                                <p className="text-[11px] text-slate-400">{getEnquiryTypeLabel(inq.enquiryType)}</p>
                            </div>
                        </div>
                        <select 
                            value={inq.status}
                            onChange={(e) => updateStatus(inq.id, e.target.value as EmployerInquiry['status'])}
                            className={`px-2 py-0.5 text-[10px] font-medium rounded-md border ${getStatusColor(inq.status)} outline-none cursor-pointer appearance-none text-center`}
                            style={{ WebkitAppearance: 'none' }}
                        >
                            <option value="New">New</option>
                            <option value="Contacted">Contacted</option>
                            <option value="Meeting">Meeting</option>
                            <option value="Proposal">Proposal</option>
                            <option value="Closed">Closed</option>
                        </select>
                    </div>

                    <div className="space-y-1.5 mt-1 flex-1">
                        <div className="flex items-center gap-2 text-xs text-slate-600">
                            <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                            {inq.firstName} {inq.lastName}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-600">
                            <Mail className="w-3.5 h-3.5 text-slate-400" />
                            <a href={`mailto:${inq.email}`} className="hover:text-slate-900 truncate">{inq.email}</a>
                        </div>
                        {inq.phone && (
                            <div className="flex items-center gap-2 text-xs text-slate-600">
                                <Phone className="w-3.5 h-3.5 text-slate-400" />
                                <a href={`tel:${inq.phone}`} className="hover:text-slate-900">{inq.phone}</a>
                            </div>
                        )}
                        <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-2">
                            <Calendar className="w-3 h-3" />
                            {new Date(inq.date).toLocaleDateString()}
                        </div>
                    </div>

                    <div className="mt-3 p-2.5 bg-slate-50 rounded-md border border-slate-100">
                        <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">
                            "{inq.message}"
                        </p>
                    </div>
                </div>

                <div className="border-t border-slate-100 bg-slate-50 p-3 flex justify-between items-center gap-2">
                    <button 
                        onClick={(e) => handleDelete(inq.id, e)}
                        className="p-1.5 text-slate-400 hover:text-red-500 rounded-md transition-colors"
                        title="Delete inquiry"
                    >
                        <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <div className="flex items-center gap-2">
                        {inq.phone && (
                            <a
                                href={`https://wa.me/${inq.phone.replace(/\D/g, '')}?text=${encodeURIComponent(
                                    `Hello ${inq.firstName}, thank you for contacting Suhara Foreign Employment Agency (SLBFE L.L. 2185) regarding recruitment for ${inq.company}. I am contacting you directly from our executive recruitment desk.`
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2.5 py-1.5 text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-600 hover:text-white rounded-md transition-colors flex items-center gap-1.5"
                                title="Chat on WhatsApp"
                            >
                                <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                            </a>
                        )}
                        <a 
                            href={`mailto:${inq.email}?subject=Re: Inquiry for ${encodeURIComponent(inq.company)} - Suhara Foreign Employment Agency`}
                            className="px-3 py-1.5 text-xs font-medium bg-white text-slate-700 border border-slate-200/80 rounded-md hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-colors flex items-center gap-1.5"
                        >
                            <Send className="w-3 h-3" /> Email
                        </a>
                    </div>
                </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
