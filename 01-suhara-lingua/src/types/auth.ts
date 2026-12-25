export type UserRole = 'Admin' | 'Staff';

export interface AdminSession {
  id?: string;
  email: string;
  name: string;
  role: UserRole;
  timestamp: number;
}

export interface AuthContextType {
  user: AdminSession | null;
  role: UserRole;
  isAdmin: boolean;
  isStaff: boolean;
  isAuthenticated: boolean;
  isInitialized: boolean;
  login: (email: string, role?: UserRole, name?: string) => void;
  logout: () => void;
  refreshSession: () => void;
}
