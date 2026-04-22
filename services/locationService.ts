import * as Location from 'expo-location';

import type { LocationCoordinates } from '@/state/useLocationStore';

export type LocationSubscription = Location.LocationSubscription;

const CURRENT_LOCATION_OPTIONS: Location.LocationOptions = {
  accuracy: Location.Accuracy.Balanced,
};

const LIVE_TRACKING_OPTIONS: Location.LocationOptions = {
  accuracy: Location.Accuracy.High,
  distanceInterval: 5,
  timeInterval: 4000,
  mayShowUserSettingsDialog: true,
};

function toLocationCoordinates(
  coords: Location.LocationObjectCoords
): LocationCoordinates {
  return {
    latitude: coords.latitude,
    longitude: coords.longitude,
  };
}

export async function requestLocationPermission(): Promise<boolean> {
  const { status } = await Location.requestForegroundPermissionsAsync();

  return status === Location.PermissionStatus.GRANTED;
}

export async function getInitialLocation(): Promise<LocationCoordinates | null> {
  const lastKnownLocation = await Location.getLastKnownPositionAsync();

  if (lastKnownLocation) {
    return toLocationCoordinates(lastKnownLocation.coords);
  }

  const currentLocation = await Location.getCurrentPositionAsync(
    CURRENT_LOCATION_OPTIONS
  );

  return toLocationCoordinates(currentLocation.coords);
}

export async function startLocationTracking(
  onLocationUpdate: (coordinates: LocationCoordinates) => void
): Promise<LocationSubscription> {
  return Location.watchPositionAsync(
    LIVE_TRACKING_OPTIONS,
    ({ coords }) => {
      onLocationUpdate(toLocationCoordinates(coords));
    }
  );
}

export function stopLocationTracking(
  subscription: LocationSubscription | null
): void {
  subscription?.remove();
}
