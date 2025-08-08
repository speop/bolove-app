import {createContext} from "react";

export type Coords = {
    latitude: number;
    longitude: number;
};

export type LocationContextType = {
    coords: Coords | null;
    freshCoords: Coords | null;
    updateLocation: () => Promise<void>;
};

export const LocationContext = createContext<LocationContextType>({
    coords: null,
    freshCoords: null,
    updateLocation: () => Promise.resolve(),
});
