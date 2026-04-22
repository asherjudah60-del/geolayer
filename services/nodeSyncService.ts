import { type RealtimeChannel } from '@supabase/supabase-js';

import { getSupabaseClient, getSupabaseConfigError } from '@/services/supabaseClient';
import type { GeoNode, NodeType } from '@/state/useNodeStore';

const NODE_TABLE = 'nodes';
const VALID_NODE_TYPES: NodeType[] = ['user', 'intent', 'service'];

type NodeRow = {
  id: string;
  latitude: number;
  longitude: number;
  type: NodeType;
  title: string;
};

type PartialNodeRow = Partial<NodeRow> & Record<string, unknown>;

type NodeSyncHandlers = {
  onNodeUpsert: (node: GeoNode) => void;
  onNodeDelete: (nodeId: string) => void;
  onError?: (message: string) => void;
  onStatusChange?: (status: string) => void;
};

function getClientOrThrow() {
  const supabase = getSupabaseClient();

  if (!supabase) {
    throw new Error(getSupabaseConfigError());
  }

  return supabase;
}

function isNodeType(value: unknown): value is NodeType {
  return typeof value === 'string' && VALID_NODE_TYPES.includes(value as NodeType);
}

function assertNumber(value: unknown, fieldName: string): number {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    throw new Error(`Supabase node payload is missing a valid ${fieldName}.`);
  }

  return value;
}

function assertString(value: unknown, fieldName: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`Supabase node payload is missing a valid ${fieldName}.`);
  }

  return value;
}

function mapRowToGeoNode(row: PartialNodeRow): GeoNode {
  const type = row.type;

  if (!isNodeType(type)) {
    throw new Error('Supabase node payload contains an unsupported node type.');
  }

  return {
    id: assertString(row.id, 'id'),
    latitude: assertNumber(row.latitude, 'latitude'),
    longitude: assertNumber(row.longitude, 'longitude'),
    type,
    title: assertString(row.title, 'title'),
  };
}

function getRealtimeDisconnectMessage(status: string): string | null {
  if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
    return 'Live node sync disconnected. Check the Supabase connection and realtime publication.';
  }

  return null;
}

export async function fetchNodes(): Promise<GeoNode[]> {
  const supabase = getClientOrThrow();
  const { data, error } = await supabase
    .from(NODE_TABLE)
    .select('id, latitude, longitude, type, title')
    .order('title', { ascending: true });

  if (error) {
    throw new Error(`Failed to load nodes from Supabase: ${error.message}`);
  }

  return data.map((row) => mapRowToGeoNode(row));
}

export function startNodeRealtimeSync({
  onNodeUpsert,
  onNodeDelete,
  onError,
  onStatusChange,
}: NodeSyncHandlers): RealtimeChannel {
  const supabase = getClientOrThrow();

  const channel = supabase
    .channel('public:nodes')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: NODE_TABLE },
      (payload) => {
        try {
          onNodeUpsert(mapRowToGeoNode(payload.new as PartialNodeRow));
        } catch (error) {
          onError?.(error instanceof Error ? error.message : 'Invalid node insert payload.');
        }
      }
    )
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: NODE_TABLE },
      (payload) => {
        try {
          onNodeUpsert(mapRowToGeoNode(payload.new as PartialNodeRow));
        } catch (error) {
          onError?.(error instanceof Error ? error.message : 'Invalid node update payload.');
        }
      }
    )
    .on(
      'postgres_changes',
      { event: 'DELETE', schema: 'public', table: NODE_TABLE },
      (payload) => {
        const nodeId = payload.old && typeof payload.old.id === 'string' ? payload.old.id : null;

        if (!nodeId) {
          onError?.('Received a node delete event without an id.');
          return;
        }

        onNodeDelete(nodeId);
      }
    );

  channel.subscribe((status) => {
    onStatusChange?.(status);

    const disconnectMessage = getRealtimeDisconnectMessage(status);

    if (disconnectMessage) {
      onError?.(disconnectMessage);
    }
  });

  return channel;
}

export async function stopNodeRealtimeSync(
  channel: RealtimeChannel | null
): Promise<void> {
  if (!channel) {
    return;
  }

  await channel.unsubscribe();
}
