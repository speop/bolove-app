import {createContext} from "react";

export type Coords = {
    latitude: number;
    longitude: number;
};

export type LocationContextType = {
    coords: Coords | null;
};

export const LocationContext = createContext<LocationContextType>({
    coords: null,
});
