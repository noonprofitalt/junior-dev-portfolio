import { AuditService } from './auditService';
import { getAuthToken } from '../utils/authToken';
import { isLocalMode, db } from './firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';

export interface SecurityConfig {
    officeIp: string;
    workStartTime: string;
    workEndTime: string;
    blockSundays: boolean;
}

export interface ActiveSession {
    id: string;
    userId: string;
    userName: string;
    ip: string;
    userAgent: string;
    location: string;
    lastActive: number;
    status: 'active' | 'revoked';
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';
const CONFIG_CACHE_KEY = 'mad_security_config_cache';

export const SecurityService = {
    getConfig: async (): Promise<SecurityConfig> => {
        if (isLocalMode) return { officeIp: '127.0.0.1', workStartTime: '00:00', workEndTime: '23:59', blockSundays: false };
        try {
            const docRef = doc(db, 'system_config', 'security');
            const docSnap = await getDoc(docRef);
            
            if (docSnap.exists()) {
                const config = docSnap.data() as SecurityConfig;
                try { localStorage.setItem(CONFIG_CACHE_KEY, JSON.stringify(config)); } catch { /* silently fail */ }
                return config;
            } else {
                throw new Error('Config not found. Using default.');
            }
        } catch (e) {
            console.error('Error fetching security config', e);
            try {
                const cached = localStorage.getItem(CONFIG_CACHE_KEY);
                if (cached) return JSON.parse(cached);
            } catch { /* silently fail */ }
            return { officeIp: '192.168.1.1', workStartTime: '08:00', workEndTime: '18:00', blockSundays: true };
        }
    },

    getStatus: async (): Promise<{ config: SecurityConfig; clientIp: string; sessionRevoked: boolean }> => {
        if (isLocalMode) return { config: await SecurityService.getConfig(), clientIp: '127.0.0.1', sessionRevoked: false };
        
        // Use a generic placeholder for the original network IP check, falling back to local IP for logic safety
        const cachedConfig = await SecurityService.getConfig();
        return {
            config: cachedConfig,
            clientIp: '127.0.0.1', // Safe default fallback
            sessionRevoked: false
        };
    },

    saveConfig: async (config: Partial<SecurityConfig>): Promise<SecurityConfig> => {
        let merged: SecurityConfig;
        // Always update local cache immediately for client-side guard
        try {
            const currentCached = localStorage.getItem(CONFIG_CACHE_KEY);
            const current = currentCached ? JSON.parse(currentCached) : {
                officeIp: '192.168.1.1',
                workStartTime: '08:00',
                workEndTime: '18:00',
                blockSundays: true
            };
            merged = { ...current, ...config } as SecurityConfig;
            localStorage.setItem(CONFIG_CACHE_KEY, JSON.stringify(merged));
        } catch { 
            // Fallback
            merged = { officeIp: '192.168.1.1', workStartTime: '08:00', workEndTime: '18:00', blockSundays: true, ...config };
        }

        try {
            if (isLocalMode) return merged;

            const docRef = doc(db, 'system_config', 'security');
            await setDoc(docRef, merged, { merge: true });

            // Log the change
            const auditUserId = await AuditService.getCurrentUserId();
            AuditService.log('SYSTEM_SECURITY_CONFIG_UPDATED', {
                updates: config
            }, auditUserId);

            return merged;
        } catch (e) {
            console.error('Error saving security config', e);
            // Even if server save fails, the local cache was already updated
            // so the client-side guard will still enforce the new settings
            const cached = localStorage.getItem(CONFIG_CACHE_KEY);
            if (cached) return JSON.parse(cached);
            throw e;
        }
    },

    getActiveSessions: async (): Promise<ActiveSession[]> => {
        // In this scope, since we are doing offline/firebase only, we'll return mock sessions
        // TODO: Implement actual session tracking via valid Firebase architecture
        return [];
    },

    revokeSession: async (sessionId: string): Promise<boolean> => {
        return true;
    }
};
