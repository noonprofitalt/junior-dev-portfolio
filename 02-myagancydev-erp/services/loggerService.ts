/**
 * LoggerService — Centralized, environment-aware logger
 *
 * In development: logs debug, info, warn, error (no noisy third-party logs)
 * In production:  logs warn and error only
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LOG_LEVELS: Record<LogLevel, number> = {
    debug: 0,
    info: 1,
    warn: 2,
    error: 3,
};

const isDev = import.meta.env.DEV;
const minLevel: LogLevel = isDev ? 'info' : 'warn';

const PREFIX = '[MAD]';

function shouldLog(level: LogLevel): boolean {
    return LOG_LEVELS[level] >= LOG_LEVELS[minLevel];
}

function formatArgs(message: string, data?: any): any[] {
    const args: any[] = [`${PREFIX} ${message}`];
    if (data !== undefined) args.push(data);
    return args;
}

export const logger = {
    debug(message: string, data?: any) {
        if (shouldLog('debug')) console.debug(...formatArgs(message, data));
    },
    info(message: string, data?: any) {
        if (shouldLog('info')) console.info(...formatArgs(message, data));
    },
    warn(message: string, data?: any) {
        if (shouldLog('warn')) console.warn(...formatArgs(message, data));
    },
    error(message: string, data?: any) {
        if (shouldLog('error')) console.error(...formatArgs(message, data));
    },
};

// ─── Suppress Noisy Third-Party Console Logs ───────────────────────
// Wraps console methods to filter out known noisy messages from
// Firebase, Socket.IO, Vite HMR, etc. that clutter the developer console.
if (isDev) {
    const noisyPatterns = [
        'Download the React DevTools',
        'icon from the Manifest',
        '[vite] connecting',
        '[vite] connected',
        'Firebase',
        'firestore',
        'channel transport',
        'Long-polling',
        'WebChannel',
        'optimized dependencies changed',
        'new dependencies optimized',
        '%cDownload the React DevTools',
        'socket.io',
    ];

    const originalWarn = console.warn;
    const originalLog = console.log;
    const originalInfo = console.info;

    const isNoisy = (args: any[]): boolean => {
        const first = args[0];
        if (typeof first !== 'string') return false;
        return noisyPatterns.some(p => first.includes(p));
    };

    console.warn = (...args: any[]) => {
        if (!isNoisy(args)) originalWarn.apply(console, args);
    };
    console.log = (...args: any[]) => {
        if (!isNoisy(args)) originalLog.apply(console, args);
    };
    console.info = (...args: any[]) => {
        if (!isNoisy(args)) originalInfo.apply(console, args);
    };
}
