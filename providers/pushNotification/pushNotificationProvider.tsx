import React, { useState, useEffect, useRef } from 'react';
import * as Notifications from 'expo-notifications';
import { AppState, AppStateStatus } from 'react-native';
import { useRouter } from 'expo-router';
import { NotificationResponse } from 'expo-notifications';
import { NotificationType } from '@/dto/socketDto';
import { PushNotificationContext } from './pushNotificationContext';

export const PushNotificationProvider = ({ children }: { children: React.ReactNode }) => {
    const [notification, setNotification] = useState<NotificationResponse | null>(null);
    const lastHandledNotificationIdRef = useRef<string | null>(null);
    const appState = useRef(AppState.currentState);
    const router = useRouter();

    const consumeNotification = () => {
        const current = notification;
        setNotification(null);
        return current;
    };

    const log = (...args: any[]) => {
        console.log('[🔔 NotifProvider]', ...args);
    };

    const handleNotification = (response: NotificationResponse, source: string = 'unknown') => {
        try {
            const id = response?.notification?.request?.identifier;
            const type = response?.notification?.request?.content?.data?.type as NotificationType;
            const notificationKey = response?.notification?.request?.content?.data?.notificationKey as string;
            const payload = response?.notification?.request?.content?.data?.payload;

            log(`📨 [${source}] Received notification ID: ${id}`);
            log('📬 Notification type:', type);
            log('📦 Payload:', JSON.stringify(payload));

            if (!id) {
                log('⚠️ No identifier found on notification');
                return;
            }

            if (id === lastHandledNotificationIdRef.current) {
                log('⏹️ Already handled this notification:', id);
                return;
            }

            lastHandledNotificationIdRef.current = id;
            setNotification(response);

            switch (type) {
                case NotificationType.Message:
                    log('➡️ Navigating to /chatScreen');
                    router.push({
                        pathname: '/chatScreen',
                        params: { interactionId: notificationKey },
                    });
                    break;
                case NotificationType.Match:
                case NotificationType.Like:
                    log('➡️ Navigating to /background/homeScreen');
                    router.push('/background');
                    break;
                default:
                    log('🚧 Unknown notification type:', type);
            }
        } catch (err) {
            log('❌ Error handling notification:', err);
        }
    };

    useEffect(() => {
        log('🧩 Mounting notification listeners');

        const responseListener = Notifications.addNotificationResponseReceivedListener(response => {
            handleNotification(response, 'listener');
        });

        return () => {
            log('🔻 Unmounting notification listener');
            responseListener.remove();
        };
    }, []);

    useEffect(() => {
        const handleAppStateChange = async (nextAppState: AppStateStatus) => {
            log(`📱 AppState changed: ${appState.current} ➡️ ${nextAppState}`);
            appState.current = nextAppState;

            if (nextAppState === 'active') {
                try {
                    const last = await Notifications.getLastNotificationResponseAsync();
                    if (last) {
                        log('📤 Handling last notification from background/quit state');
                        handleNotification(last, 'getLastNotificationResponseAsync');
                    } else {
                        log('📭 No notification found from getLastNotificationResponseAsync');
                    }
                } catch (err) {
                    log('❌ Error in getLastNotificationResponseAsync:', err);
                }
            }
        };

        const appStateSub = AppState.addEventListener('change', handleAppStateChange);
        return () => appStateSub.remove();
    }, []);

    return (
        <PushNotificationContext.Provider value={{ notification, setNotification, consumeNotification }}>
            {children}
        </PushNotificationContext.Provider>
    );
};
