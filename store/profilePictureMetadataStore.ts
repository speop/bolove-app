import AsyncStorage from "@react-native-async-storage/async-storage";

export type ProfilePictureStorageMetadata = {
    userId: string; //UUID as a string
    lastSyncAt: Date;
    storageKey: string;
}

export const profileMetadataStore = {
    STORAGE_KEY: 'profilePictureMetadata',

    async saveAll(items: ProfilePictureStorageMetadata[]) {
        const serialized = JSON.stringify(
            items.map(item => ({
                ...item,
                lastSyncAt: item.lastSyncAt.toISOString()
            }))
        );
        await AsyncStorage.setItem(profileMetadataStore.STORAGE_KEY, serialized);
    },

    async loadAll(): Promise<ProfilePictureStorageMetadata[]> {
        const raw = await AsyncStorage.getItem(profileMetadataStore.STORAGE_KEY);
        if (!raw) return [];

        const parsed = JSON.parse(raw);
        return parsed.map((item: any) => ({
            ...item,
            lastSyncAt: new Date(item.lastSyncAt)
        }));
    },

    async addItem(newItem: ProfilePictureStorageMetadata) {
        const items = await profileMetadataStore.loadAll();
        const updated = [...items, newItem];
        await profileMetadataStore.saveAll(updated);
    },

    async addMany(newItems: ProfilePictureStorageMetadata[]) {
        const existingItems = await profileMetadataStore.loadAll();

        const updated = [...existingItems, ...newItems];
        await profileMetadataStore.saveAll(updated);
    },

    async removeByUserId(userId: string) {
        const items = await profileMetadataStore.loadAll();
        const filtered = items.filter(item => item.userId !== userId);
        await profileMetadataStore.saveAll(filtered);
    },

    async clear() {
        await AsyncStorage.removeItem(profileMetadataStore.STORAGE_KEY);
    }
};