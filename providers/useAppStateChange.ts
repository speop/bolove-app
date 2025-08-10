// hooks/useAppStateChange.ts
import { useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';

let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
let lastHeartbeat = Date.now();
const HEARTBEAT_INTERVAL_MS = 2000; // 2s between ticky
const HEARTBEAT_TOLERANCE_MS = 500; // 0.5s toleration

export function useAppStateChange(
    onActiveFromBackground?: (timeAway: number) => void,
    onAnyChange?: (prev: AppStateStatus, next: AppStateStatus) => void
) {
    const prevAppState = useRef<AppStateStatus>(AppState.currentState);

    // 🔹 Lazy loading start as singleton when hook used for first time
    useEffect(() => {
        if (!heartbeatTimer) {
            heartbeatTimer = setInterval(() => {
                lastHeartbeat = Date.now();
            }, HEARTBEAT_INTERVAL_MS);
        }
        return () => {
            // We will let timer run, not unmount → singleton
        };
    }, []);

    useEffect(() => {
        const handleAppStateChange = (nextState: AppStateStatus) => {
            const prevState = prevAppState.current;
            onAnyChange?.(prevState, nextState);

            if (prevState.match(/background|inactive/) && nextState === 'active') {
                const now = Date.now();
                const diff = now - lastHeartbeat;

                if (diff > HEARTBEAT_INTERVAL_MS + HEARTBEAT_TOLERANCE_MS) {
                    // Timer se zpozdil → JS thread byl pozastaven
                    onActiveFromBackground?.(diff);
                }
            }

            prevAppState.current = nextState;
        };

        const sub = AppState.addEventListener('change', handleAppStateChange);
        return () => sub.remove();
    }, [onActiveFromBackground, onAnyChange]);
}
