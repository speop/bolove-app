import React, { useState, useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { NotificationType } from '@/dto/socketDto';
import { NotificationResponse } from 'expo-notifications';
import { PushNotificationContext } from './pushNotificationContext';

export const PushNotificationProvider = ({ children }: { children: React.ReactNode }) => {
    const [notification, setNotification] = useState<NotificationResponse | null>(null);
    const router = useRouter();

    const consumeNotification = () => {
        const current = notification;
        setNotification(null);
        return current;
    };

    useEffect(() => {
        const subscription = Notifications.addNotificationResponseReceivedListener(response => {
            const type = response.notification.request.content.data?.type as NotificationType;
            const payload = response.notification.request.content.data?.payload;

            console.log("📲 Push notification received:", type, payload);

            setNotification(response);

            switch (type) {
                case NotificationType.Message:
                    router.push('/chatScreen');
                    break;
                case NotificationType.Match:
                case NotificationType.Like:
                    router.push('/background/homeScreen');
                    break;
                default:
                    console.warn("⚠️ Unknown notification type:", type);
            }
        });

        return () => subscription.remove();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <PushNotificationContext.Provider value={{ notification, setNotification, consumeNotification }}>
            {children}
        </PushNotificationContext.Provider>
    );
};
