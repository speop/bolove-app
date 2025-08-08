import AsyncStorage from '@react-native-async-storage/async-storage';

type LogLevel = 'log' | 'warn' | 'error' | 'info';

const STORAGE_KEY = 'app_logs';
export const LOGGING_FLAG_KEY = 'useExcessiveLogging';
const FLUSH_INTERVAL_MS = 2000;


const ENV_APP_ENV = process.env.APP_ENV;

class Logger {
    private logQueue: string[] = [];
    private isFlushing = false;
    private isInitialized = false;
    private shouldLog = false;

    constructor() {
        this.overrideConsole();
        void this.initialize();
        setInterval(() => this.flush(), FLUSH_INTERVAL_MS);
    }

    private overrideConsole() {
        (['log', 'warn', 'error', 'info'] as LogLevel[]).forEach((level) => {
            const original = console[level];

            console[level] = (...args: unknown[]) => {
                const message = `[${level.toUpperCase()}] ${this.serializeArgs(args)}`;
                original(...args);

                if (this.shouldLog) {
                    this.logQueue.push(message);
                }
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

            const flag = await AsyncStorage.getItem(LOGGING_FLAG_KEY);
            const excessiveLoggingEnabled = flag === 'true';

            // Použijeme ENV_APP_ENV místo přímého process.env
            this.shouldLog = ENV_APP_ENV === 'dev' || excessiveLoggingEnabled;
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
        if (this.isFlushing || !this.shouldLog) return;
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
