import { useContext } from 'react';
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

export const useIsInFestivalArea = (): boolean => {
    const { coords } = useContext(LocationContext);

    if (!coords) return false;

    const FESTIVAL_COORDS = process.env.APP_ENV  === 'dev' ? HAVIROV_COORDS : VSETIN_COORDS;

    const distance = getDistanceInMeters(coords, FESTIVAL_COORDS);
    console.log(`distance: ${distance}, my coords: ${JSON.stringify(coords)}`);

    return distance <= MAX_DISTANCE_METERS;
};
