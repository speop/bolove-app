// store/useProfileStore.ts
import { create } from 'zustand';
import { UserProfileDto } from "@/dto/userProfileDto";

interface UserProfileStoreState {
    profiles: (UserProfileDto & { photo: string })[];
    setProfiles: (profiles: (UserProfileDto & { photo: string })[]) => void;
    remove: (profile: UserProfileDto) => void;
    reset: () => void;
}

// Define the store
const useUserProfileStore = create<UserProfileStoreState>((set) => ({
    profiles: [],
    setProfiles: (profiles) => set({ profiles: profiles }),
    remove: (profile) =>
        set((state) => ({
            profiles: state.profiles.filter(
                (p) => p.id !== profile.id
            ),
        })),
    reset: () => set({ profiles: [] }),
}));

export default useUserProfileStore;
