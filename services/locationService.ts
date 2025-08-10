import {useContext, useEffect, useState} from 'react';
import { LocationContext } from '@/providers/locationProvider/locationContext';
import {getDistanceInMeters} from "@/providers/locationProvider/locationProvider";

type Coords = {
    latitude: number;
    longitude: number;
};

const VSETIN_COORDS: Coords = { latitude: 49.3389, longitude: 17.9965 };
const HAVIROV_COORDS: Coords = { latitude: 49.7798, longitude: 18.4369 };
const MAX_DISTANCE_METERS = 10000;
const MIN_CHANGE_METERS = 1;



export const useIsInFestivalArea = (
    forceUpdateKey?: number
): { isInFestivalArea: boolean; isUpdating: boolean }   => {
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

        // Pokud se změnilo méně než 1m → ignoruj
        if (lastCoords && getDistanceInMeters(lastCoords, current) <= MIN_CHANGE_METERS) {
            return;
        }

        setLastCoords(current);

        const FESTIVAL_COORDS =
            process.env.APP_ENV === 'dev' ? HAVIROV_COORDS : VSETIN_COORDS;

        const distance = getDistanceInMeters(current, FESTIVAL_COORDS);
        console.log(`📏 Distance from festival: ${distance}m, inside: ${distance <= MAX_DISTANCE_METERS}`);

        setIsInside(distance <= MAX_DISTANCE_METERS);
    }, [coords, freshCoords, forceUpdateKey]);

    return { isInFestivalArea: isInside, isUpdating };
};


