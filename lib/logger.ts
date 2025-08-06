// Logger.ts
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'app_logs';

['log', 'warn', 'error', 'info'].forEach((level) => {
    const original = console[level];
    console[level] = async (...args) => {
        const message = `[${level.toUpperCase()}] ${args.join(' ')}`;
        original(...args);

        const existing = await AsyncStorage.getItem(STORAGE_KEY);
        const updated = existing ? `${existing}\n${message}` : message;
        await AsyncStorage.setItem(STORAGE_KEY, updated);
    };
});

export const getLogs = async (): Promise<string[]> => {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    return stored ? stored.split('\n') : [];
};

export const clearLogs = async () => {
    await AsyncStorage.removeItem(STORAGE_KEY);
};
