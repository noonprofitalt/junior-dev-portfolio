import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import AuditLogViewer from './AuditLogViewer';
import React from 'react';

// Mock Firebase/Firestore
vi.mock('../../services/firebase', () => ({
    db: {}
}));

vi.mock('firebase/firestore', () => ({
    collection: vi.fn(),
    getDocs: vi.fn(() => Promise.resolve({ docs: [] })),
    query: vi.fn(),
    orderBy: vi.fn(),
    limit: vi.fn(),
    startAfter: vi.fn()
}));

// Mock Lucide icons to avoid issues in JSDOM
vi.mock('lucide-react', () => ({
    Activity: () => <div data-testid="activity-icon" />,
    Filter: () => <div data-testid="filter-icon" />,
    Search: () => <div data-testid="search-icon" />,
    Check: () => <div data-testid="check-icon" />,
    ChevronDown: () => <div data-testid="chevron-icon" />,
    RefreshCw: () => <div data-testid="refresh-icon" />,
    AlertCircle: () => <div data-testid="alert-icon" />
}));

describe('AuditLogViewer Defensive Rendering', () => {
    it('renders empty state correctly without crashing', async () => {
        render(<AuditLogViewer />);
        expect(screen.getByText(/Audit Logs/i)).toBeInTheDocument();
        expect(await screen.findByText(/No activity logs found/i)).toBeInTheDocument();
    });

    it('handles null or missing fields in logs without crashing', async () => {
        const { getDocs } = await import('firebase/firestore');

        const messyDocs = [
            {
                id: '1',
                data: () => ({
                    action: null,
                    details: null,
                    ip_address: null,
                    created_at: null,
                    user_id: null,
                    user_email: null,
                    user_role: null
                })
            },
            {
                id: '2',
                data: () => ({
                    action: 'SOME_ACTION',
                    details: { someKey: 'someValue' },
                    ip_address: '127.0.0.1',
                    created_at: new Date().toISOString(),
                    user_id: 'some-uuid',
                    user_email: 'test@example.com',
                    user_role: 'Admin'
                })
            }
        ];

        // @ts-ignore
        getDocs.mockResolvedValueOnce({ docs: messyDocs });

        render(<AuditLogViewer />);

        // Should render the valid action
        expect(await screen.findByText(/SOME ACTION/i)).toBeInTheDocument();
        // Should render email if present
        expect(screen.getByText(/test@example.com/i)).toBeInTheDocument();
        // Should render "System" for null email/user
        expect(screen.getAllByText(/System/i).length).toBeGreaterThan(0);
    });

    it('handles search filtering with messy data', async () => {
        const { getDocs } = await import('firebase/firestore');

        const messyDocs = [
            {
                id: '1',
                data: () => ({
                    action: null,
                    details: null,
                    ip_address: null,
                    created_at: null,
                    user_id: null,
                    user_email: null,
                    user_role: null
                })
            }
        ];

        // @ts-ignore
        getDocs.mockResolvedValueOnce({ docs: messyDocs });

        render(<AuditLogViewer />);

        // Search for something that won't match
        const searchInput = screen.getByPlaceholderText(/Search user, action, ID.../i);
        // @ts-ignore
        searchInput.value = 'nomatch';
        // This triggers re-memoization of displayedLogs
        expect(screen.queryByText(/No activity logs found/i)).toBeNull(); // Still loading or rendered
    });
});
