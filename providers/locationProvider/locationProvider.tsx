import React, {useEffect, useRef, useState} from 'react';
import { AppState } from 'react-native';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Coords, LocationContext } from '@/providers/locationProvider/locationContext';
import {useAppStateChange} from "@/providers/useAppStateChange";

const CACHE_KEY = 'cachedLocation';
const MAX_CACHE_AGE_MS = 5 * 60 * 1000; // 5 min
const MIN_DISTANCE_CHANGE_METERS = 1;   // přesnost 1m


function deg2rad(deg: number): number {
    return deg * (Math.PI / 180);
}

export function getDistanceInMeters(from: Coords, to: Coords): number {
    const R = 6371000;
    const dLat = deg2rad(to.latitude - from.latitude);
    const dLon = deg2rad(to.longitude - from.longitude);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(deg2rad(from.latitude)) *
        Math.cos(deg2rad(to.latitude)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

export const LocationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [coords, setCoords] = useState<Coords | null>(null);
    const [freshCoords, setFreshCoords] = useState<Coords | null>(null);
    const [updating, setUpdating] = useState(false);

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

    const getLiveLocationWithTimeout = async (timeoutMs: number): Promise<Coords | null> => {
        const locationPromise = (async () => {

            const loc = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.BestForNavigation, // nejvyšší přesnost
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
        if (updating) return; // zamezí paralelním voláním
        setUpdating(true);

        try {
            console.log("📍 updating location");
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

            // Ulož, pokud se změnilo víc než 1m
            if (quickCoords && (!coords || getDistanceInMeters(coords, quickCoords) > MIN_DISTANCE_CHANGE_METERS)) {
                setCoords(quickCoords);
            }

            // 2️⃣ Na pozadí čekáme na přesnější polohu
            Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.BestForNavigation,
            }).then(loc => {
                const fresh = {
                    latitude: loc.coords.latitude,
                    longitude: loc.coords.longitude,
                };

                if (!coords || getDistanceInMeters(coords, fresh) > MIN_DISTANCE_CHANGE_METERS) {
                    setFreshCoords(fresh);
                    setCoords(fresh);
                    AsyncStorage.setItem(
                        CACHE_KEY,
                        JSON.stringify({ coords: fresh, timestamp: Date.now() })
                    );
                }
            }).catch(err => {
                console.warn('Pozadí selhalo:', err);
            });

        } catch (err) {
            console.warn('Nepodařilo se získat polohu:', err);
        } finally {
            setUpdating(false);
        }
    };

    useAppStateChange(async () => {
        await updateLocation();
    });

    const coordsRef = useRef<Coords | null>(null);
    useEffect(() => {
        coordsRef.current = coords;
    }, [coords]);

    const watchRef = useRef<Location.LocationSubscription | null>(null);
    useEffect(() => {

        (async () => {
            watchRef.current = await Location.watchPositionAsync(
                {
                    accuracy: Location.Accuracy.BestForNavigation,
                    distanceInterval: 50,
                },
                (loc) => {
                    const newCoords = {
                        latitude: loc.coords.latitude,
                        longitude: loc.coords.longitude,
                    };

                    if (!coordsRef.current || getDistanceInMeters(coordsRef.current, newCoords) >= 50) {
                        setCoords(newCoords);
                        coordsRef.current = newCoords;
                        AsyncStorage.setItem(
                            CACHE_KEY,
                            JSON.stringify({ coords: newCoords, timestamp: Date.now() })
                        );
                    }
                }
            );
        })();

        return () => {
            if (watchRef.current) watchRef.current.remove();
        };
    }, []);

    return (
        <LocationContext.Provider value={{ coords, freshCoords, updateLocation }}>
            {children}
        </LocationContext.Provider>
    );
};
