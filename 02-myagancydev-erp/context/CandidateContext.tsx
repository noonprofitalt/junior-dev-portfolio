import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Candidate } from '../types';
import { CandidateService } from '../services/candidateService';
import { logger } from '../services/loggerService';
import { db, isLocalMode } from '../services/firebase';
import { collection, onSnapshot } from 'firebase/firestore';
import { useAuth } from './AuthContext';

interface CandidateContextType {
    candidates: Candidate[];
    isLoading: boolean;
    error: string | null;
    refreshCandidates: (force?: boolean) => Promise<void>;
    updateCandidateInState: (candidate: Candidate) => void;
    removeCandidateFromState: (id: string) => void;
    addCandidateToState: (candidate: Candidate) => void;
}

const CandidateContext = createContext<CandidateContextType | undefined>(undefined);

export const CandidateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { isAuthenticated } = useAuth();
    const [candidates, setCandidates] = useState<Candidate[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const refreshCandidates = useCallback(async (force = false) => {
        // Only show loading spinner if no data is currently displayed
        // This prevents skeleton flash during background refreshes
        setCandidates(prev => {
            if (prev.length === 0) setIsLoading(true);
            return prev;
        });
        setError(null);
        try {
            const data = await CandidateService.getCandidates(force);
            if (data && data.length > 0) {
                // SET STATE FIRST — before caching, to prevent QuotaExceededError from blocking the UI
                setCandidates(data);
                // OFFLINE MODE: Try to cache latest data (non-critical)
                try {
                    localStorage.setItem('myagancydev_offline_candidates', JSON.stringify(data));
                } catch (cacheErr) {
                    console.warn('[CandidateProvider] localStorage quota exceeded. Clearing old cache.');
                    localStorage.removeItem('myagancydev_offline_candidates');
                    localStorage.removeItem('myagancydev_dash_data');
                }
            }
        } catch (err) {
            logger.error('Failed to fetch candidates', err);

            // OFFLINE MODE: Fallback to cached data if network fails
            const cached = localStorage.getItem('myagancydev_offline_candidates');
            if (cached) {
                console.log('Network offline. Serving candidates from local cache.');
                setCandidates(JSON.parse(cached));
                setError('You are offline. Showing cached data.');
            } else {
                setError('Failed to load candidates. Please try again.');
            }
        } finally {
            setIsLoading(false);
        }
    }, []);

    // OFFLINE MODE: Auto-refresh when internet comes back
    useEffect(() => {
        const handleOnline = () => {
            console.log('Network connection restored. Syncing data...');
            refreshCandidates();
        };
        window.addEventListener('online', handleOnline);
        return () => window.removeEventListener('online', handleOnline);
    }, [refreshCandidates]);

    // Initial load: CACHE-FIRST strategy for instant dashboard rendering
    useEffect(() => {
        if (!isAuthenticated) return;
        
        // STEP 1: Instantly load from localStorage cache (no network delay)
        const cached = localStorage.getItem('myagancydev_offline_candidates');
        if (cached) {
            try {
                const cachedData = JSON.parse(cached);
                if (Array.isArray(cachedData) && cachedData.length > 0) {
                    setCandidates(cachedData);
                    setIsLoading(false); // Show UI immediately with cached data
                    console.log(`[CandidateProvider] Instant load: ${cachedData.length} candidates from cache`);
                }
            } catch (e) {
                // Corrupted cache, ignore
                localStorage.removeItem('myagancydev_offline_candidates');
            }
        }

        // STEP 2: Background network refresh (updates data silently)
        refreshCandidates(true);

        // Skip real-time Firestore listener in local mode
        if (isLocalMode) return;

        // Establish Firestore real-time sync via onSnapshot
        const unsubscribe = onSnapshot(
            collection(db, 'candidates'),
            (snapshot) => {
                snapshot.docChanges().forEach(change => {
                    try {
                        if (change.type === 'added' || change.type === 'modified') {
                            const row = { id: change.doc.id, ...change.doc.data() };
                            const candidate = (CandidateService as any).mapRowToCandidate?.(row);
                            if (candidate && candidate.id) {
                                setCandidates(prev => {
                                    const exists = prev.find(c => c.id === candidate.id);
                                    if (exists) {
                                        return prev.map(c => c.id === candidate.id ? candidate : c);
                                    } else {
                                        return [candidate, ...prev];
                                    }
                                });
                            }
                        } else if (change.type === 'removed') {
                            setCandidates(prev => prev.filter(c => c.id !== change.doc.id));
                        }
                    } catch (e) {
                        // If mapping fails, do a full refresh
                        logger.debug('Real-time mapping failed, doing full refresh', { error: e instanceof Error ? e.message : String(e) });
                        refreshCandidates();
                    }
                });
            },
            (err) => {
                logger.error('Firestore real-time subscription error', err);
            }
        );

        // Cleanup subscription on unmount
        return () => {
            unsubscribe();
        };
    }, [refreshCandidates, isAuthenticated]);

    const updateCandidateInState = useCallback((updatedCandidate: Candidate) => {
        setCandidates(prev => prev.map(c => c.id === updatedCandidate.id ? updatedCandidate : c));
    }, []);

    const removeCandidateFromState = useCallback((id: string) => {
        setCandidates(prev => prev.filter(c => c.id !== id));
    }, []);

    const addCandidateToState = useCallback((newCandidate: Candidate) => {
        setCandidates(prev => [newCandidate, ...prev]);
    }, []);

    return (
        <CandidateContext.Provider value={{
            candidates,
            isLoading,
            error,
            refreshCandidates,
            updateCandidateInState,
            removeCandidateFromState,
            addCandidateToState
        }}>
            {children}
        </CandidateContext.Provider>
    );
};

export const useCandidates = () => {
    const context = useContext(CandidateContext);
    if (context === undefined) {
        throw new Error('useCandidates must be used within a CandidateProvider');
    }
    return context;
};
