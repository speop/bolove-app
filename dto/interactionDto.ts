export enum InteractionType {
    Like = 'Like',
    Dislike = 'Dislike',
    Block = 'Block',
    Match = 'Match',
}

export interface InteractionDto {
    id: string; // UUID as string
    fromUserId: string;
    toUserId: string;
    type: InteractionType;
    timestamp: string; // ISO string (e.g. "2025-07-10T12:00:00Z")
}

export interface InteractionRequestDto {
    interactionId: string;  // GUID as string
    targetUserId: string;   // GUID as string
    interaction: InteractionType;
}