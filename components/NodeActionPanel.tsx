import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  calculateBearingDegrees,
  calculateDistanceKm,
  estimateTravelMinutes,
  formatDistance,
  getCompassDirection,
  getDistanceBand,
  getMatchEngineKey,
  getMatchPriority,
  getMatchStrategy,
} from '@/services/geospatialService';
import type { LocationCoordinates } from '@/state/useLocationStore';
import type { NodeSyncStatus, GeoNode } from '@/state/useNodeStore';
import type { NodeActionType } from '@/types/nodeActions';

type NodeActionPanelProps = {
  action: NodeActionType;
  node: GeoNode;
  bottomOffset: number;
  syncStatus: NodeSyncStatus;
  userCoordinates: LocationCoordinates | null;
  onClose: () => void;
  onPrimaryPress?: () => void;
};

type Metric = {
  label: string;
  value: string;
};

function getSourceLabel(node: GeoNode, syncStatus: NodeSyncStatus): string {
  if (node.type === 'user') {
    return 'Device GPS';
  }

  if (syncStatus === 'live') {
    return 'Supabase Live';
  }

  if (syncStatus === 'loading') {
    return 'Syncing';
  }

  if (syncStatus === 'error') {
    return 'Fallback Cache';
  }

  return 'Local Store';
}

function buildActionCopy(
  action: NodeActionType,
  node: GeoNode,
  userCoordinates: LocationCoordinates | null,
  syncStatus: NodeSyncStatus
): {
  eyebrow: string;
  title: string;
  summary: string;
  primaryLabel: string;
  metrics: Metric[];
} {
  const distanceKm = userCoordinates
    ? calculateDistanceKm(userCoordinates, node)
    : null;
  const bearing = userCoordinates
    ? calculateBearingDegrees(userCoordinates, node)
    : null;

  if (action === 'inspect') {
    return {
      eyebrow: 'Inspect',
      title: 'Node Inspection',
      summary:
        'Review node identity, source health, and spatial context before triggering downstream workflows.',
      primaryLabel: 'Focus Node',
      metrics: [
        { label: 'Node ID', value: node.id },
        { label: 'Source', value: getSourceLabel(node, syncStatus) },
        {
          label: 'Range',
          value: distanceKm !== null ? formatDistance(distanceKm) : 'Awaiting user lock',
        },
      ],
    };
  }

  if (action === 'match') {
    return {
      eyebrow: 'Match',
      title: 'Match Readiness',
      summary: getMatchStrategy(node.type),
      primaryLabel: 'Focus Node',
      metrics: [
        {
          label: 'Priority',
          value: getMatchPriority(node.type, distanceKm),
        },
        {
          label: 'Reach',
          value: distanceKm !== null ? getDistanceBand(distanceKm) : 'Pending',
        },
        {
          label: 'Engine',
          value: getMatchEngineKey(node.type),
        },
      ],
    };
  }

  const routeDistance = distanceKm ?? 0;
  const travelMinutes = estimateTravelMinutes(routeDistance, 4.5);
  const heading =
    bearing !== null ? getCompassDirection(bearing) : 'Pending GPS';

  return {
    eyebrow: 'Route',
    title: 'Route Preview',
    summary:
      userCoordinates !== null
        ? 'Preview the direct corridor from your live position to the selected node.'
        : 'Waiting for live location to generate a route corridor.',
    primaryLabel: 'Fit Route',
    metrics: [
      {
        label: 'Distance',
        value: userCoordinates !== null ? formatDistance(routeDistance) : 'Unavailable',
      },
      {
        label: 'Heading',
        value: heading,
      },
      {
        label: 'ETA',
        value: userCoordinates !== null ? `${travelMinutes} min walk` : 'Unavailable',
      },
    ],
  };
}

export default function NodeActionPanel({
  action,
  node,
  bottomOffset,
  syncStatus,
  userCoordinates,
  onClose,
  onPrimaryPress,
}: NodeActionPanelProps) {
  const copy = buildActionCopy(action, node, userCoordinates, syncStatus);

  return (
    <View pointerEvents="box-none" style={[styles.wrapper, { bottom: bottomOffset }]}>
      <View style={styles.panel}>
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>{copy.eyebrow}</Text>
            <Text style={styles.title}>{copy.title}</Text>
            <Text style={styles.summary}>{copy.summary}</Text>
          </View>

          <Pressable accessibilityRole="button" onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeButtonLabel}>Dismiss</Text>
          </Pressable>
        </View>

        <View style={styles.metricsGrid}>
          {copy.metrics.map((metric) => (
            <View key={metric.label} style={styles.metricCard}>
              <Text style={styles.metricLabel}>{metric.label}</Text>
              <Text style={styles.metricValue}>{metric.value}</Text>
            </View>
          ))}
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={onPrimaryPress}
          style={styles.primaryButton}>
          <Text style={styles.primaryButtonLabel}>{copy.primaryLabel}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
  },
  panel: {
    backgroundColor: 'rgba(15, 23, 42, 0.96)',
    borderRadius: 22,
    paddingHorizontal: 18,
    paddingVertical: 18,
    shadowColor: '#020617',
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: {
      width: 0,
      height: 10,
    },
    elevation: 7,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerCopy: {
    flex: 1,
  },
  eyebrow: {
    color: '#93C5FD',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  title: {
    color: '#F8FAFC',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 6,
  },
  summary: {
    color: '#CBD5E1',
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
  },
  closeButton: {
    backgroundColor: 'rgba(148, 163, 184, 0.18)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  closeButtonLabel: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '700',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 16,
  },
  metricCard: {
    minWidth: '30%',
    flexGrow: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  metricLabel: {
    color: '#93C5FD',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  metricValue: {
    color: '#F8FAFC',
    fontSize: 14,
    fontWeight: '700',
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#38BDF8',
    borderRadius: 16,
    marginTop: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  primaryButtonLabel: {
    color: '#082F49',
    fontSize: 14,
    fontWeight: '800',
  },
});
