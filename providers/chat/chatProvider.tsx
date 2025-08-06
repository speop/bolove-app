import React, {useState, ReactNode, useContext} from 'react';
import {ChatContext, ChatData} from './chatContext';

export const ChatProvider = ({ children }: { children: ReactNode }) => {
    const [chatData, setChatDataState] = useState<ChatData>({
        myId: null,
        interactionId: null,
        toUser: null,
    });

    const updateChatData = (data: ChatData) => {
        setChatDataState(prev => ({ ...prev, ...data }));
    };

    return (
        <ChatContext.Provider value={{ ...chatData, setChatData: updateChatData }}>
            {children}
        </ChatContext.Provider>
    );
};

export const useChat = () => {
    const context = useContext(ChatContext);
    if (!context) throw new Error('useChat must be used within ChatProvider');
    return context;
};