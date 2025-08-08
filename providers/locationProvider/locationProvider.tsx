import React, { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Coords, LocationContext } from '@/providers/locationProvider/locationContext';

const CACHE_KEY = 'cachedLocation';
const MAX_CACHE_AGE_MS = 5 * 60 * 1000;

export const LocationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [coords, setCoords] = useState<Coords | null>(null);
    const [freshCoords, setFreshCoords] = useState<Coords | null>(null);

    const getLastValidLocation = async (): Promise<Coords | null> => {
        const raw = await AsyncStorage.getItem(CACHE_KEY);
        if (!raw) return null;

        try {
            const parsed = JSON.parse(raw);
            const age = Date.now() - parsed.timestamp;
            if (age < MAX_CACHE_AGE_MS) {
                return parsed.coords;
            }
        } catch {
            return null;
        }

        return null;
    };

    const simulateDelay = (ms: number) =>
        new Promise(resolve => setTimeout(resolve, ms));

    const getLiveLocationWithTimeout = async (timeoutMs: number): Promise<Coords | null> => {
        const locationPromise = (async () => {
            // 🕒 simulace dlouhého volání GPS
            await simulateDelay(7000);

            const loc = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.Low,
            });
            return {
                latitude: loc.coords.latitude,
                longitude: loc.coords.longitude,
            };
        })();

        const timeoutPromise = new Promise<null>(resolve =>
            setTimeout(() => resolve(null), timeoutMs)
        );

        return await Promise.race([locationPromise, timeoutPromise]);
    };

    const updateLocation = async () => {
        try {
            console.log("updating location");
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') return;

            // 1️⃣ Rychlá poloha do 2s
            let quickCoords = await getLiveLocationWithTimeout(2000);

            if (!quickCoords) {
                const lastKnown = await Location.getLastKnownPositionAsync();
                if (lastKnown) {
                    quickCoords = {
                        latitude: lastKnown.coords.latitude,
                        longitude: lastKnown.coords.longitude,
                    };
                } else {
                    quickCoords = await getLastValidLocation();
                }
            }
            console.log("quickCoords", quickCoords);
            if (quickCoords) {
                setCoords(quickCoords);
            }

            // 2️⃣ Na pozadí čekáme na přesnější polohu
            Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.Low,
            }).then(loc => {
                const freshCoords = {
                    latitude: loc.coords.latitude,
                    longitude: loc.coords.longitude,
                };

                setFreshCoords(freshCoords);
                setCoords(freshCoords);
                console.log("freshCoords", freshCoords);
                AsyncStorage.setItem(
                    CACHE_KEY,
                    JSON.stringify({ coords: freshCoords, timestamp: Date.now() })
                );
            }).catch(err => {
                console.warn('Pozadí selhalo:', err);
            });

        } catch (err) {
            console.warn('Nepodařilo se získat polohu:', err);
        }
    };

    useEffect(() => {
        updateLocation();

        const subscription = AppState.addEventListener('change', state => {
            if (state === 'active') {
                updateLocation();
            }
        });

        return () => {
            subscription.remove();
        };
    }, []);

    return (
        <LocationContext.Provider value={{ coords, freshCoords , updateLocation}}>
            {children}
        </LocationContext.Provider>
    );
};
