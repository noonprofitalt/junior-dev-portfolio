import { Bell, Briefcase, Calendar, CheckCircle2, ShieldCheck, User } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { AppNotification } from '../../hooks/useNotifications';

interface NotificationCenterProps {
  notifications: AppNotification[];
  unreadCount: number;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onNavigateAction: (navData: { tab: string; id?: string | number }) => void;
}

export function NotificationCenter({ notifications, unreadCount, isOpen, setIsOpen, onMarkRead, onMarkAllRead, onNavigateAction }: NotificationCenterProps) {
  
  const getIcon = (type: string) => {
    switch (type) {
      case 'lead': return <User className="w-3.5 h-3.5" />;
      case 'interview': return <Calendar className="w-3.5 h-3.5" />;
      case 'employer': return <Briefcase className="w-3.5 h-3.5" />;
      case 'status': return <CheckCircle2 className="w-3.5 h-3.5" />;
      default: return <Bell className="w-3.5 h-3.5" />;
    }
  };

  const handleAction = (n: AppNotification) => {
    onMarkRead(n.id);
    if (n.actionParams) {
      onNavigateAction(n.actionParams);
      setIsOpen(false);
    }
  };

  return (
    <div className="relative z-50">
      <button 
        type="button"
        aria-label="Notifications"
        title="Notifications"
        onClick={() => setIsOpen(!isOpen)} 
        className={`w-8 h-8 flex items-center justify-center rounded-lg transition-colors relative cursor-pointer ${isOpen ? 'bg-emerald-50 text-emerald-700' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'}`}
      >
         <Bell className="w-4 h-4" />
         {unreadCount > 0 && (
           <div className="absolute top-1.5 right-1.5 w-2 h-2 bg-emerald-600 rounded-full border border-white"></div>
         )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 top-10 w-80 sm:w-96 bg-white rounded-xl shadow-2xl border border-slate-200/80 overflow-hidden z-50 flex flex-col max-h-[85vh]"
            >
              {/* Header */}
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/80">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-md bg-white border border-slate-200/80 flex items-center justify-center shadow-2xs">
                    <Bell className="w-3.5 h-3.5 text-emerald-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-900 text-xs tracking-tight">Notifications</h4>
                    <p className="text-[10px] uppercase font-medium text-slate-400 tracking-wider mt-0.5">
                      {unreadCount} UNREAD ALERTS
                    </p>
                  </div>
                </div>
                {unreadCount > 0 && (
                  <button onClick={onMarkAllRead} className="h-7 px-2.5 flex items-center justify-center text-[11px] font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200/80 hover:border-slate-300 rounded-md transition-colors cursor-pointer" title="Mark all as read">
                    <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-600" /> Mark Read
                  </button>
                )}
              </div>

              {/* List */}
              <div className="flex-1 overflow-y-auto custom-scrollbar p-2">
                {notifications.length === 0 ? (
                  <div className="py-12 px-6 flex flex-col items-center justify-center text-center">
                    <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center border border-slate-200/80 mb-3">
                      <ShieldCheck className="w-4 h-4 text-slate-400" />
                    </div>
                    <p className="text-sm font-medium text-slate-900">You&apos;re all caught up!</p>
                    <p className="text-xs text-slate-400 mt-1 max-w-[200px] mx-auto">No new alerts or candidate updates at this moment.</p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    {notifications.map(n => (
                      <div 
                        key={n.id}
                        className={`group p-3 rounded-lg transition-colors cursor-pointer border ${
                          n.read ? 'bg-transparent border-transparent hover:bg-slate-50 hover:border-slate-100' : 'bg-emerald-50/40 border-emerald-100/60 hover:bg-emerald-50/70'
                        }`}
                        onClick={() => handleAction(n)}
                      >
                       <div className="flex items-start gap-3">
                         <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border mt-0.5 ${
                           n.read ? 'bg-slate-100 border-slate-200/80 text-slate-400' : 'bg-white border-emerald-200 text-emerald-600 shadow-xs'
                         }`}>
                           {getIcon(n.type)}
                         </div>
                         <div className="flex-1 min-w-0 pr-1">
                           <div className="flex items-center justify-between mb-0.5">
                             <h5 className={`text-xs font-semibold truncate ${n.read ? 'text-slate-600' : 'text-slate-900'}`}>{n.title}</h5>
                             <span className={`text-[10px] font-medium whitespace-nowrap ${n.read ? 'text-slate-400' : 'text-slate-500'}`}>
                               {new Date(n.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                             </span>
                           </div>
                           <p className={`text-xs leading-relaxed ${n.read ? 'text-slate-500' : 'text-slate-700'}`}>
                             {n.message}
                           </p>
                         </div>
                       </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
