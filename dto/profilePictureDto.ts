export type UserSyncMapDto = {
    [userId: string]: string | null; // UUID as string, date as ISO string or null
};

export type UserProfilePictureDto = {
    userId: string;         // UUID as string
    photo: string;          // base64
    lastUpdateAt: string;   // ISO timestamp eg. "2024-07-13T23:49:00.000Z"
};