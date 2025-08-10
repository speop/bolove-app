import AsyncStorage from '@react-native-async-storage/async-storage';

type LogLevel = 'log' | 'warn' | 'error' | 'info';

const STORAGE_KEY = 'app_logs';
const POINTER_KEY = `${STORAGE_KEY}_pointer`;
export const LOGGING_FLAG_KEY = 'useExcessiveLogging';
const FLUSH_INTERVAL_MS = 2000;

const MAX_CHUNKS = 10;      // number of chunks in circular buffer
const CHUNK_SIZE = 30;     // number of log entries per chunk
const ENV_APP_ENV = process.env.APP_ENV;

class Logger {
    private chunks: string[][] = []; // in-memory chunk storage
    private currentChunkIndex = 0;   // index of the current chunk being written
    private isFlushing = false;
    private isInitialized = false;
    private shouldLog = ENV_APP_ENV === 'dev';
    private excessiveLoggingEnabled = false;
    private dirty = false; // marks if there are new logs to flush

    constructor() {
        this.overrideConsole();
        void this.initialize();
        setInterval(() => this.flush(), FLUSH_INTERVAL_MS);
    }

    /** Override console methods to capture logs */
    private overrideConsole() {
        (['log', 'warn', 'error', 'info'] as LogLevel[]).forEach((level) => {
            const original = console[level];

            console[level] = (...args: unknown[]) => {
                const message = `[${level.toUpperCase()}] ${this.serializeArgs(args)}`;
                original(...args);

                if (level !== "log" || this.shouldLog || this.excessiveLoggingEnabled ) {
                    this.addLog(message);
                }
            };
        });
    }

    /** Load chunks and pointer from AsyncStorage */
    private async initialize() {
        if (this.isInitialized) return;

        try {
            // Load pointer to know where to continue writing
            const pointer = await AsyncStorage.getItem(POINTER_KEY);
            this.currentChunkIndex = pointer ? parseInt(pointer, 10) || 0 : 0;

            // Load all chunks into memory
            this.chunks = [];
            for (let i = 0; i < MAX_CHUNKS; i++) {
                const stored = await AsyncStorage.getItem(`${STORAGE_KEY}_${i}`);
                this.chunks[i] = stored ? JSON.parse(stored) : [];
            }

            // Determine if logging should be enabled
            const flag = await AsyncStorage.getItem(LOGGING_FLAG_KEY);
            this.excessiveLoggingEnabled = flag === 'true';
        } catch (err) {
            console.error('[Logger Init Error]', err);
        }

        this.isInitialized = true;
    }

    /** Convert console arguments into a single string */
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

    /** Add a log entry to the current chunk */
    private addLog(message: string) {
        let chunk = this.chunks[this.currentChunkIndex];
        if (!chunk) {
            chunk = [];
            this.chunks[this.currentChunkIndex] = chunk;
        }

        chunk.push(message);
        this.dirty = true;

        // If chunk is full, move to the next one (circular buffer)
        if (chunk.length >= CHUNK_SIZE) {
            this.currentChunkIndex = (this.currentChunkIndex + 1) % MAX_CHUNKS;
            this.chunks[this.currentChunkIndex] = [];
        }
    }

    /** Flush the current chunk and pointer to AsyncStorage */
    private async flush() {
        const flag = await AsyncStorage.getItem(LOGGING_FLAG_KEY);
        this.excessiveLoggingEnabled = flag === 'true';

        if (this.isFlushing || !this.dirty) return;
        this.isFlushing = true;

        try {
            await AsyncStorage.setItem(
                `${STORAGE_KEY}_${this.currentChunkIndex}`,
                JSON.stringify(this.chunks[this.currentChunkIndex])
            );
            await AsyncStorage.setItem(POINTER_KEY, this.currentChunkIndex.toString());
            this.dirty = false;
        } catch (err) {
            console.error('[Logger Flush Error]', err);
        } finally {
            this.isFlushing = false;
        }
    }

    /** Get all logs from memory in chronological order */
    public async getLogs(): Promise<string[]> {
        if (!this.isInitialized) {
            await this.initialize();
        }

        const logs: string[] = [];
        for (let i = 0; i < MAX_CHUNKS; i++) {
            const index = (this.currentChunkIndex + 1 + i) % MAX_CHUNKS;
            logs.push(...(this.chunks[index] || []));
        }
        return logs;
    }

    /** Clear all logs from memory and AsyncStorage */
    public async clearLogs(): Promise<void> {
        this.chunks = Array.from({ length: MAX_CHUNKS }, () => []);
        this.currentChunkIndex = 0;
        this.dirty = true;

        const keys = await AsyncStorage.getAllKeys();
        const toRemove = keys.filter(k => k.startsWith(STORAGE_KEY));
        await AsyncStorage.multiRemove(toRemove);
    }
}

export const logger = new Logger();

