import Dagre from "@dagrejs/dagre";
import type { Node, Edge } from "@xyflow/react";

/**
 * Tier ordering — components higher in the list are placed higher on the canvas.
 * This creates a natural top-to-bottom data flow.
 */
const TIER_ORDER: Record<string, number> = {
  // Tier 0 — Client (top)
  client: 0,
  // Tier 1 — Edge / Entry
  dns: 1,
  firewall: 1,
  cdn: 1,
  blob_cdn: 1,
  // Tier 2 — Gateway / Routing
  api_gateway: 2,
  rate_limiter: 2,
  load_balancer: 2,
  // Tier 3 — Application
  api_server: 3,
  auth_service: 3,
  // Tier 4 — Processing
  queue: 4,
  worker: 4,
  message_broker: 4,
  notification_service: 4,
  ml_service: 4,
  // Tier 5 — Data
  cache: 5,
  database: 5,
  nosql_database: 5,
  read_replica: 5,
  search_engine: 5,
  object_storage: 5,
  analytics_db: 5,
  // Tier 6 — Infrastructure (side)
  monitoring: 6,
  container_orchestrator: 6,
  service_mesh: 6,
};

function getTier(nodeType: string): number {
  return TIER_ORDER[nodeType] ?? 3;
}

interface LayoutOptions {
  direction?: "TB" | "LR";
  nodeWidth?: number;
  nodeHeight?: number;
  rankSep?: number;
  nodeSep?: number;
}

/**
 * Auto-layout nodes using dagre (directed acyclic graph layout).
 * Returns a new array of nodes with updated positions.
 * Edges are unchanged — React Flow re-routes them automatically.
 */
export function autoLayout(
  nodes: Node[],
  edges: Edge[],
  options: LayoutOptions = {}
): Node[] {
  if (nodes.length === 0) return nodes;

  const {
    direction = "TB",
    nodeWidth = 200,
    nodeHeight = 80,
    rankSep = 100,
    nodeSep = 60,
  } = options;

  const g = new Dagre.graphlib.Graph().setDefaultEdgeLabel(() => ({}));
  g.setGraph({
    rankdir: direction,
    ranksep: rankSep,
    nodesep: nodeSep,
    marginx: 50,
    marginy: 50,
  });

  // Add nodes with tier-based rank hints
  for (const node of nodes) {
    const type = (node.data as Record<string, unknown>).type as string;
    const tier = getTier(type);
    g.setNode(node.id, {
      width: nodeWidth,
      height: nodeHeight,
      rank: tier,
    });
  }

  // Add edges
  for (const edge of edges) {
    g.setEdge(edge.source, edge.target);
  }

  Dagre.layout(g);

  return nodes.map((node) => {
    const pos = g.node(node.id);
    return {
      ...node,
      position: {
        x: pos.x - nodeWidth / 2,
        y: pos.y - nodeHeight / 2,
      },
    };
  });
}
