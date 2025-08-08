import {useContext, useEffect, useState} from 'react';
import { LocationContext } from '@/providers/locationProvider/locationContext';

type Coords = {
    latitude: number;
    longitude: number;
};

const VSETIN_COORDS: Coords = { latitude: 49.3389, longitude: 17.9965 };
const HAVIROV_COORDS: Coords = { latitude: 49.7798, longitude: 18.4369 };
const MAX_DISTANCE_METERS = 10000;

function deg2rad(deg: number): number {
    return deg * (Math.PI / 180);
}

function getDistanceInMeters(from: Coords, to: Coords): number {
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
export const useIsInFestivalArea = (forceUpdateKey?: number): { isInFestivalArea: boolean; isUpdating: boolean } => {
    const { coords, freshCoords, updateLocation } = useContext(LocationContext);
    const [lastCoords, setLastCoords] = useState<Coords | null>(null);
    const [isInside, setIsInside] = useState(false);
    const [isUpdating, setIsUpdating] = useState(false);

    // 🔁 Force location update whenever the key changes
    useEffect(() => {
        if (forceUpdateKey !== undefined) {
            console.log('📍 Forcing updateLocation from useIsInFestivalArea');
            setIsUpdating(true);
            updateLocation()
                .catch(err => console.warn('Failed to get location:', err))
                .finally(() => setIsUpdating(false));
        }
    }, [forceUpdateKey]);

    // 📏 Recalculate distance whenever location changes
    useEffect(() => {
        const current = forceUpdateKey ? freshCoords : coords;
        if (!current) {
            setIsInside(false);
            return;
        }

        // Avoid unnecessary recalculations
        if (lastCoords && lastCoords.latitude === current.latitude &&lastCoords.longitude === current.longitude) return;
        setLastCoords(current);

        const FESTIVAL_COORDS = process.env.APP_ENV === 'dev' ? HAVIROV_COORDS : VSETIN_COORDS;

        const distance = getDistanceInMeters(current, FESTIVAL_COORDS);
        console.log(`📏 Distance from festival: ${distance}m`);
        setIsInside(distance <= MAX_DISTANCE_METERS);
    }, [coords, freshCoords, forceUpdateKey]);

    return { isInFestivalArea: isInside, isUpdating };
};


