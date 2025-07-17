export class AsyncLock {
    private isLocked: boolean = false;
    private waiters: (() => void)[] = [];

    async acquire(): Promise<void> {
        if (this.isLocked) {
            await new Promise<void>(resolve => this.waiters.push(resolve));
        }
        this.isLocked = true;
    }

    release(): void {
        this.isLocked = false;
        this.waiters.forEach(fn => fn());
        this.waiters = [];
    }
}
