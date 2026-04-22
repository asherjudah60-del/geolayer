import { useEffect } from 'react';
import { type RealtimeChannel } from '@supabase/supabase-js';

import {
  fetchNodes,
  startNodeRealtimeSync,
  stopNodeRealtimeSync,
} from '@/services/nodeSyncService';
import { useNodeStore } from '@/state/useNodeStore';

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unexpected error while syncing nodes.';
}

export function useNodeSync(): void {
  const setNodes = useNodeStore((state) => state.setNodes);
  const upsertNode = useNodeStore((state) => state.upsertNode);
  const removeNode = useNodeStore((state) => state.removeNode);
  const setSyncState = useNodeStore((state) => state.setSyncState);

  useEffect(() => {
    let isMounted = true;
    let channel: RealtimeChannel | null = null;

    async function initializeNodeSync() {
      try {
        setSyncState('loading', null);

        const initialNodes = await fetchNodes();

        if (!isMounted) {
          return;
        }

        setNodes(initialNodes);

        channel = startNodeRealtimeSync({
          onNodeUpsert: (node) => {
            if (!isMounted) {
              return;
            }

            upsertNode(node);
          },
          onNodeDelete: (nodeId) => {
            if (!isMounted) {
              return;
            }

            removeNode(nodeId);
          },
          onError: (message) => {
            if (!isMounted) {
              return;
            }

            setSyncState('error', message);
          },
          onStatusChange: (status) => {
            if (!isMounted) {
              return;
            }

            if (status === 'SUBSCRIBED') {
              setSyncState('live', null);
              return;
            }

            if (status === 'CLOSED') {
              setSyncState('idle', null);
            }
          },
        });
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setNodes([]);
        setSyncState('error', getErrorMessage(error));
      }
    }

    void initializeNodeSync();

    return () => {
      isMounted = false;
      void stopNodeRealtimeSync(channel);
    };
  }, [removeNode, setNodes, setSyncState, upsertNode]);
}
