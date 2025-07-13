import {Gender, LookingForType} from "@/dto/userProfileDto";

export class UserProfile {
    nick: string;
    bio: string;
    gender: Gender;
    age: number;
    lookingFor: LookingForType;
    city?: string;
    instagram?: string;
    photo: string;

    constructor(data: {
        nick: string;
        gender: Gender;
        age: number;
        lookingFor: LookingForType;
        photo: string;
        bio?: string;         // optional, default value will be set if not provided
        city?: string;
        instagram?: string;
    }) {
        this.nick = data.nick;
        this.gender = data.gender;
        this.age = data.age;
        this.lookingFor = data.lookingFor;
        this.photo = data.photo;
        this.bio = data.bio ?? (data.gender === Gender.Female
            ? "Ráda poznám nové lidi a příběhy."
            : "Rád poznám nové lidi a příběhy.");
        this.city = data.city;
        this.instagram = data.instagram;
    }
}
