import type { LocationCoordinates } from '@/state/useLocationStore';
import type { NodeType } from '@/state/useNodeStore';

const EARTH_RADIUS_KM = 6371;

function toRadians(value: number): number {
  return (value * Math.PI) / 180;
}

function toDegrees(value: number): number {
  return (value * 180) / Math.PI;
}

export function calculateDistanceKm(
  start: LocationCoordinates,
  end: LocationCoordinates
): number {
  const latitudeDelta = toRadians(end.latitude - start.latitude);
  const longitudeDelta = toRadians(end.longitude - start.longitude);
  const startLatitude = toRadians(start.latitude);
  const endLatitude = toRadians(end.latitude);

  const haversine =
    Math.sin(latitudeDelta / 2) * Math.sin(latitudeDelta / 2) +
    Math.cos(startLatitude) *
      Math.cos(endLatitude) *
      Math.sin(longitudeDelta / 2) *
      Math.sin(longitudeDelta / 2);

  const centralAngle =
    2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));

  return EARTH_RADIUS_KM * centralAngle;
}

export function calculateBearingDegrees(
  start: LocationCoordinates,
  end: LocationCoordinates
): number {
  const startLatitude = toRadians(start.latitude);
  const endLatitude = toRadians(end.latitude);
  const longitudeDelta = toRadians(end.longitude - start.longitude);

  const y = Math.sin(longitudeDelta) * Math.cos(endLatitude);
  const x =
    Math.cos(startLatitude) * Math.sin(endLatitude) -
    Math.sin(startLatitude) *
      Math.cos(endLatitude) *
      Math.cos(longitudeDelta);

  return (toDegrees(Math.atan2(y, x)) + 360) % 360;
}

export function getCompassDirection(bearingDegrees: number): string {
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const directionIndex = Math.round(bearingDegrees / 45) % directions.length;

  return directions[directionIndex];
}

export function formatDistance(distanceKm: number): string {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }

  return `${distanceKm.toFixed(distanceKm < 10 ? 1 : 0)} km`;
}

export function estimateTravelMinutes(
  distanceKm: number,
  speedKmPerHour: number
): number {
  if (speedKmPerHour <= 0) {
    return 0;
  }

  return Math.max(1, Math.round((distanceKm / speedKmPerHour) * 60));
}

export function getDistanceBand(distanceKm: number): string {
  if (distanceKm < 0.5) {
    return 'Immediate';
  }

  if (distanceKm < 3) {
    return 'Nearby';
  }

  if (distanceKm < 10) {
    return 'Local';
  }

  return 'Extended';
}

export function getMatchPriority(
  nodeType: NodeType,
  distanceKm: number | null
): string {
  if (nodeType === 'intent') {
    return distanceKm !== null && distanceKm < 5 ? 'High' : 'Medium';
  }

  if (nodeType === 'service') {
    return distanceKm !== null && distanceKm < 10 ? 'High' : 'Medium';
  }

  return 'Low';
}

export function getMatchStrategy(nodeType: NodeType): string {
  if (nodeType === 'intent') {
    return 'Use this intent node as a demand signal and rank nearby services against it.';
  }

  if (nodeType === 'service') {
    return 'Evaluate this service node against active intent and nearby user demand.';
  }

  return 'Treat this user node as the origin profile for routing and matching flows.';
}

export function getMatchEngineKey(nodeType: NodeType): string {
  if (nodeType === 'intent') {
    return 'matcher.intent-service';
  }

  if (nodeType === 'service') {
    return 'matcher.service-intent';
  }

  return 'matcher.user-context';
}
