export enum LookingForType {
    Love = 'Love',
    Friendship = 'Friendship',
}

export enum Gender {
    Male = 'Male',
    Female = 'Female',
}

export type UserProfileDto = {
    id: string; // Guid as string
    nick: string;
    bio: string;
    gender: Gender;
    age: number; // validate 18–120 during input (not in the model)
    lookingFor: LookingForType;
    city?: string;
    instagram?: string;
    photo: string;

    // optional, ignored when sending to API
    hardwareId?: string;
    pushToken?: string;
};
