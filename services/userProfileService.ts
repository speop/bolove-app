import AsyncStorage from "@react-native-async-storage/async-storage";
import {UserProfile, UserProfileRegistrationRequest} from "@/models/userProfile";
import {UserProfileDto} from "@/dto/userProfileDto";
import uuid from 'react-native-uuid';
import {apiService} from "@/services/apiService";
import {deviceService} from "@/services/deviceService";
import * as Notifications from 'expo-notifications';
import {jwtDecode, JwtPayload} from "jwt-decode";


interface DecodedToken extends JwtPayload {
    sub: string;
}

export const userProfileService = {
    getTokenAsync: async (): Promise<string | null> => {
        try {
            return await AsyncStorage.getItem('jwtToken');
        } catch (e) {
            console.error('Fetching token failed', e);
            return null;
        }
    },

    registerUserAsync: async (userProfile: UserProfileRegistrationRequest): Promise<string | null> => {
        const user: UserProfileDto =  {
            ...userProfile,
            id: uuid.v4(),
            hardwareId: await deviceService.getUniqueId(),
        };

        user.pushToken = await userProfileService.getPushTokenAsync(true);

        let token: string | null = null;
        try {
            token = await apiService.post<string>('/users/register', user);
            if (token) {
                await AsyncStorage.setItem('jwtToken', token);
            }

        } catch (e) {
            console.error('User registration error:', e);
        }
        return token;

    },

    updateUserAsync: async (userProfile: UserProfileRegistrationRequest): Promise<void> => {
        const token = await userProfileService.getTokenAsync()
        if (!token) return;


        try {
            await apiService.post("/users/update", userProfile, {token: token});
        } catch (e) {
            console.error('Error occurred during token decode:', e);
        }
    },

    getPushTokenAsync : async (forceRefresh: boolean = false): Promise<string | undefined> => {
        try {
            if (!forceRefresh) {
                const savedToken = await AsyncStorage.getItem('expoPushToken');
                if (savedToken) {
                    return savedToken;
                }
            }

            const { status } = await Notifications.requestPermissionsAsync();
            if (status === 'granted') {
                const tokenResponse = await Notifications.getExpoPushTokenAsync();
                const expoPushToken = tokenResponse.data;
                await AsyncStorage.setItem('expoPushToken', expoPushToken);
                return expoPushToken;
            } else {
                console.warn('Push notification permission not granted');
            }
        } catch (e) {
            console.error('Error getting Expo Push Token:', e);
        }

        return undefined;
    },

    getUserId: async (): Promise<string | null> => {
        const token = await userProfileService.getTokenAsync()
        if (!token) return null;

        try {
            const decodedToken = jwtDecode<DecodedToken>(token);
             return  decodedToken.sub;
        } catch (e) {
            console.error('Error occurred during token decode:', e);
            return null;
        }

    },

    getUserProfile: async (id: string | null = null):  Promise<UserProfile | null>  => {
        const token = await userProfileService.getTokenAsync()
        if (!token) return null;

        const userId = id ?? await userProfileService.getUserId();

        if (!userId || userId.trim().length < 1) return null;
        try {
            return await apiService.get<UserProfile>(`/users/${userId}`, {token: token});
        } catch (e) {
            console.error('User profile load error:', e);
        }

        return null;
    },

    discoverUserAsync: async (): Promise<UserProfileDto[]> => {
        const token = await userProfileService.getTokenAsync()
        if (!token) return [];

        try {
            return await apiService.get<UserProfileDto[]>(`/users/discover`, {token: token});
        } catch (e) {
            // @ts-ignore
            if (e?.response?.status !== 404) console.error('Discover load error:', e);
        }

        return [];

    },

    reportUserAsync: async (id: string): Promise<void> => {
        const token = await userProfileService.getTokenAsync()
        if (!token) return;

        try {
            return await apiService.post(`/users/${id}/report`, undefined, {token: token});
        } catch (e) {
            // @ts-ignore
            if (e?.response?.status !== 404) console.error('Report user error:', e);
        }
    },

    deleteMyProfileAsync: async (): Promise<void> => {
        const token = await userProfileService.getTokenAsync()
        if (!token) return;

        try {
            await apiService.post(`/users/delete-me`, undefined, {token: token});
            await AsyncStorage.removeItem('expoPushToken');
            await AsyncStorage.removeItem('jwtToken');

        } catch (e) {
            // @ts-ignore
            if (e?.response?.status !== 404) console.error('Delete user error:', e);
        }
    }
}