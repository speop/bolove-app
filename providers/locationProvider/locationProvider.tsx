import React, {useEffect, useRef, useState} from 'react';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Coords, LocationContext } from '@/providers/locationProvider/locationContext';
import {useAppStateChange} from "@/providers/useAppStateChange";

const CACHE_KEY = 'cachedLocation';
const MAX_CACHE_AGE_MS = 5 * 60 * 1000; // 5 min for normal cache validity
const MAX_QUICK_FETCH_AGE_MS = 12 * 60 * 60 * 1000; // 12 hours for quick fetch eligibility
const MIN_DISTANCE_CHANGE_METERS = 1; // precision threshold

function deg2rad(deg: number): number {
    return deg * (Math.PI / 180);
}

export function getDistanceInMeters(from: Coords, to: Coords): number {
    const R = 6371000;
    const dLat = deg2rad(to.latitude - from.latitude);
    const dLon = deg2rad(to.longitude - from.longitude);
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(deg2rad(from.latitude)) *
        Math.cos(deg2rad(to.latitude)) *
        Math.sin(dLon / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

export const LocationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [coords, setCoords] = useState<Coords | null>(null);
    const [freshCoords, setFreshCoords] = useState<Coords | null>(null);
    const [updating, setUpdating] = useState(false);

    const getLastValidLocation = async (): Promise<{coords: Coords, timestamp: number} | null> => {
        const raw = await AsyncStorage.getItem(CACHE_KEY);
        if (!raw) return null;

        try {
            const parsed = JSON.parse(raw);
            return { coords: parsed.coords, timestamp: parsed.timestamp };
        } catch {
            return null;
        }
    };

    const getLiveLocationWithTimeout = async (timeoutMs: number): Promise<Coords | null> => {
        const locationPromise = (async () => {
            const loc = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.BestForNavigation,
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
        if (updating) return;
        setUpdating(true);

        try {
            console.log("📍 Updating location");
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') return;

            // Check if cached location exists and is younger than 12 hours
            const lastCached = await getLastValidLocation();
            const canUseQuickFetch = lastCached && (Date.now() - lastCached.timestamp) <= MAX_QUICK_FETCH_AGE_MS;

            let quickCoords: Coords | null = null;

            if (canUseQuickFetch) {
                // Quick 2s attempt
                quickCoords = await getLiveLocationWithTimeout(2000);
            }

            if (!quickCoords) {
                const lastKnown = await Location.getLastKnownPositionAsync();
                if (lastKnown) {
                    quickCoords = {
                        latitude: lastKnown.coords.latitude,
                        longitude: lastKnown.coords.longitude,
                    };
                } else if (lastCached && (Date.now() - lastCached.timestamp) <= MAX_CACHE_AGE_MS) {
                    quickCoords = lastCached.coords;
                }
            }

            if (quickCoords && (!coords || getDistanceInMeters(coords, quickCoords) > MIN_DISTANCE_CHANGE_METERS)) {
                setCoords(quickCoords);
            }

            // Fetch more accurate location in the background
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
                console.warn('Background location fetch failed:', err);
            });

        } catch (err) {
            console.warn('Failed to get location:', err);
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
