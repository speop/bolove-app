import {userProfileService} from "@/services/userProfileService";
import {apiService} from "@/services/apiService";
import {InteractionModel} from "@/models/interactionModel";
import {InteractionDto, InteractionRequestDto, InteractionType} from "@/dto/interactionDto";
import uuid from "react-native-uuid";

export const interactionService = {
    getInteraction: async (interactionId: string): Promise<InteractionDto | undefined> => {
        const token = await userProfileService.getTokenAsync()
        if (!token) return;

        try {
            return await apiService.get<InteractionDto>(`/interactions/${interactionId}`, {token: token});
        } catch (e) {
            console.error('User profile load error:', e);
        }

        return;
    },

    getLikes: async (): Promise<InteractionModel[]> => {
        const token = await userProfileService.getTokenAsync()
        if (!token) return [];

        try {
            return await apiService.get<InteractionModel[]>(`/interactions/likes`, {token: token});
        } catch (e) {
            console.error('User profile load error:', e);
        }

        return [];
    },

    getMatches: async (): Promise<InteractionModel[]> => {
        const token = await userProfileService.getTokenAsync()
        if (!token) return [];

        try {
            return await apiService.get<InteractionModel[]>(`/interactions/matches`, {token: token});
        } catch (e) {
            console.error('User profile load error:', e);
        }

        return [];
    },

    interaction: async (request: InteractionRequestDto): Promise<boolean> => {
        const token = await userProfileService.getTokenAsync()
        if (!token) return false;

        try {
            await apiService.post(`/interactions/interact`, request, {token: token});
        } catch (e) {
            console.error('User interaction error:', e);
        }

        return false;
    },

    match: async (interactionId: string): Promise<boolean> => {

        const token = await userProfileService.getTokenAsync();
        if (!token) return false;

        try {
            await apiService.post(`/interactions/${interactionId}/match`, undefined, { token: token });
            return true;
        } catch (e) {
            console.error('User match error:', e);
        }

        return false;
    },

    block: async (interactionId: string): Promise<boolean> => {
        const token = await userProfileService.getTokenAsync();
        if (!token) return false;

        try {
            await apiService.post(`/interactions/${interactionId}/block`, undefined, { token: token });
            return true;
        } catch (e) {
            console.error('User match error:', e);
        }
        return false;
    },

    interact: async (targetUserId: string, type: InteractionType): Promise<boolean> => {
        const token = await userProfileService.getTokenAsync();
        if (!token) return false;

        const body : InteractionRequestDto = {
            interaction: type,
            interactionId:  uuid.v4(),
            targetUserId: targetUserId
        }

        try {
            await apiService.post(`/interactions/interact`, body, { token: token });
            return true;
        } catch (e) {
            console.error('User match error:', e);
        }
        return false;
    }
}
