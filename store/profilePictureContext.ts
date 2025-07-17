// ProfilePictureContext.tsx
import React, { createContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

type ProfilePictureEntry = {
    userId: string;          // GUID as string
    storageKey: string;      // Key for AsyncStorage
    lastSync: Date;
};

type ProfilePictureContextType = {
    data: ProfilePictureEntry[];
    setData: React.Dispatch<React.SetStateAction<ProfilePictureEntry[]>>;
};

export const ProfilePictureContext = createContext<ProfilePictureContextType>({
    data: [],
    setData: () => {},
});

export const ProfilePictureProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [data, setData] = useState<ProfilePictureEntry[]>([]);

    useEffect(() => {
        const loadData = async () => {
            try {
                const json = await AsyncStorage.getItem('profilePictures');
                if (json) {
                    const parsed: ProfilePictureEntry[] = JSON.parse(json);
                    setData(parsed.map(entry => ({
                        ...entry,
                        lastSync: new Date(entry.lastSync),
                    })));
                } else {
                    await AsyncStorage.setItem('profilePictures', JSON.stringify([]));
                }
            } catch (err) {
                console.warn('Failed to load profilePictures', err);
            }
        };
        loadData();
    }, []);

    return (
        <ProfilePictureContext.Provider value={{ data, setData }}>
    {children}
    </ProfilePictureContext.Provider>
);
};
