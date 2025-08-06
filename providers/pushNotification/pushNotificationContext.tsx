import { createContext, useContext } from 'react';
import { NotificationResponse } from 'expo-notifications';

export type PushNotificationContextType = {
    notification: NotificationResponse | null;
    setNotification: (n: NotificationResponse | null) => void;
    consumeNotification: () => NotificationResponse | null;
};

export const PushNotificationContext = createContext<PushNotificationContextType | undefined>(undefined);

export const usePushNotification = () => {
    const context = useContext(PushNotificationContext);
    if (!context) {
        throw new Error('usePushNotification must be used within PushNotificationProvider');
    }
    return context;
};
