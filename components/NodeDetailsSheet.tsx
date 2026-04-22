import { Pressable, StyleSheet, Text, View } from 'react-native';

import { getNodeMarkerColor } from '@/components/NodeMarker';
import type { GeoNode } from '@/state/useNodeStore';
import type { NodeActionType } from '@/types/nodeActions';

type NodeActionHandler = (node: GeoNode) => void;

export type NodeDetailsSheetProps = {
  node: GeoNode;
  bottomOffset: number;
  activeAction?: NodeActionType | null;
  onClose: () => void;
  onInspectPress?: NodeActionHandler;
  onMatchPress?: NodeActionHandler;
  onRoutePress?: NodeActionHandler;
};

function formatCoordinates(node: GeoNode): string {
  return `${node.latitude.toFixed(5)}, ${node.longitude.toFixed(5)}`;
}

export default function NodeDetailsSheet({
  node,
  bottomOffset,
  activeAction = null,
  onClose,
  onInspectPress,
  onMatchPress,
  onRoutePress,
}: NodeDetailsSheetProps) {
  const accentColor = getNodeMarkerColor(node.type);

  return (
    <View pointerEvents="box-none" style={[styles.wrapper, { bottom: bottomOffset }]}>
      <View style={styles.sheet}>
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <View style={styles.titleRow}>
              <View style={[styles.typeDot, { backgroundColor: accentColor }]} />
              <Text style={styles.title}>{node.title}</Text>
            </View>
            <Text style={styles.subtitle}>{node.type.toUpperCase()} NODE</Text>
          </View>

          <Pressable accessibilityRole="button" onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeButtonLabel}>Close</Text>
          </Pressable>
        </View>

        <View style={styles.metricsRow}>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>Coordinates</Text>
            <Text style={styles.metricValue}>{formatCoordinates(node)}</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>Type</Text>
            <Text style={styles.metricValue}>{node.type}</Text>
          </View>
        </View>

        <View style={styles.actionsRow}>
          <Pressable
            accessibilityRole="button"
            onPress={() => onInspectPress?.(node)}
            style={[
              styles.actionButton,
              activeAction === 'inspect' ? styles.actionButtonActive : null,
            ]}>
            <Text
              style={[
                styles.actionLabel,
                activeAction === 'inspect' ? styles.actionLabelActive : null,
              ]}>
              Inspect
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => onMatchPress?.(node)}
            style={[
              styles.actionButton,
              activeAction === 'match' ? styles.actionButtonActive : null,
            ]}>
            <Text
              style={[
                styles.actionLabel,
                activeAction === 'match' ? styles.actionLabelActive : null,
              ]}>
              Match
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => onRoutePress?.(node)}
            style={[
              styles.actionButton,
              activeAction === 'route' ? styles.actionButtonActive : null,
            ]}>
            <Text
              style={[
                styles.actionLabel,
                activeAction === 'route' ? styles.actionLabelActive : null,
              ]}>
              Route
            </Text>
          </Pressable>
        </View>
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
  sheet: {
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
    borderRadius: 22,
    paddingHorizontal: 18,
    paddingVertical: 18,
    shadowColor: '#0F172A',
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: {
      width: 0,
      height: 10,
    },
    elevation: 6,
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 4,
  },
  typeDot: {
    width: 12,
    height: 12,
    borderRadius: 999,
  },
  title: {
    color: '#0F172A',
    fontSize: 18,
    fontWeight: '800',
    flexShrink: 1,
  },
  subtitle: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  closeButton: {
    backgroundColor: '#E2E8F0',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  closeButtonLabel: {
    color: '#0F172A',
    fontSize: 12,
    fontWeight: '700',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  metricCard: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  metricLabel: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  metricValue: {
    color: '#0F172A',
    fontSize: 14,
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  actionButton: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  actionButtonActive: {
    backgroundColor: '#0F172A',
  },
  actionLabel: {
    color: '#0F172A',
    fontSize: 13,
    fontWeight: '700',
  },
  actionLabelActive: {
    color: '#F8FAFC',
  },
});
