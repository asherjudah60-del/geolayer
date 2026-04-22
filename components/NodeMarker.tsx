import { Marker } from 'react-native-maps';

import type { GeoNode, NodeType } from '@/state/useNodeStore';

const NODE_MARKER_COLORS: Record<NodeType, string> = {
  user: '#7C3AED',
  intent: '#2563EB',
  service: '#16A34A',
};

export type NodeMarkerProps = {
  node: GeoNode;
  isSelected?: boolean;
  onPress?: (node: GeoNode) => void;
};

export function getNodeMarkerColor(type: NodeType): string {
  return NODE_MARKER_COLORS[type];
}

export default function NodeMarker({
  node,
  isSelected = false,
  onPress,
}: NodeMarkerProps) {
  return (
    <Marker
      coordinate={{
        latitude: node.latitude,
        longitude: node.longitude,
      }}
      description={node.type}
      identifier={node.id}
      onPress={() => onPress?.(node)}
      pinColor={getNodeMarkerColor(node.type)}
      tracksViewChanges={false}
      title={node.title}
      zIndex={isSelected ? 2 : 1}
    />
  );
}
