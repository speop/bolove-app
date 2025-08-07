import AsyncStorage from '@react-native-async-storage/async-storage';

type LogLevel = 'log' | 'warn' | 'error' | 'info';

const STORAGE_KEY = 'app_logs';
const FLUSH_INTERVAL_MS = 2000;

class Logger {
    private logQueue: string[] = [];
    private isFlushing = false;
    private isInitialized = false;

    constructor() {
        this.overrideConsole(); // synchronní override
        void this.initialize(); // async init logQueue
        setInterval(() => this.flush(), FLUSH_INTERVAL_MS);
    }

    private overrideConsole() {
        (['log', 'warn', 'error', 'info'] as LogLevel[]).forEach((level) => {
            const original = console[level];

            console[level] = (...args: unknown[]) => {
                const message = `[${level.toUpperCase()}] ${this.serializeArgs(args)}`;
                original(...args);
                this.logQueue.push(message);
            };
        });
    }

    private async initialize() {
        if (this.isInitialized) return;
        try {
            const stored = await AsyncStorage.getItem(STORAGE_KEY);
            if (stored) {
                this.logQueue = stored.split('\n');
            }
        } catch (err) {
            console.error('[Logger Init Error]', err);
        }
        this.isInitialized = true;
    }

    private serializeArgs(args: unknown[]): string {
        return args.map(arg => {
            if (typeof arg === 'string') return arg;
            try {
                return JSON.stringify(arg);
            } catch {
                return String(arg);
            }
        }).join(' ');
    }

    private async flush() {
        if (this.isFlushing) return;
        this.isFlushing = true;

        try {
            await AsyncStorage.setItem(STORAGE_KEY, this.logQueue.join('\n'));
        } catch (err) {
            console.error('[Logger Flush Error]', err);
        } finally {
            this.isFlushing = false;
        }
    }

    public async getLogs(): Promise<string[]> {
        try {
            const stored = await AsyncStorage.getItem(STORAGE_KEY);
            return stored ? stored.split('\n') : [];
        } catch {
            return [];
        }
    }

    public async clearLogs(): Promise<void> {
        this.logQueue = [];
        try {
            await AsyncStorage.removeItem(STORAGE_KEY);
        } catch {
            // ignore
        }
    }
}

const logger = new Logger();
export default logger;
