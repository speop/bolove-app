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

        try{
            user.pushToken = await userProfileService._generatePushToken();
        }catch (error){
            console.error("Error while generating push token", error);
        }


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

    validatePushTokenAsync: async (forceRefresh? : true): Promise<void> => {
        console.log("Validating push token");
        let pushToken;
        let serverPushToken;

        const token = await userProfileService.getTokenAsync()
        if (!token) return;

        const getExpoPushToken = async () => {
            if (!forceRefresh) {
                pushToken = await AsyncStorage.getItem('expoPushToken');
                console.log("Expo push token:", pushToken);
                if (pushToken && pushToken !== '') return;
            }
            try{
                pushToken = await userProfileService._generatePushToken();
            }
            catch(error){
                console.error("Error while generating push token", error);
            }

        }
        const getServerPushToken = async () => {
            try {
                serverPushToken = await apiService.get<string>(`/users/push-token`, {token: token })
            }
            catch(error){
                console.error("Error while reading push token from server", error);
            }
        }

        await Promise.all([
            getExpoPushToken(),
            getServerPushToken()
        ]);

        console.log("Expo push token outside:", pushToken);
        console.log("Expo push token server:", serverPushToken);
        if(serverPushToken === pushToken) return;
        try {
            await apiService.post(`/users/set-push-token`, JSON.stringify(pushToken), {token: token });
        }
        catch(error){
            console.error("Error while setting push token", error);
        }
    },

    _generatePushToken: async (): Promise<string | undefined> => {
        console.log("Generating push token");
        const { status } = await Notifications.requestPermissionsAsync();
        console.log("Push token permission status:", status);
        if (status === 'granted') {
            const tokenResponse = await Notifications.getExpoPushTokenAsync();
            console.log("Push token:", tokenResponse);
            console.log("Push token (formatted):", tokenResponse.data.replace(/-/g, "").substring(0, 10) + "....")
            const pushToken = tokenResponse.data;
            await AsyncStorage.setItem('expoPushToken', pushToken);
            return pushToken;

        } else {
            console.warn('Push notification permission not granted');
        }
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

    getUserProfile: async (id: string | null = null, onBlocked?: () => void):  Promise<UserProfile | null>  => {
        const token = await userProfileService.getTokenAsync()
        if (!token) return null;

        const userId = id ?? await userProfileService.getUserId();

        if (!userId || userId.trim().length < 1) return null;
        try {
            return await apiService.get<UserProfile>(`/users/${userId}`, {token: token});
        } catch (e) {
            const error = apiService.parseHttpError(e);
            error?.status === 430 && onBlocked?.();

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