import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { userProfileService } from "@/services/userProfileService";
import { deviceService } from "@/services/deviceService";
import { API_BASE_URL, USE_SSL } from "@/services/apiService";
import { WsNotificationPayload } from "@/dto/socketDto";

type SocketContextType = {
    socket: WebSocket | null;
    addMessageListener: (fn: (data: WsNotificationPayload) => void) => void;
    removeMessageListener: (fn: (data: WsNotificationPayload) => void) => void;
};

const SocketContext = createContext<SocketContextType>({
    socket: null,
    addMessageListener: () => {},
    removeMessageListener: () => {}
});

export const useSocket = () => useContext(SocketContext);

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const socketRef = useRef<WebSocket | null>(null);
    const reconnectIntervalRef = useRef<number | null>(null);
    const [isReady, setIsReady] = useState(false);
    const listenersRef = useRef<Array<(data: WsNotificationPayload) => void>>([]);

    const addMessageListener = (fn: (data: WsNotificationPayload) => void) => {
        listenersRef.current.push(fn);
    };

    const removeMessageListener = (fn: (data: WsNotificationPayload) => void) => {
        listenersRef.current = listenersRef.current.filter(listener => listener !== fn);
    };

    const clearSocket = () => {
        if (socketRef.current) {
            socketRef.current.onopen = null;
            socketRef.current.onmessage = null;
            socketRef.current.onerror = null;
            socketRef.current.onclose = null;
            socketRef.current.close();
            socketRef.current = null;
        }
        setIsReady(false);
    };

    const setupSocket = async () => {
        // Pokud už máme socket aktivní nebo se připojujeme, nic nedělej
        if (socketRef.current && (socketRef.current.readyState === WebSocket.OPEN || socketRef.current.readyState === WebSocket.CONNECTING)) {
            return;
        }

        // Získat token a hardwareId
        const token = await userProfileService.getTokenAsync();
        const hardwareId = await deviceService.getUniqueId();

        if (!token || !hardwareId) {
            // Pokud nemáme token nebo hardwareId, nebudeme se připojovat, ale necháme pokus běžet dál (retry)
            return;
        }

        const wsUrl = `ws${USE_SSL ? "s" : ""}:${API_BASE_URL}/ws`;
        console.log(`Connecting to websocket at: ${wsUrl}`);

        const socket = new (WebSocket as any)(
            wsUrl,
            null,
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                    "x-hardware-id": hardwareId
                }
            }
        );

        socket.onopen = () => {
            console.log("🟢 WebSocket connected");
            setIsReady(true);
            // Žádný heartbeat ping neposíláme
        };

        socket.onmessage = (event: any) => {
            try {
                const data: WsNotificationPayload = JSON.parse(event.data);
                listenersRef.current.forEach(listener => listener(data));
            } catch (err) {
                console.error("❌ Invalid WebSocket payload", err);
            }
        };

        socket.onerror = (error: any) => {
            console.error("❌ WebSocket error", error);
        };

        socket.onclose = (event: CloseEvent) => {
            console.log(`🔌 WebSocket closed with code ${event.code}, reason: ${event.reason}`);
            setIsReady(false);
            socketRef.current = null;
        };

        socketRef.current = socket;
    };

    useEffect(() => {
        reconnectIntervalRef.current = setInterval(() => {
            setupSocket();
        }, 3000);

        return () => {
            if (reconnectIntervalRef.current) {
                clearInterval(reconnectIntervalRef.current);
                reconnectIntervalRef.current = null;
            }
            clearSocket();
        };
    }, []);

    useEffect(() => {
        const handleAppStateChange = (nextState: string) => {
            if (nextState === 'active') {
                setupSocket();
            } else if (nextState.match(/inactive|background/)) {
                clearSocket();
            }
        };

        const subscription = AppState.addEventListener('change', handleAppStateChange);
        return () => subscription.remove();
    }, []);

    return (
        <SocketContext.Provider value={{
            socket: socketRef.current,
            addMessageListener,
            removeMessageListener
        }}>
            {children}
        </SocketContext.Provider>
    );
};
