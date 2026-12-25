import { useState } from 'react';
import { motion } from 'motion/react';
import { ShieldCheck, AlertCircle, RefreshCw, X, Layers, CheckCircle2 } from 'lucide-react';
import type { LeadSubmission } from '../../lib/supabase';
import { Badge } from '../../ui/Badge';
import { LEAD_STATUSES } from '../../../utils/constants';

interface BulkStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedLeads: LeadSubmission[];
  onUpdate: (status: string) => Promise<void>;
}

export function BulkStatusModal({ isOpen, onClose, selectedLeads, onUpdate }: BulkStatusModalProps) {
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [isUpdating, setIsUpdating] = useState(false);

  if (!isOpen) return null;

  const handleUpdate = async () => {
    if (!selectedStatus) return;
    setIsUpdating(true);
    await onUpdate(selectedStatus);
    setIsUpdating(false);
  };

  return (
    <div className="fixed inset-0 z-70 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-xs" onClick={onClose} />
      <motion.div 
        initial={{ opacity: 0, scale: 0.98, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98, y: 10 }}
        transition={{ duration: 0.15 }}
        className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200"
      >
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/80 flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-blue-600 shadow-2xs">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900 leading-tight">Update Status</h3>
              <div className="flex items-center gap-2 mt-0.5">
                <Badge variant="slate" size="xs">{selectedLeads.length} Candidates Selected</Badge>
              </div>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 p-2 rounded-xl transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 bg-white space-y-5">
          <div className="grid grid-cols-1 gap-2 max-h-[350px] overflow-y-auto px-1 custom-scrollbar">
            {LEAD_STATUSES.map(opt => (
              <button 
                key={opt.label} onClick={() => setSelectedStatus(opt.label)}
                className={`p-3.5 rounded-xl border transition-all text-left flex items-start gap-3 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${selectedStatus === opt.label ? 'bg-blue-50 border-blue-200 shadow-xs' : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'}`}
              >
                <div className={`mt-0.5 w-3.5 h-3.5 rounded-full border-2 shrink-0 ${selectedStatus === opt.label ? 'border-blue-600 bg-blue-600' : 'border-slate-300'}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className={`text-xs font-semibold ${selectedStatus === opt.label ? 'text-blue-700' : 'text-slate-900'}`}>{opt.label}</p>
                    {selectedStatus === opt.label && <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />}
                  </div>
                  <p className="text-[11px] mt-0.5 text-slate-500 line-clamp-2 leading-relaxed">{opt.description}</p>
                </div>
              </button>
            ))}
          </div>

          <div className="bg-amber-50/80 rounded-xl p-3.5 flex gap-3 border border-amber-200">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-amber-900 mb-0.5">Confirmation</p>
              <p className="text-xs text-amber-800 leading-relaxed">
                Applying status: <span className="font-bold">{selectedStatus || 'None'}</span> to <span className="font-bold">{selectedLeads.length} candidates</span>.
              </p>
            </div>
          </div>

          <div className="flex gap-3 justify-end pt-1">
            <button onClick={onClose} className="h-9 px-4 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-medium hover:bg-slate-50 transition-colors cursor-pointer shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">Cancel</button>
            <button 
              disabled={!selectedStatus || isUpdating} onClick={handleUpdate}
              className="h-9 px-4 bg-[#1d4076] hover:bg-[#255093] text-white rounded-xl text-xs font-semibold transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              {isUpdating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <><ShieldCheck className="w-3.5 h-3.5" /> Confirm Update</>}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
