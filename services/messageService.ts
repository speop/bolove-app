import {MessagesModel} from "@/models/mesaagesModel";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {apiService} from "@/services/apiService";
import {MessageDto, MessageSendRequestDto} from "@/dto/messageDto";
import {userProfileService} from "@/services/userProfileService";
import uuid from "react-native-uuid";



export const messageService = {
    /*
    getCachedMessagesByInteractionId: (id: string): MesßsagesModel | null => {
        try {
            const key = `message_${id}`;
            const model = await AsyncStorage.getItem(key);

            if (model) {
                return JSON.parse(model);
            }

            return null;
        } catch (error) {
            console.error("Error while reading message model from AsyncStorage:", error);
            return null;
        }
    },
    */
    /*
    getMessagesByInteractionId: async (id: string): Promise<MessageDto[] | null> => {
        const token = await userProfileService.getTokenAsync()
        if (!token) return null;

        try{
           const messages = (await apiService.get<MessageDto[]>(`/messages?interactionId=${id}`))
               .sort((a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime());
           AsyncStorage.setItem("`latest_message_${id}", JSON.stringify(messages[0]));
           return messages;
        }catch(error){
            console.error("Error while reading message model from AsyncStorage:", error);
            return null;
        }
    },*/

    sendMessageToInteraction: async (message: MessageDto, interactionId: string) => {
        const token = await userProfileService.getTokenAsync()
        if (!token) return null;

        const request : MessageSendRequestDto = {
            id: uuid.v4(),
            interactionId: interactionId,
            message: message.text
        }

        try {
            await apiService.post("/messages/send", request, {token: token})
        }catch(error){
            console.error("Error while reading sending message", error);
            return null;
        }
    },

    getMessagesByInteractionId: async (id: string) => {
        const token = await userProfileService.getTokenAsync()
        if (!token) return null;

        try {
            return await apiService.get<MessageDto[] | null>(`/messages?interactionId=${encodeURIComponent(id)}`, {token: token});
        }catch(error){
            console.error("Error while reading message model from API:", error);
            return null;
        }
    },

    getLatestMessagesByInteractionIds: async (ids: string[]): Promise<MessageDto[] | null> => {
        const token = await userProfileService.getTokenAsync()
        if (!token) return null;

        try{
            const messages = await apiService.post<MessageDto[]>(`/messages/latest`, {ids}, {token: token} )
            return messages;
        }catch(error){
            console.error("Error while reading message model from AsyncStorage:", error);
            return null;
        }
    }
}