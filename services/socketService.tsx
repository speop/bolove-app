import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { userProfileService } from "@/services/userProfileService";
import { deviceService } from "@/services/deviceService";
import {API_BASE_URL, USE_SSL} from "@/services/apiService";
import {WsNotificationPayload} from "@/dto/socketDto";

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
    const [isReady, setIsReady] = useState(false);
    const listenersRef = useRef<Array<(data: WsNotificationPayload) => void>>([]);

    const addMessageListener = (fn: (data: WsNotificationPayload) => void) => {
        listenersRef.current.push(fn);
    };

    const removeMessageListener = (fn: (data: WsNotificationPayload) => void) => {
        listenersRef.current = listenersRef.current.filter(listener => listener !== fn);
    };

    useEffect(() => {
        const setupSocket = async () => {
            const token = await userProfileService.getTokenAsync();
            const hardwareId = await deviceService.getUniqueId();

            if (!token || !hardwareId) return;

            const wsUrl = `ws${USE_SSL ? "s" : ""}:${API_BASE_URL}/ws`;
            console.log(`${wsUrl}`);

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
            };

            socket.onmessage = (event: any) => {
                try {
                    const data: WsNotificationPayload = JSON.parse(event.data);
                    console.log("📩 Message received:", data);

                    listenersRef.current.forEach(listener => listener(data));
                } catch (err) {
                    console.error("❌ Invalid WebSocket payload", err);
                }
            };

            socket.onerror = (error: any) => {
                console.error("❌ WebSocket error", error);
            };

            socket.onclose = () => {
                console.log("🔌 WebSocket closed");
            };

            socketRef.current = socket;
        };

        setupSocket();

        return () => {
            socketRef.current?.close();
        };
    }, []);

    useEffect(() => {
        const handleAppStateChange = (nextState: string) => {
            const socket = socketRef.current;
            if (!socket) return;

            if (nextState === 'active' && socket.readyState !== WebSocket.OPEN) {
                // no reconnect method in pure WebSocket, needs re-initialization
            } else if (nextState.match(/inactive|background/)) {
                socket.close();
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
            {isReady ? children : null}
        </SocketContext.Provider>
    );
};
