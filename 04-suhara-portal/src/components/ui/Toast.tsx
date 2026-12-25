import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, XCircle, AlertTriangle, X, Info } from 'lucide-react';
import { useState, useEffect, createContext, useContext, useCallback } from 'react';

type ToastType = 'success' | 'error' | 'warning' | 'info';

interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType>({ showToast: () => {} });

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((message: string, type: ToastType = 'success') => {
    const id = crypto.randomUUID();
    setToasts(prev => [...prev.slice(-2), { id, message, type }]); // Keep at most 2 toasts
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-2 pointer-events-none">
        <AnimatePresence>
          {toasts.map(toast => (
            <ToastItem key={toast.id} toast={toast} onRemove={removeToast} />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({ toast, onRemove }: { toast: Toast; onRemove: (id: string) => void }) {
  useEffect(() => {
    const timer = setTimeout(() => onRemove(toast.id), 3000);
    return () => clearTimeout(timer);
  }, [toast.id, onRemove]);

  const config = {
    success: {
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-400" />,
      border: 'border-slate-800',
    },
    error: {
      icon: <XCircle className="w-4 h-4 text-rose-400" />,
      border: 'border-slate-800',
    },
    warning: {
      icon: <AlertTriangle className="w-4 h-4 text-amber-400" />,
      border: 'border-slate-800',
    },
    info: {
      icon: <Info className="w-4 h-4 text-blue-400" />,
      border: 'border-slate-800',
    },
  };

  const c = config[toast.type];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.96 }}
      transition={{ duration: 0.2 }}
      className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-900/95 backdrop-blur-md text-white border ${c.border} shadow-lg shadow-black/30 min-w-[240px] max-w-sm`}
    >
      <div className="shrink-0">{c.icon}</div>
      <span className="flex-1 text-xs font-medium text-slate-100 leading-snug">{toast.message}</span>
      <button 
        onClick={() => onRemove(toast.id)} 
        className="text-slate-400 hover:text-white transition-colors shrink-0 p-0.5 rounded cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </motion.div>
  );
}
