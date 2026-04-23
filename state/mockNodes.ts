import type { GeoNode } from './useNodeStore';

export const MOCK_NODES: GeoNode[] = [
  {
    id: 'intent-1',
    latitude: -15.4182,
    longitude: 28.2846,
    type: 'intent',
    title: 'Intent: Need help here',
  },
  {
    id: 'service-1',
    latitude: -15.4159,
    longitude: 28.2819,
    type: 'service',
    title: 'Service: Nearby provider',
  },
];

