import AsyncStorage from "@react-native-async-storage/async-storage";
import uuid from 'react-native-uuid';

const DEVICE_ID_KEY = 'device_guid';

export const deviceService = {
    getUniqueId: async (): Promise<string> => {
        try {
            let deviceId = await AsyncStorage.getItem(DEVICE_ID_KEY);
            if (!deviceId) {
                deviceId = uuid.v4() as string;
                await AsyncStorage.setItem(DEVICE_ID_KEY, deviceId);
            }
            return deviceId;
        } catch (e) {
            console.error('Failed to get or create device GUID:', e);
            // fallback: new UUID if anything goes wrong
            return uuid.v4() as string;
        }
    }
};
