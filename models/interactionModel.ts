import {InteractionDto} from "@/dto/interactionDto";
import {UserProfile} from "@/models/userProfile";

export class InteractionModel  {
    interaction: InteractionDto;
    userProfile: UserProfile

    constructor(data: {
        interaction: InteractionDto;
        userProfile: UserProfile
    }) {
        this.interaction = data.interaction;
        this.userProfile = data.userProfile;
    }
}