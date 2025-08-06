import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'app_logs';

// Types for console levels
type LogLevel = 'log' | 'warn' | 'error' | 'info';

// Helper function to serialize arguments
const serializeArgs = (args: unknown[]): string => {
    return args
        .map(arg => {
            if (typeof arg === 'string') return arg;
            try {
                return JSON.stringify(arg);
            } catch {
                return String(arg);
            }
        })
        .join(' ');
};

// Override console functions with type safety
(['log', 'warn', 'error', 'info'] as LogLevel[]).forEach((level) => {
    const original = console[level];

    console[level] = (...args: unknown[]) => {
        const message = `[${level.toUpperCase()}] ${serializeArgs(args)}`;
        original(...args);

        // Async logging without blocking the main thread
        (async () => {
            try {
                const existing = await AsyncStorage.getItem(STORAGE_KEY);
                const updated = existing ? `${existing}\n${message}` : message;
                await AsyncStorage.setItem(STORAGE_KEY, updated);
            } catch (err) {
                original('Logger error:', err);
            }
        })();
    };
});

export const getLogs = async (): Promise<string[]> => {
    try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        return stored ? stored.split('\n') : [];
    } catch {
        return [];
    }
};

export const clearLogs = async (): Promise<void> => {
    try {
        await AsyncStorage.removeItem(STORAGE_KEY);
    } catch {
        // Ignore error on deletion
    }
};
