export type MessageDto = {
    id: string; //interaction id
    senderId: string; //GUID as a string
    receiverId: string; //GUID as a string
    text: string;
    sentAt: string;
};

export type MessageSendRequestDto = {
    id: string; // UUID jas a string
    interactionId: string; // UUID as a string
    message: string;
};
