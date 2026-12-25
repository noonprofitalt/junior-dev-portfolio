import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Trash2, Edit2, MessageCircle, Info, X, Settings2, Smartphone, Loader2 } from 'lucide-react';
import type { WhatsAppTemplate } from '../../lib/supabase';
import { Badge } from '../../ui/Badge';

interface TemplateManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  templates: WhatsAppTemplate[];
  onSave: (template: Partial<WhatsAppTemplate>) => Promise<void>;
  onDelete: (id: string | number) => Promise<void>;
}

const CATEGORIES = ['General', 'Interview', 'Follow-up', 'Documents', 'Offer', 'Inquiry', 'Status Update', 'Rejection'];
const PLACEHOLDERS = [
  { label: 'Ref #', value: '{ref_id}' },
  { label: 'First Name', value: '{first_name}' },
  { label: 'Full Name', value: '{full_name}' },
  { label: 'Role / Trade', value: '{job_category}' },
  { label: 'Target Country', value: '{target_country}' },
  { label: 'Status', value: '{status}' },
  { label: 'Interview Date', value: '{interview_date}' },
  { label: 'City / District', value: '{city}' },
  { label: 'Phone', value: '{phone}' },
];

export function TemplateManagerModal({ isOpen, onClose, templates, onSave, onDelete }: TemplateManagerModalProps) {
  const [editingTemplate, setEditingTemplate] = useState<Partial<WhatsAppTemplate> | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>('All');

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTemplate) return;
    setIsSaving(true);
    await onSave(editingTemplate);
    setEditingTemplate(null);
    setIsSaving(false);
  };

  const insertPlaceholder = (value: string) => {
    if (!editingTemplate) return;
    const currentMessage = editingTemplate.message || '';
    setEditingTemplate({
      ...editingTemplate,
      message: currentMessage + value
    });
  };

  const filteredTemplates = activeCategory === 'All' 
    ? templates 
    : templates.filter(t => t.category === activeCategory);

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />
      <motion.div 
        initial={{ opacity: 0, scale: 0.98, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98, y: 10 }}
        transition={{ duration: 0.15 }}
        className="relative w-full max-w-6xl bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] md:h-[90vh] border border-slate-200/80"
      >
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white border border-slate-200/80 flex items-center justify-center text-slate-600 shadow-2xs">
              <Settings2 className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-semibold text-slate-900 leading-tight">Template Library</h3>
              <p className="text-[10px] sm:text-[11px] font-medium text-slate-500 mt-0.5">Manage WhatsApp message templates</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setEditingTemplate({ title: '', message: '', language: 'English', category: 'General' })}
              className="h-8 sm:h-9 px-3 sm:px-4 bg-[#1d4076] hover:bg-[#255093] text-white rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <Plus className="w-3.5 h-3.5" /> <span className="hidden sm:inline">New Template</span>
            </button>
            <button onClick={onClose} className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto md:overflow-hidden flex flex-col md:flex-row min-h-0 bg-white">
          {/* Library Sidebar */}
          <div className="w-full md:w-80 border-b md:border-b-0 md:border-r border-slate-200 flex flex-col bg-slate-50/50 shrink-0 max-h-60 md:max-h-none">
            <div className="p-3.5 border-b border-slate-200 overflow-x-auto custom-scrollbar flex gap-1.5 shrink-0">
              {['All', ...CATEGORIES].map(cat => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3 h-8 rounded-lg text-xs font-medium whitespace-nowrap transition-colors border shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${activeCategory === cat ? 'bg-blue-600 border-blue-600 text-white font-semibold' : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'}`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
              {filteredTemplates.map(t => {
                const isSinhala = t.language?.toLowerCase().startsWith('si');
                const langLabel = isSinhala ? 'SINHALA' : 'ENGLISH';
                const msgText = t.message || t.text || '';
                return (
                  <div 
                    key={t.id} 
                    onClick={() => setEditingTemplate({
                      ...t,
                      title: t.title || '',
                      category: t.category || 'General',
                      language: isSinhala ? 'Sinhala' : 'English',
                      message: msgText
                    })}
                    className={`p-4 rounded-md border transition-colors cursor-pointer group flex flex-col gap-2 ${editingTemplate?.id === t.id ? 'bg-slate-100 border-slate-300' : 'bg-white border-slate-200/80 hover:border-slate-300'}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Badge variant="slate" size="xs">{t.category || 'General'}</Badge>
                        <Badge variant="slate" size="xs">{langLabel}</Badge>
                      </div>
                      <button 
                        onClick={(e) => { e.stopPropagation(); if(confirm('Delete this template?')) onDelete(t.id); }}
                        className="text-slate-400 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-slate-900 mb-1 leading-tight">{t.title}</h4>
                      <p className={`text-xs line-clamp-2 leading-relaxed ${editingTemplate?.id === t.id ? 'text-slate-600' : 'text-slate-500'}`}>{msgText}</p>
                    </div>
                  </div>
                );
              })}
              {filteredTemplates.length === 0 && (
                <div className="py-12 text-center flex flex-col items-center">
                  <MessageCircle className="w-8 h-8 text-slate-300 mb-3" />
                  <p className="text-xs font-medium text-slate-500">No templates found.</p>
                </div>
              )}
            </div>
          </div>

          {/* Editor Workspace */}
          <div className="flex-1 overflow-y-auto custom-scrollbar relative bg-white">
            <AnimatePresence mode="wait">
              {editingTemplate ? (
                <motion.form 
                  key="editor" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  onSubmit={handleSave} className="p-6 md:p-10 h-full flex flex-col max-w-4xl mx-auto"
                >
                  <div className="flex items-center gap-2 mb-8 pb-4 border-b border-slate-100">
                    <Edit2 className="w-4 h-4 text-slate-400" />
                    <h4 className="text-sm font-medium text-slate-900">Edit Template</h4>
                  </div>
                      
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-5">
                      <div>
                        <label className="text-xs font-medium text-slate-500 mb-1.5 block">Template Name</label>
                        <input 
                          required value={editingTemplate.title} onChange={e => setEditingTemplate({...editingTemplate, title: e.target.value})}
                          className="w-full bg-white border border-slate-200/80 px-3 h-9 rounded-md text-sm text-slate-900 outline-none focus:border-slate-400 transition-colors"
                          placeholder="e.g., Shortlisted Interview Invite"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs font-medium text-slate-500 mb-1.5 block">Language</label>
                          <select 
                            value={editingTemplate.language?.toLowerCase().startsWith('si') ? 'Sinhala' : 'English'} 
                            onChange={e => setEditingTemplate({...editingTemplate, language: e.target.value})}
                            className="w-full bg-white border border-slate-200/80 px-3 h-9 rounded-md text-sm text-slate-700 outline-none hover:border-slate-300 transition-colors cursor-pointer"
                          >
                            <option value="English">English</option>
                            <option value="Sinhala">Sinhala</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-xs font-medium text-slate-500 mb-1.5 block">Category</label>
                          <select 
                            value={editingTemplate.category || 'General'} 
                            onChange={e => setEditingTemplate({...editingTemplate, category: e.target.value})}
                            className="w-full bg-white border border-slate-200/80 px-3 h-9 rounded-md text-sm text-slate-700 outline-none hover:border-slate-300 transition-colors cursor-pointer"
                          >
                            {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                          </select>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <label className="text-xs font-medium text-slate-500 block">Message Content</label>
                          <div className="flex flex-wrap gap-1">
                            {PLACEHOLDERS.map(p => (
                              <button 
                                key={p.value} type="button" onClick={() => insertPlaceholder(p.value)}
                                className="px-2 h-6 bg-slate-100 text-slate-600 rounded text-[10px] font-medium hover:bg-slate-200/80 transition-colors cursor-pointer"
                              >{p.label}</button>
                            ))}
                          </div>
                        </div>
                        <textarea 
                          required value={editingTemplate.message || ''} onChange={e => setEditingTemplate({...editingTemplate, message: e.target.value})}
                          className="w-full bg-white border border-slate-200/80 p-3 rounded-md text-sm text-slate-900 outline-none focus:border-slate-400 min-h-[200px] resize-none transition-colors"
                          placeholder="Type message here..."
                        />
                        <p className="text-[11px] text-slate-500 mt-2 flex items-center gap-1.5">
                          <Info className="w-3.5 h-3.5 shrink-0" />
                          Use brackets like <span className="bg-slate-100 px-1 rounded text-slate-700 font-mono">{`{first_name}`}</span> to dynamically insert candidate data.
                        </p>
                      </div>
                    </div>

                    {/* Preview Section */}
                    <div>
                      <div className="flex items-center gap-2 mb-5">
                        <Smartphone className="w-4 h-4 text-slate-400" />
                        <h4 className="text-sm font-medium text-slate-900">Preview</h4>
                      </div>
                      
                      <div className="bg-slate-100 p-4 rounded-xl max-w-sm border border-slate-200/80">
                        <div className="bg-[#daf8cb] p-3 rounded-lg rounded-tr-none shadow-xs text-sm text-slate-900 whitespace-pre-wrap font-sans">
                          {editingTemplate.message
                            ? editingTemplate.message
                                .replace(/{first_name}/g, 'Kamal')
                                .replace(/{name}/g, 'Kamal')
                                .replace(/{last_name}/g, 'Paranagama')
                                .replace(/{full_name}/g, 'Kamal Paranagama')
                                .replace(/{job_category}/g, 'Heavy Vehicle Driver')
                                .replace(/{role}/g, 'Heavy Vehicle Driver')
                                .replace(/{trade}/g, 'Heavy Vehicle Driver')
                                .replace(/{target_country}/g, 'Romania')
                                .replace(/{preferred_countries}/g, 'Romania')
                                .replace(/{interview_date}/g, '15/10/2026')
                                .replace(/{ref}/g, 'Ref: #596')
                                .replace(/{ref_id}/g, '#596')
                                .replace(/{ref_number}/g, '#596')
                                .replace(/{id}/g, '596')
                                .replace(/{status}/g, 'Shortlisted')
                                .replace(/{city}/g, 'Kandy')
                                .replace(/{phone}/g, '+94 77 123 4567')
                                .replace(/{whatsapp}/g, '+94 77 123 4567')
                            : 'Preview will appear here...'}
                          
                          <div className="text-[10px] text-slate-500 text-right mt-1 font-sans">
                            10:45 AM
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-end gap-3">
                    <button 
                      type="button" onClick={() => setEditingTemplate(null)} 
                      className="px-4 h-9 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    >
                      Cancel
                    </button>
                    <button 
                      disabled={isSaving} type="submit" 
                      className="px-6 h-9 bg-[#1d4076] hover:bg-[#255093] text-white rounded-xl text-xs font-medium transition-colors disabled:opacity-50 flex items-center gap-2 cursor-pointer shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    >
                      {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      Save Template
                    </button>
                  </div>
                </motion.form>
              ) : (
                <div className="h-full flex flex-col items-center justify-center p-12 text-center text-slate-500">
                  <div className="w-16 h-16 rounded-md bg-slate-50 flex items-center justify-center mb-4 border border-slate-200/80">
                    <Edit2 className="w-6 h-6 text-slate-300" />
                  </div>
                  <h4 className="text-base font-medium text-slate-900">Select a Template</h4>
                  <p className="text-xs mt-1 max-w-[250px]">
                    Choose a template from the sidebar to edit, or create a new one.
                  </p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
