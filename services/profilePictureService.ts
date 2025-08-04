import AsyncStorage from "@react-native-async-storage/async-storage";
import {userProfileService} from "@/services/userProfileService";
import {ProfilePictureModel} from "@/models/profilePictureModel";
import {profileMetadataStore, ProfilePictureStorageMetadata} from "@/store/profilePictureMetadataStore";
import {UserProfilePictureDto, UserSyncMapDto} from "@/dto/profilePictureDto";
import {apiService} from "@/services/apiService";
import asyncStorage from "@react-native-async-storage/async-storage/src/AsyncStorage";
import {AsyncLock} from "@/lib/asyncLock";
import {getUserProfileAsync} from "expo-dev-launcher/bundle/functions/getUserProfileAsync";

const lock = new AsyncLock();

export const profilePictureService = {

    getProfilePictureStorageKey: (userId: string) => `profilePicture_${userId}`,

    getProfilePictures: async (userIds: string[]): Promise<ProfilePictureModel[]> => {
        const token = await userProfileService.getTokenAsync()
        if(!token) return [];

        await lock.acquire();

        const metadata = await profileMetadataStore.loadAll();

        const mapDto: UserSyncMapDto = userIds.reduce((acc, id) => {
            const match = metadata.find(item => item.userId === id);

            acc[id] = match ? match.lastSyncAt.toISOString() : null;
            return acc;
        }, {} as UserSyncMapDto);

        const profilePictures: ProfilePictureModel[] = [];

        try{
            const pictures = await apiService.post<UserProfilePictureDto[]>("/profilePictures/get", mapDto, {token: token});

            for await (const picture of pictures) {
                let meta = metadata.find(item => item.userId === picture.userId);
                if(!meta){
                    meta = {
                        userId: picture.userId,
                        lastSyncAt: new Date(picture.lastUpdateAt),
                        storageKey: profilePictureService.getProfilePictureStorageKey(picture.userId),
                    }
                    metadata.push(meta);
                }

                if (picture.photo !== "<up to date>"){
                    await asyncStorage.setItem(meta.storageKey, picture.photo);
                    profilePictures.push({
                        userId: picture.userId,
                        base64Data: picture.photo,
                    })
                    meta.lastSyncAt =  new Date(picture.lastUpdateAt);
                }
                else {
                    const cachedPicture = await asyncStorage.getItem(meta.storageKey);
                    profilePictures.push({
                        userId: picture.userId,
                        base64Data: cachedPicture ?? "",
                    })
                }
            }

            await profileMetadataStore.saveAll(metadata);

        }
        catch(error){ console.error("Error while retrieving profilePicture", error); }

        lock.release();
        return profilePictures;
    },

    getProfilePicture: async (): Promise<ProfilePictureModel | undefined> => {
        const userId = await userProfileService.getUserId();
        if (!userId) return undefined;

        try {
            const pp = await profilePictureService.getProfilePictures([userId]);
            if(!pp || pp.length === 0) return undefined;
            return pp[0];
        }
        catch(error){ console.error("Error while retrieving profile picture", error); }
    }



}