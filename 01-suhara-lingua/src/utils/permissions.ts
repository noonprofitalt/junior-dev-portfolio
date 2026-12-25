export type UserRole = 'Admin' | 'Staff';

export interface AdminSession {
  id?: string;
  email: string;
  name: string;
  role: UserRole;
  timestamp: number;
}

export const PERMISSIONS = {
  // Candidate capabilities
  canViewCandidates: (role: UserRole) => !!role,
  canUpdateCandidateStatus: (role: UserRole) => !!role,
  canEditCandidate: (role: UserRole) => !!role,
  canScheduleInterview: (role: UserRole) => !!role,
  canSendWhatsApp: (role: UserRole) => !!role,
  canBulkWhatsApp: (role: UserRole) => !!role, // Staff has full access to WhatsApp communications
  canDeleteCandidate: (role: UserRole) => role === 'Admin',
  canBulkDeleteCandidates: (role: UserRole) => role === 'Admin',
  canExportCandidatesCSV: (role: UserRole) => !!role, // Allowed for both Admin and Staff per Kurunegala Operations Desk
  canExportBulkPDF: (role: UserRole) => role === 'Admin',
  canDownloadSinglePDF: (role: UserRole) => !!role, // Staff can print individual candidate sheets for physical folders
  canViewAnalytics: (role: UserRole) => !!role, // Allowed for both Admin and Staff

  // Job capabilities - CLOSED to staff
  canViewJobs: (role: UserRole) => role === 'Admin',
  canCreateJob: (role: UserRole) => role === 'Admin',
  canEditJob: (role: UserRole) => role === 'Admin',
  canDeleteJob: (role: UserRole) => role === 'Admin',
  canToggleJobStatus: (role: UserRole) => role === 'Admin',

  // Employer (B2B) capabilities - CLOSED and HIDDEN from staff
  canViewEmployerInquiries: (role: UserRole) => role === 'Admin',
  canUpdateInquiryStatus: (role: UserRole) => role === 'Admin',
  canDeleteEmployerInquiry: (role: UserRole) => role === 'Admin',
  canExportEmployersCSV: (role: UserRole) => role === 'Admin',

  // Message template capabilities - FULL ACCESS for Staff
  canManageTemplates: (role: UserRole) => !!role,

  // System & Settings capabilities - CLOSED to staff
  canAccessSettings: (role: UserRole) => role === 'Admin',
  canExportDatabaseBackup: (role: UserRole) => role === 'Admin',
  canModifyAgencyProfile: (role: UserRole) => role === 'Admin',
  canClearSystemCache: (role: UserRole) => role === 'Admin',
};

const SESSION_KEY = 'suhara_admin_session';
const SESSION_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours

export function getStoredAdminSession(): AdminSession | null {
  try {
    const saved = localStorage.getItem(SESSION_KEY);
    if (!saved) return null;
    const parsed = JSON.parse(saved);
    if (!parsed?.email || !parsed?.role) return null;

    // Check expiration
    if (parsed.timestamp && Date.now() - parsed.timestamp > SESSION_MAX_AGE_MS) {
      clearAdminSession();
      return null;
    }

    const isStaffEmail = parsed.email.toLowerCase().includes('staff');
    const role: UserRole = isStaffEmail ? 'Staff' : (parsed.role === 'Staff' ? 'Staff' : 'Admin');
    const defaultName = role === 'Admin' ? 'Anu Madam' : 'Staff Officer';

    return {
      id: parsed.id,
      email: parsed.email,
      name: parsed.name || defaultName,
      role,
      timestamp: parsed.timestamp || Date.now(),
    };
  } catch {
    return null;
  }
}

export function saveAdminSession(session: Omit<AdminSession, 'timestamp'> & { timestamp?: number }) {
  const payload: AdminSession = {
    ...session,
    role: session.role === 'Staff' ? 'Staff' : 'Admin',
    timestamp: session.timestamp || Date.now(),
  };
  localStorage.removeItem('admin_bypass');
  localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
  if (typeof document !== 'undefined') {
    document.cookie = `${SESSION_KEY}=1; path=/; max-age=86400; SameSite=Lax`;
  }
}

export function clearAdminSession() {
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem('admin_bypass');
  if (typeof document !== 'undefined') {
    document.cookie = `${SESSION_KEY}=; path=/; max-age=0; SameSite=Lax`;
  }
}
