import {MessageDto} from "@/dto/messageDto";

export type MessagesModel = {
    key: string; //GUID of interaction
    latestMessage:MessageDto,
    lastSyncAt: Date,
    messages: MessageDto[],
}