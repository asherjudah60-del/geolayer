import { create } from 'zustand';

export type LocationCoordinates = {
  latitude: number;
  longitude: number;
};

type LocationState = {
  latitude: number | null;
  longitude: number | null;
  setLocation: (coordinates: LocationCoordinates) => void;
};

export const useLocationStore = create<LocationState>((set) => ({
  latitude: null,
  longitude: null,
  setLocation: ({ latitude, longitude }) => set({ latitude, longitude }),
}));
