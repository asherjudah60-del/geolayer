import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import MapView, {
  Polyline,
  type MapPressEvent,
  type Region,
} from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import NodeActionPanel from '@/components/NodeActionPanel';
import NodeDetailsSheet from '@/components/NodeDetailsSheet';
import NodeMarker from '@/components/NodeMarker';
import { useNodeSync } from '@/hooks/useNodeSync';
import {
  getInitialLocation,
  requestLocationPermission,
  startLocationTracking,
  stopLocationTracking,
  type LocationSubscription,
} from '@/services/locationService';
import type { LocationCoordinates } from '@/state/useLocationStore';
import { useLocationStore } from '@/state/useLocationStore';
import { useMapViewStore } from '@/state/useMapViewStore';
import { MOCK_NODES } from '@/state/mockNodes';
import type { GeoNode } from '@/state/useNodeStore';
import { useNodeStore } from '@/state/useNodeStore';
import type { NodeActionType } from '@/types/nodeActions';

const DEFAULT_REGION: Region = {
  latitude: -15.4167,
  longitude: 28.2833,
  latitudeDelta: 0.08,
  longitudeDelta: 0.08,
};

const LIVE_REGION_DELTA = {
  latitudeDelta: 0.012,
  longitudeDelta: 0.012,
};
const SHEET_SPACING = 12;
const DETAILS_SHEET_HEIGHT = 204;
const ACTION_PANEL_HEIGHT = 246;

function buildRegion({ latitude, longitude }: LocationCoordinates): Region {
  return {
    latitude,
    longitude,
    ...LIVE_REGION_DELTA,
  };
}

export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView | null>(null);
  const locationSubscriptionRef = useRef<LocationSubscription | null>(null);
  const isProgrammaticMoveRef = useRef(false);
  const mapGestureActiveRef = useRef(false);

  const latitude = useLocationStore((state) => state.latitude);
  const longitude = useLocationStore((state) => state.longitude);
  const setLocation = useLocationStore((state) => state.setLocation);
  const followUser = useMapViewStore((state) => state.followUser);
  const setFollowUser = useMapViewStore((state) => state.setFollowUser);
  const toggleFollowUser = useMapViewStore((state) => state.toggleFollowUser);
  const nodes = useNodeStore((state) => state.nodes);
  const setNodes = useNodeStore((state) => state.setNodes);
  const nodeSyncStatus = useNodeStore((state) => state.syncStatus);
  const nodeSyncError = useNodeStore((state) => state.syncError);
  const selectedNodeId = useNodeStore((state) => state.selectedNodeId);
  const selectNode = useNodeStore((state) => state.selectNode);
  const clearSelectedNode = useNodeStore((state) => state.clearSelectedNode);

  const [isLoadingLocation, setIsLoadingLocation] = useState(true);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [activeNodeAction, setActiveNodeAction] = useState<NodeActionType | null>(
    null
  );

  useNodeSync();

  useEffect(() => {
    if (nodes.length === 0) {
      setNodes(MOCK_NODES);
    }
  }, [nodes.length, setNodes]);

  const centerMap = useCallback((coordinates: LocationCoordinates) => {
    isProgrammaticMoveRef.current = true;
    mapRef.current?.animateToRegion(buildRegion(coordinates), 600);
  }, []);

  const syncCameraToUser = useCallback(() => {
    if (latitude === null || longitude === null) {
      return;
    }

    centerMap({ latitude, longitude });
  }, [centerMap, latitude, longitude]);

  const handleToggleFollowUser = useCallback(() => {
    const nextFollowUser = !followUser;

    toggleFollowUser();

    if (nextFollowUser) {
      syncCameraToUser();
    }
  }, [followUser, syncCameraToUser, toggleFollowUser]);

  const handleRecenterPress = useCallback(() => {
    setFollowUser(true);
    syncCameraToUser();
  }, [setFollowUser, syncCameraToUser]);

  const handleMapTouchMove = useCallback(() => {
    mapGestureActiveRef.current = true;
  }, []);

  const handleRegionChangeComplete = useCallback(() => {
    if (isProgrammaticMoveRef.current) {
      isProgrammaticMoveRef.current = false;
      mapGestureActiveRef.current = false;
      return;
    }

    if (mapGestureActiveRef.current && followUser) {
      setFollowUser(false);
    }

    mapGestureActiveRef.current = false;
  }, [followUser, setFollowUser]);

  const handleMapPress = useCallback(
    (event: MapPressEvent) => {
      if (event.nativeEvent.action === 'marker-press') {
        return;
      }

      setActiveNodeAction(null);
      clearSelectedNode();
    },
    [clearSelectedNode]
  );

  useEffect(() => {
    let isMounted = true;

    async function initializeLocationTracking() {
      try {
        setIsLoadingLocation(true);
        setLocationError(null);

        const hasPermission = await requestLocationPermission();

        if (!isMounted) {
          return;
        }

        if (!hasPermission) {
          setLocationError(
            'Location permission is required to center the map on your position.'
          );
          setIsLoadingLocation(false);
          return;
        }

        const initialLocation = await getInitialLocation();

        if (!isMounted) {
          return;
        }

        if (initialLocation) {
          setLocation(initialLocation);
        }

        const subscription = await startLocationTracking((coordinates) => {
          setLocation(coordinates);
        });

        if (!isMounted) {
          stopLocationTracking(subscription);
          return;
        }

        locationSubscriptionRef.current = subscription;
        setIsLoadingLocation(false);
      } catch {
        if (!isMounted) {
          return;
        }

        setLocationError(
          'Unable to start live location tracking. Check device location services and try again.'
        );
        setIsLoadingLocation(false);
      }
    }

    void initializeLocationTracking();

    return () => {
      isMounted = false;
      stopLocationTracking(locationSubscriptionRef.current);
      locationSubscriptionRef.current = null;
    };
  }, [setLocation]);

  useEffect(() => {
    if (!followUser || latitude === null || longitude === null) {
      return;
    }

    centerMap({ latitude, longitude });
  }, [centerMap, followUser, latitude, longitude]);

  const userNode = useMemo<GeoNode | null>(() => {
    if (latitude === null || longitude === null) {
      return null;
    }

    return {
      id: 'user-live-node',
      latitude,
      longitude,
      type: 'user',
      title: 'Your Position',
    };
  }, [latitude, longitude]);

  const selectedNode = useMemo<GeoNode | null>(() => {
    if (!selectedNodeId) {
      return null;
    }

    if (userNode?.id === selectedNodeId) {
      return userNode;
    }

    return nodes.find((node) => node.id === selectedNodeId) ?? null;
  }, [nodes, selectedNodeId, userNode]);

  const handleNodePress = useCallback(
    (node: GeoNode) => {
      setActiveNodeAction((currentAction) =>
        node.id === selectedNodeId ? currentAction : null
      );
      selectNode(node.id);
    },
    [selectNode, selectedNodeId]
  );

  const userCoordinates = useMemo<LocationCoordinates | null>(() => {
    if (latitude === null || longitude === null) {
      return null;
    }

    return { latitude, longitude };
  }, [latitude, longitude]);

  const routeCoordinates = useMemo(() => {
    if (
      activeNodeAction !== 'route' ||
      !selectedNode ||
      !userCoordinates ||
      selectedNode.id === 'user-live-node'
    ) {
      return [];
    }

    return [
      userCoordinates,
      {
        latitude: selectedNode.latitude,
        longitude: selectedNode.longitude,
      },
    ];
  }, [activeNodeAction, selectedNode, userCoordinates]);

  const focusNode = useCallback((node: GeoNode) => {
    centerMap({
      latitude: node.latitude,
      longitude: node.longitude,
    });
  }, [centerMap]);

  const fitRouteToNode = useCallback(
    (node: GeoNode) => {
      if (!userCoordinates) {
        focusNode(node);
        return;
      }

      isProgrammaticMoveRef.current = true;
      mapRef.current?.fitToCoordinates(
        [
          userCoordinates,
          {
            latitude: node.latitude,
            longitude: node.longitude,
          },
        ],
        {
          animated: true,
          edgePadding: {
            top: 120,
            right: 80,
            bottom: 320,
            left: 80,
          },
        }
      );
    },
    [focusNode, userCoordinates]
  );

  const handleInspectPress = useCallback((node: GeoNode) => {
    selectNode(node.id);
    setActiveNodeAction('inspect');
  }, [selectNode]);

  const handleMatchPress = useCallback((node: GeoNode) => {
    selectNode(node.id);
    setActiveNodeAction('match');
  }, [selectNode]);

  const handleRoutePress = useCallback((node: GeoNode) => {
    selectNode(node.id);
    setActiveNodeAction('route');
    fitRouteToNode(node);
  }, [fitRouteToNode, selectNode]);

  const handleCloseActionPanel = useCallback(() => {
    setActiveNodeAction(null);
  }, []);

  useEffect(() => {
    if (!selectedNode) {
      setActiveNodeAction(null);
    }
  }, [selectedNode]);

  const overlayOffsetTop = insets.top + 12;
  const overlayOffsetBottom = insets.bottom + 24;
  const nodeCount = nodes.length + (userNode ? 1 : 0);
  const isLoadingNodes = nodeSyncStatus === 'loading';
  const bottomOverlayMessage =
    locationError ??
    (isLoadingLocation
      ? 'Syncing live location...'
      : nodeSyncError ??
        (isLoadingNodes ? 'Syncing live nodes from Supabase...' : null));
  const showsBottomOverlay = bottomOverlayMessage !== null;
  const selectionSheetBottom = overlayOffsetBottom + (showsBottomOverlay ? 92 : 0);
  const controlOffsetBottom =
    selectionSheetBottom +
    (selectedNode ? DETAILS_SHEET_HEIGHT : 0) +
    (activeNodeAction ? ACTION_PANEL_HEIGHT + SHEET_SPACING : 0);
  const activeActionBottomOffset =
    selectionSheetBottom + DETAILS_SHEET_HEIGHT + SHEET_SPACING;

  let nodeStatusLabel = 'Idle';

  if (nodeSyncStatus === 'live') {
    nodeStatusLabel = 'Live';
  } else if (nodeSyncStatus === 'loading') {
    nodeStatusLabel = 'Syncing';
  } else if (nodeSyncStatus === 'error') {
    nodeStatusLabel = 'Offline';
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        initialRegion={DEFAULT_REGION}
        loadingEnabled
        onPanDrag={handleMapTouchMove}
        onPress={handleMapPress}
        onRegionChangeComplete={handleRegionChangeComplete}
        onTouchMove={handleMapTouchMove}
        showsCompass
        showsMyLocationButton={false}
        showsUserLocation={false}
        style={styles.map}
        toolbarEnabled={false}>
        {routeCoordinates.length === 2 ? (
          <Polyline
            coordinates={routeCoordinates}
            lineDashPattern={[10, 8]}
            strokeColor="#0EA5E9"
            strokeWidth={4}
          />
        ) : null}
        {nodes.map((node) => (
          <NodeMarker
            key={node.id}
            isSelected={selectedNode?.id === node.id}
            node={node}
            onPress={handleNodePress}
          />
        ))}
        {userNode ? (
          <NodeMarker
            isSelected={selectedNode?.id === userNode.id}
            node={userNode}
            onPress={handleNodePress}
          />
        ) : null}
      </MapView>

      <View
        pointerEvents="box-none"
        style={[styles.topOverlay, { top: overlayOffsetTop }]}>
        <View style={styles.statusPill}>
          <Text style={styles.statusLabel}>GeoLayer Live</Text>
          <Text style={styles.statusValue}>
            {userNode
              ? `${userNode.latitude.toFixed(4)}, ${userNode.longitude.toFixed(4)}`
              : 'Acquiring location'}
          </Text>
        </View>
        <View style={styles.statusPill}>
          <Text style={styles.statusLabel}>Nodes</Text>
          <Text style={styles.statusValue}>{nodeCount}</Text>
          <Text style={styles.statusCaption}>{nodeStatusLabel}</Text>
        </View>
      </View>

      <View
        pointerEvents="box-none"
        style={[styles.mapControls, { bottom: controlOffsetBottom }]}>
        <Pressable
          accessibilityRole="button"
          onPress={handleToggleFollowUser}
          style={({ pressed }) => [
            styles.controlButton,
            followUser ? styles.controlButtonActive : styles.controlButtonInactive,
            pressed ? styles.controlButtonPressed : null,
          ]}>
          <Text
            style={[
              styles.controlButtonEyebrow,
              followUser
                ? styles.controlButtonEyebrowActive
                : styles.controlButtonEyebrowInactive,
            ]}>
            Camera
          </Text>
          <Text
            style={[
              styles.controlButtonLabel,
              followUser
                ? styles.controlButtonLabelActive
                : styles.controlButtonLabelInactive,
            ]}>
            {followUser ? 'Following User' : 'Manual View'}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          disabled={!userNode}
          onPress={handleRecenterPress}
          style={({ pressed }) => [
            styles.recenterButton,
            !userNode ? styles.recenterButtonDisabled : null,
            pressed && userNode ? styles.controlButtonPressed : null,
          ]}>
          <Text style={styles.recenterButtonLabel}>Recenter</Text>
        </Pressable>
      </View>

      {selectedNode ? (
        <NodeDetailsSheet
          activeAction={activeNodeAction}
          bottomOffset={selectionSheetBottom}
          node={selectedNode}
          onClose={clearSelectedNode}
          onInspectPress={handleInspectPress}
          onMatchPress={handleMatchPress}
          onRoutePress={handleRoutePress}
        />
      ) : null}

      {selectedNode && activeNodeAction ? (
        <NodeActionPanel
          action={activeNodeAction}
          bottomOffset={activeActionBottomOffset}
          node={selectedNode}
          onClose={handleCloseActionPanel}
          onPrimaryPress={() =>
            activeNodeAction === 'route'
              ? fitRouteToNode(selectedNode)
              : focusNode(selectedNode)
          }
          syncStatus={nodeSyncStatus}
          userCoordinates={userCoordinates}
        />
      ) : null}

      {showsBottomOverlay && (
        <View style={[styles.bottomOverlay, { bottom: overlayOffsetBottom }]}>
          {isLoadingLocation || isLoadingNodes ? (
            <ActivityIndicator color="#111827" />
          ) : null}
          <Text style={styles.bottomOverlayText}>{bottomOverlayMessage}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#E5EEF4',
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  topOverlay: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  statusPill: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    shadowColor: '#0F172A',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: {
      width: 0,
      height: 8,
    },
    elevation: 3,
  },
  statusLabel: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  statusValue: {
    color: '#0F172A',
    fontSize: 14,
    fontWeight: '700',
  },
  statusCaption: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 6,
  },
  mapControls: {
    position: 'absolute',
    right: 16,
    alignItems: 'flex-end',
    gap: 12,
  },
  controlButton: {
    minWidth: 156,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    shadowColor: '#0F172A',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: {
      width: 0,
      height: 8,
    },
    elevation: 4,
  },
  controlButtonActive: {
    backgroundColor: '#0F172A',
  },
  controlButtonInactive: {
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
  },
  controlButtonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
  controlButtonEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  controlButtonEyebrowActive: {
    color: '#94A3B8',
  },
  controlButtonEyebrowInactive: {
    color: '#475569',
  },
  controlButtonLabel: {
    fontSize: 15,
    fontWeight: '700',
  },
  controlButtonLabelActive: {
    color: '#F8FAFC',
  },
  controlButtonLabelInactive: {
    color: '#0F172A',
  },
  recenterButton: {
    minWidth: 124,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    paddingHorizontal: 16,
    paddingVertical: 13,
    shadowColor: '#0F172A',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: {
      width: 0,
      height: 8,
    },
    elevation: 4,
  },
  recenterButtonDisabled: {
    opacity: 0.48,
  },
  recenterButtonLabel: {
    color: '#0F172A',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  bottomOverlay: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderRadius: 18,
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 16,
    shadowColor: '#0F172A',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: {
      width: 0,
      height: 8,
    },
    elevation: 4,
  },
  bottomOverlayText: {
    color: '#0F172A',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
});
