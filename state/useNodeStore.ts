import { create } from 'zustand';

export type NodeType = 'user' | 'intent' | 'service';
export type NodeSyncStatus = 'idle' | 'loading' | 'live' | 'error';

export type GeoNode = {
  id: string;
  latitude: number;
  longitude: number;
  type: NodeType;
  title: string;
};

type NodeState = {
  nodes: GeoNode[];
  syncStatus: NodeSyncStatus;
  syncError: string | null;
  selectedNodeId: string | null;
  setNodes: (nodes: GeoNode[]) => void;
  addNode: (node: GeoNode) => void;
  upsertNode: (node: GeoNode) => void;
  removeNode: (nodeId: string) => void;
  clearNodes: () => void;
  setSyncState: (syncStatus: NodeSyncStatus, syncError?: string | null) => void;
  selectNode: (nodeId: string) => void;
  clearSelectedNode: () => void;
};

function upsertNodeCollection(nodes: GeoNode[], nextNode: GeoNode): GeoNode[] {
  const existingNodeIndex = nodes.findIndex(
    (existingNode) => existingNode.id === nextNode.id
  );

  if (existingNodeIndex === -1) {
    return [...nodes, nextNode];
  }

  const nextNodes = [...nodes];
  nextNodes[existingNodeIndex] = nextNode;

  return nextNodes;
}

function retainSelectedNodeId(
  selectedNodeId: string | null,
  nodes: GeoNode[]
): string | null {
  if (!selectedNodeId || selectedNodeId === 'user-live-node') {
    return selectedNodeId;
  }

  return nodes.some((node) => node.id === selectedNodeId) ? selectedNodeId : null;
}

export const useNodeStore = create<NodeState>((set) => ({
  nodes: [],
  syncStatus: 'idle',
  syncError: null,
  selectedNodeId: null,
  setNodes: (nodes) =>
    set((state) => ({
      nodes,
      selectedNodeId: retainSelectedNodeId(state.selectedNodeId, nodes),
    })),
  addNode: (node) =>
    set((state) => ({
      nodes: upsertNodeCollection(state.nodes, node),
    })),
  upsertNode: (node) =>
    set((state) => ({
      nodes: upsertNodeCollection(state.nodes, node),
    })),
  removeNode: (nodeId) =>
    set((state) => ({
      nodes: state.nodes.filter((node) => node.id !== nodeId),
      selectedNodeId:
        state.selectedNodeId === nodeId ? null : state.selectedNodeId,
    })),
  clearNodes: () =>
    set((state) => ({
      nodes: [],
      selectedNodeId:
        state.selectedNodeId === 'user-live-node' ? state.selectedNodeId : null,
    })),
  setSyncState: (syncStatus, syncError = null) => set({ syncStatus, syncError }),
  selectNode: (nodeId) => set({ selectedNodeId: nodeId }),
  clearSelectedNode: () => set({ selectedNodeId: null }),
}));
