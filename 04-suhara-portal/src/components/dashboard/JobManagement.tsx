import { useState, useMemo } from 'react';
import {
  Briefcase, MapPin, Plus, Trash2, Edit, Search,
  Eye, EyeOff, AlertTriangle, Building2, DollarSign, Users,
  X, Flame, CheckCircle2, Archive, FileText, ShieldAlert
} from 'lucide-react';
import { useJobManagement } from '../../hooks/useJobManagement';
import { useToast } from '../ui/Toast';
import type { Job } from '../../lib/supabase';
import { Badge } from '../ui/Badge';
import { PERMISSIONS, type UserRole } from '../../utils/permissions';

const INDUSTRIES = [
  'Healthcare & Caregiving', 'Construction & Engineering', 'Hospitality & Culinary',
  'Logistics & Driving', 'General Labor & Factory', 'Oil & Gas', 'IT & Technology',
  'Education', 'Agriculture', 'Security', 'Other'
];

const LOCATIONS = [
  'Croatia', 'Poland', 'Romania', 'Serbia', 'Kuwait', 'Qatar', 'UAE', 'Saudi Arabia',
  'Oman', 'Bahrain', 'Malaysia', 'Singapore', 'Japan', 'South Korea', 'Other'
];

const CURRENCIES = ['USD', 'EUR', 'GBP', 'KWD', 'QAR', 'AED', 'SAR', 'PLN', 'RON', 'HRK', 'RSD'];

type TabFilter = 'all' | 'Published' | 'Draft' | 'Closed';

export function JobManagement({ userRole = 'Admin' }: { userRole?: UserRole }) {
  const isAdmin = userRole === 'Admin';
  const canManage = PERMISSIONS.canCreateJob(userRole);
  const { jobs, loading, stats, createJob, updateJob, deleteJob, toggleStatus } = useJobManagement();
  const { showToast } = useToast();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [activeTab, setActiveTab] = useState<TabFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);

  const [form, setForm] = useState({
    title: '',
    company: 'Suhara Foreign Employment Agency',
    location: '',
    country: '',
    industry: '',
    contract_type: 'Permanent',
    salary: '',
    currency: 'USD',
    vacancies: 1,
    gender: 'Any',
    description: '',
    requirements: '',
    benefits: '',
    status: 'Draft' as Job['status'],
    is_urgent: false,
  });

  const filteredJobs = useMemo(() => {
    let result = jobs;
    if (activeTab !== 'all') {
      result = result.filter(j => j.status === activeTab);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(j =>
        j.title.toLowerCase().includes(q) ||
        j.location.toLowerCase().includes(q) ||
        j.industry.toLowerCase().includes(q) ||
        j.company.toLowerCase().includes(q)
      );
    }
    return result;
  }, [jobs, activeTab, searchQuery]);

  const resetForm = () => {
    setForm({
      title: '',
      company: 'Suhara Foreign Employment Agency',
      location: '',
      country: 'Croatia',
      industry: 'Healthcare & Caregiving',
      contract_type: 'Permanent',
      salary: '',
      currency: 'EUR',
      vacancies: 1,
      gender: 'Any',
      description: '',
      requirements: '',
      benefits: '',
      status: 'Published',
      is_urgent: false,
    });
    setEditingJob(null);
  };

  const handleOpenModal = (job?: Job) => {
    if (job) {
      setEditingJob(job);
      setForm({
        title: job.title || '',
        company: job.company || 'Suhara Foreign Employment Agency',
        location: job.location || '',
        country: job.country || 'Croatia',
        industry: job.industry || 'Healthcare & Caregiving',
        contract_type: job.contract_type || 'Permanent',
        salary: job.salary || '',
        currency: job.currency || 'EUR',
        vacancies: job.vacancies || 1,
        gender: job.gender || 'Any',
        description: job.description || '',
        requirements: Array.isArray(job.requirements) ? job.requirements.join('\n') : (job.requirements || ''),
        benefits: Array.isArray(job.benefits) ? job.benefits.join('\n') : (job.benefits || ''),
        status: job.status || 'Draft',
        is_urgent: !!job.is_urgent,
      });
    } else {
      resetForm();
    }
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingJob) {
        await updateJob(editingJob.id, form);
        showToast(`Job updated successfully`, 'success');
      } else {
        await createJob(form);
        showToast(`Job created successfully`, 'success');
      }
      setIsModalOpen(false);
      resetForm();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to save job', 'error');
    }
  };

  const handleDelete = async (id: string | number) => {
    try {
      await deleteJob(id);
      showToast(`Job deleted`, 'info');
      setDeleteConfirmId(null);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to delete', 'error');
    }
  };

  const handleToggleStatus = async (job: Job) => {
    try {
      const newStatus = await toggleStatus(job.id, job.status);
      showToast(`Status updated to ${newStatus}`, 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to update status', 'error');
    }
  };

  const handleQuickClose = async (job: Job) => {
    try {
      await updateJob(job.id, { status: 'Closed' });
      showToast(`Job closed`, 'info');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to close job', 'error');
    }
  };

  const [modalStep, setModalStep] = useState(0);
  const modalSteps = ['Basic Info', 'Description', 'Requirements & Benefits', 'Settings'];

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center max-w-md mx-auto min-h-[400px]">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center mb-4 text-rose-600 shadow-xs">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-base font-semibold text-slate-900 mb-1">Access Restricted</h2>
        <p className="text-xs text-slate-500 mb-4 leading-relaxed">
          Job vacancies, client quotas, and international job postings are strictly restricted to Agency Administrators (Anu Madam).
        </p>
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
          Staff Account: Read-only candidate operations only
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full fade-in">
      {/* Stats Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 mb-6">
        {[
          { label: 'Total Jobs', value: stats.total, icon: Briefcase },
          { label: 'Published', value: stats.published, icon: Eye },
          { label: 'Drafts', value: stats.draft, icon: EyeOff },
          { label: 'Closed', value: stats.closed, icon: Archive },
          { label: 'Total Vacancies', value: stats.totalVacancies, icon: Users },
          { label: 'Urgent', value: stats.urgent, icon: Flame },
        ].map((s) => (
          <div key={s.label} className="bg-white border border-slate-200/80 rounded-lg p-3 sm:p-4 flex items-center gap-3">
            <div className={`w-8 h-8 rounded-md flex items-center justify-center bg-slate-100 border border-slate-100 text-slate-500 shrink-0`}>
              <s.icon className="w-4 h-4" />
            </div>
            <div>
              <div className="text-lg font-semibold text-slate-900 leading-none">{s.value}</div>
              <div className="text-[10px] font-medium text-slate-500 uppercase tracking-widest mt-1">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Read-Only Staff Indicator Banner */}
      {!canManage && (
        <div className="bg-sky-50 border border-sky-200 text-sky-900 px-4 py-3 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs mb-6 shadow-xs">
          <div className="flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-sky-600 animate-pulse shrink-0" />
            <span className="font-semibold text-sky-900">Job Vacancy Catalog (Staff Reference Mode)</span>
          </div>
          <span className="text-[11px] text-sky-700 bg-sky-100/80 px-2.5 py-1 rounded-lg font-medium self-start sm:self-auto">
            Read-Only: Posting, editing, and publishing restricted to Administrator
          </span>
        </div>
      )}

      {/* Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
          {(['all', 'Published', 'Draft', 'Closed'] as TabFilter[]).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`h-9 px-3.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap border cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                activeTab === tab
                  ? 'bg-[#1d4076] text-white border-[#1d4076] shadow-xs font-semibold'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              <span>{tab === 'all' ? 'All Jobs' : tab}</span>
              <span className={`ml-2 px-2 py-0.5 rounded-full text-[11px] font-semibold ${activeTab === tab ? 'bg-[#10254c] text-sky-200' : 'bg-slate-100 text-slate-500'}`}>
                {tab === 'all' ? stats.total : tab === 'Published' ? stats.published : tab === 'Draft' ? stats.draft : stats.closed}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search roles, locations..."
              className="pl-9 pr-3 h-9 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 transition-colors w-full sm:w-64"
            />
          </div>
          {canManage && (
            <button
              onClick={() => handleOpenModal()}
              className="bg-[#1d4076] hover:bg-[#255093] text-white h-9 px-4 rounded-xl flex items-center gap-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <Plus className="w-4 h-4" /> <span className="hidden sm:inline">New Job</span>
            </button>
          )}
        </div>
      </div>

      {/* Job Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1,2,3,4,5,6].map(i => (
            <div key={i} className="bg-white border border-slate-200/80 rounded-lg p-5 animate-pulse">
              <div className="flex justify-between mb-3"><div className="h-5 bg-slate-100 rounded w-16"></div><div className="h-5 bg-slate-100 rounded w-5"></div></div>
              <div className="h-5 bg-slate-100 rounded w-2/3 mb-2"></div>
              <div className="h-3 bg-slate-100 rounded w-1/3 mb-4"></div>
              <div className="space-y-2 mb-6"><div className="h-3 bg-slate-100 rounded w-3/4"></div><div className="h-3 bg-slate-100 rounded w-1/2"></div></div>
              <div className="flex justify-between pt-4 border-t border-slate-100"><div className="h-6 bg-slate-100 rounded w-20"></div><div className="h-6 bg-slate-100 rounded w-32"></div></div>
            </div>
          ))}
        </div>
      ) : filteredJobs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-slate-50 border border-dashed border-slate-200/80 rounded-lg text-center">
          {searchQuery ? (
            <>
              <Search className="w-8 h-8 text-slate-300 mb-3" />
              <h3 className="text-sm font-medium text-slate-900">No results found</h3>
              <p className="text-slate-500 text-xs mt-1 mb-4">Try adjusting your search filters.</p>
              <button onClick={() => setSearchQuery('')} className="text-slate-600 font-medium hover:text-slate-900 text-xs underline underline-offset-2">Clear Search</button>
            </>
          ) : (
            <>
              <Briefcase className="w-8 h-8 text-slate-300 mb-3" />
              <h3 className="text-sm font-medium text-slate-900">No Jobs Listed</h3>
              <p className="text-slate-500 text-xs mt-1 mb-4 max-w-sm">
                {activeTab !== 'all' ? `There are no ${activeTab.toLowerCase()} jobs to display. Try changing the tab view.` : 'Create a job posting to feature it on the website and attract candidates.'}
              </p>
              <button onClick={() => handleOpenModal()} className="text-blue-600 font-medium hover:text-blue-700 text-xs underline underline-offset-2">Create New Job</button>
            </>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pb-8">
          {filteredJobs.map(job => (
            <div key={job.id} className="bg-white border border-slate-200/80 rounded-lg p-5 flex flex-col group hover:border-slate-300 transition-colors">
              <div className="flex justify-between items-start mb-3">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <Badge variant={job.status === 'Published' ? 'emerald' : job.status === 'Draft' ? 'orange' : 'slate'} size="xs">
                    {job.status}
                  </Badge>
                  {job.is_urgent && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-widest rounded bg-rose-50 text-rose-600 border border-rose-200">
                      URGENT
                    </span>
                  )}
                </div>
                {canManage && (
                  <div className="flex gap-1 opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => handleOpenModal(job)} className="p-1.5 text-slate-400 hover:text-slate-900 rounded hover:bg-slate-50 transition-colors" title="Edit">
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => setDeleteConfirmId(job.id)} className="p-1.5 text-slate-400 hover:text-rose-600 rounded hover:bg-rose-50 transition-colors" title="Delete">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <h3 className="text-sm font-semibold text-slate-900 leading-tight mb-1">{job.title}</h3>
              <p className="text-xs text-slate-500 font-medium mb-4">{job.company}</p>

              <div className="space-y-2 mb-4 flex-1">
                <div className="flex items-start gap-2 text-xs text-slate-600">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" /> 
                  <span className="leading-snug">{job.location}{job.country ? `, ${job.country}` : ''}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" /> {job.industry}
                </div>
                {job.salary && (
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <DollarSign className="w-3.5 h-3.5 text-slate-400 shrink-0" /> {job.salary} {job.currency}/mo
                  </div>
                )}
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" /> {job.contract_type} · {job.gender}
                </div>
              </div>

              {job.description && (
                <p className="text-[11px] text-slate-500 line-clamp-2 mb-4 leading-relaxed bg-slate-50 p-2 rounded border border-slate-100">
                  {job.description.substring(0, 100)}...
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between pt-4 border-t border-slate-100 mt-auto gap-3">
                <div className="text-xs font-medium text-slate-500">
                  <span className="text-slate-900 font-semibold">{job.vacancies}</span> Openings
                </div>
                <div className="flex items-center gap-1.5">
                  {canManage && job.status !== 'Closed' && (
                    <button
                      onClick={() => handleToggleStatus(job)}
                      className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider bg-white border border-slate-200/80 rounded text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
                    >
                      {job.status === 'Published' ? 'Unpublish' : 'Publish'}
                    </button>
                  )}
                  {canManage && job.status === 'Closed' && (
                    <button
                      onClick={() => handleToggleStatus(job)}
                      className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider bg-white border border-slate-200/80 rounded text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
                    >
                      Reopen
                    </button>
                  )}
                  {canManage && job.status !== 'Closed' && (
                    <button
                      onClick={() => handleQuickClose(job)}
                      className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider bg-white border border-rose-200 rounded text-rose-600 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                    >
                      Close
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setDeleteConfirmId(null)} />
          <div className="relative z-10 bg-white rounded-lg shadow-xl w-full max-w-sm p-6 text-center border border-slate-200/80">
            <div className="w-12 h-12 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-rose-100">
              <AlertTriangle className="w-5 h-5 text-rose-500" />
            </div>
            <h3 className="text-base font-semibold text-slate-900 mb-2">Delete Job?</h3>
            <p className="text-slate-500 text-xs mb-6">
              This action cannot be undone. It will remove the listing entirely.
            </p>
            <div className="flex gap-2 justify-center">
              <button onClick={() => setDeleteConfirmId(null)} className="flex-1 h-9 bg-white border border-slate-200/80 text-slate-600 rounded-md text-xs font-medium hover:bg-slate-50 transition-colors">
                Cancel
              </button>
              <button onClick={() => handleDelete(deleteConfirmId)} className="flex-1 h-9 bg-rose-600 text-white rounded-md text-xs font-medium hover:bg-rose-700 transition-colors">
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
          <div className="relative z-10 bg-white rounded-lg shadow-xl w-full max-w-3xl overflow-hidden border border-slate-200/80 flex flex-col max-h-[90vh]">
            
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50 shrink-0">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-slate-500" />
                {editingJob ? 'Edit Posting' : 'New Job'}
              </h3>
              <button onClick={() => { setIsModalOpen(false); resetForm(); setModalStep(0); }} className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 w-7 h-7 flex items-center justify-center rounded transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-6 py-3 border-b border-slate-100 flex gap-2 shrink-0 bg-white overflow-x-auto custom-scrollbar">
              {modalSteps.map((step, i) => (
                <button
                  key={step}
                  onClick={() => i <= modalStep + 1 || editingJob ? setModalStep(i) : null}
                  disabled={i > modalStep + 1 && !editingJob}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                    modalStep === i ? 'bg-blue-600 text-white' : i < modalStep ? 'bg-slate-100 text-slate-900' : 'text-slate-400'
                  }`}
                >
                  {i < modalStep ? <CheckCircle2 className="w-3.5 h-3.5" /> : <span className="opacity-70">{i+1}.</span>}
                  {step}
                </button>
              ))}
            </div>

            <div className="overflow-y-auto flex-1 p-6 sm:p-8 bg-white">
              <form id="jobForm" onSubmit={handleSave}>
                {modalStep === 0 && (
                  <div className="space-y-6 max-w-xl mx-auto">
                    <div>
                      <label className="block text-xs font-semibold text-slate-900 mb-1.5">Job Title <span className="text-rose-500">*</span></label>
                      <input type="text" required value={form.title} onChange={e => setForm(f => ({...f, title: e.target.value}))}
                        className="w-full h-10 bg-white border border-slate-200/80 rounded-md px-3 text-sm focus:outline-none focus:border-blue-500 transition-colors"
                        placeholder="e.g., Senior Caregiver" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-900 mb-1.5">Company Focus</label>
                      <input type="text" value={form.company} onChange={e => setForm(f => ({...f, company: e.target.value}))}
                        className="w-full h-10 bg-white border border-slate-200/80 rounded-md px-3 text-sm focus:outline-none focus:border-blue-500 transition-colors"
                        placeholder="Company name or recruitment department" />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-900 mb-1.5">Location <span className="text-rose-500">*</span></label>
                        <select required value={form.location} onChange={e => setForm(f => ({...f, location: e.target.value}))}
                          className="w-full h-10 bg-white border border-slate-200/80 rounded-md px-3 text-sm focus:outline-none focus:border-blue-500 transition-colors py-0">
                          <option value="">Select location</option>
                          {LOCATIONS.map(l => <option key={l} value={l}>{l}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-900 mb-1.5">Industry <span className="text-rose-500">*</span></label>
                        <select required value={form.industry} onChange={e => setForm(f => ({...f, industry: e.target.value}))}
                          className="w-full h-10 bg-white border border-slate-200/80 rounded-md px-3 text-sm focus:outline-none focus:border-blue-500 transition-colors py-0">
                          <option value="">Select industry</option>
                          {INDUSTRIES.map(i => <option key={i} value={i}>{i}</option>)}
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-900 mb-1.5">Salary Expected</label>
                        <input type="number" value={form.salary} onChange={e => setForm(f => ({...f, salary: e.target.value}))}
                          className="w-full h-10 bg-white border border-slate-200/80 rounded-md px-3 text-sm focus:outline-none focus:border-blue-500 transition-colors"
                          placeholder="Amount" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-900 mb-1.5">Currency</label>
                        <select value={form.currency} onChange={e => setForm(f => ({...f, currency: e.target.value}))}
                          className="w-full h-10 bg-white border border-slate-200/80 rounded-md px-3 text-sm focus:outline-none focus:border-blue-500 transition-colors py-0">
                          {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                      </div>
                      <div className="col-span-2 sm:col-span-1">
                        <label className="block text-xs font-semibold text-slate-900 mb-1.5">Openings <span className="text-rose-500">*</span></label>
                        <input type="number" required min={1} value={form.vacancies} onChange={e => setForm(f => ({...f, vacancies: Number(e.target.value)}))}
                          className="w-full h-10 bg-white border border-slate-200/80 rounded-md px-3 text-sm focus:outline-none focus:border-blue-500 transition-colors" />
                      </div>
                    </div>
                  </div>
                )}

                {modalStep === 1 && (
                  <div className="space-y-4 max-w-2xl mx-auto h-full flex flex-col">
                    <label className="block text-xs font-semibold text-slate-900">Job Description Overview</label>
                    <textarea
                      value={form.description}
                      onChange={e => setForm(f => ({...f, description: e.target.value}))}
                      className="w-full flex-1 min-h-[300px] bg-white border border-slate-200/80 rounded-md p-4 text-sm focus:outline-none focus:border-blue-500 transition-colors resize-none leading-relaxed"
                      placeholder="Detail the core focus and day-to-day requirements of the role..."
                    />
                  </div>
                )}

                {modalStep === 2 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto h-full">
                    <div className="flex flex-col">
                      <label className="block text-xs font-semibold text-slate-900 mb-2">Qualifications Needed</label>
                      <textarea
                        value={form.requirements}
                        onChange={e => setForm(f => ({...f, requirements: e.target.value}))}
                        className="w-full flex-1 min-h-[300px] bg-white border border-slate-200/80 rounded-md p-4 text-sm focus:outline-none focus:border-blue-500 transition-colors resize-none leading-relaxed"
                        placeholder="• 3 years experience&#10;• Certified..."
                      />
                    </div>
                    <div className="flex flex-col">
                      <label className="block text-xs font-semibold text-slate-900 mb-2">Perks & Benefits</label>
                      <textarea
                        value={form.benefits}
                        onChange={e => setForm(f => ({...f, benefits: e.target.value}))}
                        className="w-full flex-1 min-h-[300px] bg-white border border-slate-200/80 rounded-md p-4 text-sm focus:outline-none focus:border-blue-500 transition-colors resize-none leading-relaxed"
                        placeholder="• Provided Housing&#10;• Transport included..."
                      />
                    </div>
                  </div>
                )}

                {modalStep === 3 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-3xl mx-auto">
                    <div className="space-y-6">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-900 mb-1.5">Employment Type</label>
                          <select value={form.contract_type} onChange={e => setForm(f => ({...f, contract_type: e.target.value}))}
                            className="w-full h-10 bg-white border border-slate-200/80 rounded-md px-3 text-sm focus:outline-none focus:border-blue-500 transition-colors py-0">
                            <option value="Permanent">Permanent</option>
                            <option value="Fixed Term Contract">Fixed Term Contract</option>
                            <option value="Temporary">Temporary</option>
                            <option value="Seasonal">Seasonal</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-900 mb-1.5">Gender Preference</label>
                          <select value={form.gender} onChange={e => setForm(f => ({...f, gender: e.target.value}))}
                            className="w-full h-10 bg-white border border-slate-200/80 rounded-md px-3 text-sm focus:outline-none focus:border-blue-500 transition-colors py-0">
                            <option value="Any">No Preference</option>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-900 mb-1.5">Listing Status</label>
                        <select value={form.status} onChange={e => setForm(f => ({...f, status: e.target.value as Job['status']}))}
                          className="w-full h-10 bg-white border border-slate-200/80 rounded-md px-3 text-sm focus:outline-none focus:border-blue-500 transition-colors py-0">
                          <option value="Draft">Draft (Internal Only)</option>
                          <option value="Published">Published (Public)</option>
                          <option value="Closed">Archived/Closed</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-4 p-4 border border-slate-200/80 rounded-md cursor-pointer hover:bg-slate-50 transition-colors" onClick={() => setForm(f => ({...f, is_urgent: !f.is_urgent}))}>
                        <div className={`w-10 h-6 rounded-full flex items-center shrink-0 p-1 transition-colors ${form.is_urgent ? 'bg-blue-600' : 'bg-slate-200/80'}`}>
                          <div className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${form.is_urgent ? 'translate-x-4' : 'translate-x-0'}`} />
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-slate-900">Mark as High Priority (Urgent)</div>
                          <div className="text-xs text-slate-500 mt-0.5">Flags job requirement to feature prominently.</div>
                        </div>
                      </div>
                    </div>

                    <div className="p-5 bg-slate-50 border border-slate-200/80 rounded-md h-max">
                      <h4 className="text-xs font-bold text-slate-900 tracking-wider mb-4">Metadata Summary</h4>
                      <div className="text-sm text-slate-500 space-y-2">
                        <p className="font-semibold text-slate-900">{form.title || 'Untitled Role'}</p>
                        <p className="text-xs">{form.company || 'Suhara Foreign Employment Agency'}</p>
                        <div className="flex flex-wrap gap-2 pt-2">
                          <Badge size="xs" variant="slate">{form.location || 'No Location'}</Badge>
                          <Badge size="xs" variant="slate">{form.contract_type}</Badge>
                          {form.is_urgent && <Badge size="xs" variant="red">Urgent</Badge>}
                        </div>
                        {form.salary && <p className="pt-2 text-xs">Offering: {form.salary} {form.currency}</p>}
                      </div>
                    </div>
                  </div>
                )}
              </form>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-white flex justify-between items-center shrink-0">
              <div>
                {modalStep > 0 && (
                  <button type="button" onClick={() => setModalStep(s => s - 1)} className="px-4 h-9 bg-white border border-slate-200/80 text-slate-600 rounded-md text-xs font-medium hover:bg-slate-50 transition-colors">
                    Back
                  </button>
                )}
              </div>
              <div className="flex gap-2.5">
                <button type="button" onClick={() => { setIsModalOpen(false); resetForm(); setModalStep(0); }} className="px-4 h-9 bg-white border border-slate-200/80 text-slate-600 rounded-md text-xs font-medium hover:bg-slate-50 transition-colors">
                  Cancel
                </button>
                {modalStep < 3 ? (
                  <button type="button" onClick={() => setModalStep(s => s + 1)} className="px-5 h-9 bg-[#1d4076] hover:bg-[#255093] text-white rounded-xl text-xs font-medium transition-colors cursor-pointer shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                    Next Section
                  </button>
                ) : (
                  <button type="submit" form="jobForm" className="px-5 h-9 bg-[#1d4076] hover:bg-[#255093] text-white rounded-xl text-xs font-medium transition-colors flex items-center gap-2 cursor-pointer shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {editingJob ? 'Save Edits' : 'Publish Job'}
                  </button>
                )}
              </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
