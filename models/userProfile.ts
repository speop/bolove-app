import {Gender, LookingForType} from "@/dto/userProfileDto";

export class UserProfile {
    readonly id: string = '00000000-0000-0000-0000-000000000000';
    nick: string;
    bio: string;
    gender: Gender;
    age: number;
    lookingFor: LookingForType;
    city?: string;
    instagram?: string;

    constructor(data: {
        id?: string;
        nick: string;
        gender: Gender;
        age: number;
        lookingFor: LookingForType;
        photo: string;
        bio?: string;         // optional, default value will be set if not provided
        city?: string;
        instagram?: string;
    }) {
        this.id = data.id ?? '00000000-0000-0000-0000-000000000000';
        this.nick = data.nick;
        this.gender = data.gender;
        this.age = data.age;
        this.lookingFor = data.lookingFor;
        this.bio = data.bio ?? (data.gender === Gender.Female
            ? "Ráda poznám nové lidi a příběhy."
            : "Rád poznám nové lidi a příběhy.");
        this.city = data.city;
        this.instagram = data.instagram;
    }
}


export class UserProfileRegistrationRequest extends UserProfile {
    photo: string;

    constructor(data: {
        id?: string;
        nick: string;
        gender: Gender;
        age: number;
        lookingFor: LookingForType;
        photo: string;
        bio?: string;
        city?: string;
        instagram?: string;
    }) {
        super(data);
        this.photo = data.photo;
    }
}
