import { createContext } from 'react';
import {UserProfile} from "@/models/userProfile";

export type ChatData = {
    myId: string | null;
    interactionId: string | null;
    toUser: UserProfile | null;
};

export type ChatState = ChatData & {
    setChatData: (data: ChatData) => void;
};

export const ChatContext = createContext<ChatState | undefined>(undefined);
