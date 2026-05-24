"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  type Node,
  type Edge,
  type OnConnect,
  type OnNodesChange,
  type OnEdgesChange,
  addEdge,
  applyNodeChanges,
  applyEdgeChanges,
  MarkerType,
  ReactFlowProvider,
  useReactFlow,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import toast from "react-hot-toast";
import ComponentNode from "@/components/diagram/ComponentNode";
import ComponentPalette from "@/components/diagram/ComponentPalette";
import PropertiesPanel from "@/components/diagram/PropertiesPanel";
import ScaleLevelBar from "@/components/diagram/ScaleLevelBar";
import ChallengePanel from "@/components/diagram/ChallengePanel";
import SimulationResults from "@/components/diagram/SimulationResults";
import CustomEdge from "@/components/diagram/CustomEdge";
import GuidedWizard from "@/components/diagram/GuidedWizard";
import { CATALOG_BY_TYPE } from "@/data/catalog";
import { SCALE_LEVELS } from "@/data/levels";
import {
  getProject,
  getOrCreateDesign,
  saveDesign,
  updateProjectLevel,
} from "@/lib/store";
import { runSimulation, type SimulationResult } from "@/lib/simulation";
import { autoLayout } from "@/lib/auto-layout";
import { serialize, parse, isDSL } from "@/lib/architecture-dsl";
import type { Design } from "@/data/types";

const nodeTypes = { component: ComponentNode };
const edgeTypes = { custom: CustomEdge };

const MUTED_STROKE = "#4a4660";
const DEFAULT_EDGE_STYLE = { stroke: MUTED_STROKE, strokeWidth: 1.5 };
const ERROR_EDGE_STYLE = { stroke: "#ef4444", strokeWidth: 3 };
const WARNING_EDGE_STYLE = { stroke: "#eab308", strokeWidth: 3 };
const PASS_EDGE_STYLE = { stroke: "#22c55e", strokeWidth: 2 };
const ACTIVE_EDGE_STYLE = { stroke: "#4f8ff7", strokeWidth: 3 };

function EditorInner() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as string;
  const reactFlow = useReactFlow();

  const [project, setProject] = useState<ReturnType<typeof getProject>>(undefined);
  const [currentLevel, setCurrentLevel] = useState(1);
  const [design, setDesign] = useState<Design | null>(null);
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [challengesOpen, setChallengesOpen] = useState(false);

  // Simulation state
  const [isSimulating, setIsSimulating] = useState(false);
  const [simResult, setSimResult] = useState<SimulationResult | null>(null);
  const [simResultsOpen, setSimResultsOpen] = useState(false);
  const simAnimationRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const [wizardOpen, setWizardOpen] = useState(false);
  const saveTimeout = useRef<ReturnType<typeof setTimeout>>(null);

  // Load project
  useEffect(() => {
    const p = getProject(projectId);
    if (!p) {
      router.push("/projects");
      return;
    }
    setProject(p);
    setCurrentLevel(p.currentLevel);
  }, [projectId, router]);

  // Load design when level changes
  useEffect(() => {
    if (!project) return;
    const levelId = SCALE_LEVELS.find((l) => l.ordinal === currentLevel)?.id;
    if (!levelId) return;

    const d = getOrCreateDesign(project.id, levelId);
    setDesign(d);
    clearSimulation();

    let loadedNodes: Node[] = d.components.map((c) => ({
      id: c.id,
      type: "component",
      position: { x: c.positionX, y: c.positionY },
      data: { type: c.type, label: c.label, config: c.config, simulationStatus: "idle" },
      selected: false,
    }));

    const loadedEdges: Edge[] = d.connections.map((conn) => ({
      id: conn.id,
      source: conn.fromComponentId,
      target: conn.toComponentId,
      label: conn.label || undefined,
      type: "custom",
      animated: false,
      data: { async: conn.style === "async" },
      markerEnd: { type: MarkerType.ArrowClosed, color: MUTED_STROKE, width: 14, height: 14 },
      style: conn.style === "async"
        ? { ...DEFAULT_EDGE_STYLE, strokeDasharray: "8 4" }
        : DEFAULT_EDGE_STYLE,
    }));

    // Auto-layout if many nodes are stacked at origin (template / clone)
    if (loadedNodes.length > 1) {
      const atOrigin = loadedNodes.filter(
        (n) => n.position.x === 0 && n.position.y === 0
      ).length;
      if (atOrigin >= loadedNodes.length * 0.5) {
        loadedNodes = autoLayout(loadedNodes, loadedEdges);
        // Persist the computed positions so they stick
        const updatedDesign: Design = {
          ...d,
          components: d.components.map((c) => {
            const n = loadedNodes.find((ln) => ln.id === c.id);
            return n ? { ...c, positionX: n.position.x, positionY: n.position.y } : c;
          }),
        };
        saveDesign(updatedDesign);
        setTimeout(() => reactFlow.fitView({ padding: 0.15, duration: 500 }), 100);
      }
    }

    setNodes(loadedNodes);
    setEdges(loadedEdges);
    setSelectedNodeId(null);

    // Show wizard if canvas is empty (new project at level 1)
    if (loadedNodes.length === 0 && currentLevel === 1) {
      setWizardOpen(true);
    }
  }, [project, currentLevel]);

  // Clear simulation state
  const clearSimulation = useCallback(() => {
    simAnimationRef.current.forEach(clearTimeout);
    simAnimationRef.current = [];
    setIsSimulating(false);
    setSimResult(null);
    setSimResultsOpen(false);
  }, []);

  // Reset node/edge styles to default
  const resetStyles = useCallback(() => {
    setNodes((nds) =>
      nds.map((n) => ({
        ...n,
        data: { ...n.data, simulationStatus: "idle" },
      }))
    );
    setEdges((eds) =>
      eds.map((e) => {
        const isAsync = (e.data as Record<string, unknown>)?.async === true;
        return {
          ...e,
          style: isAsync
            ? { ...DEFAULT_EDGE_STYLE, strokeDasharray: "8 4" }
            : DEFAULT_EDGE_STYLE,
          animated: false,
          markerEnd: { type: MarkerType.ArrowClosed, color: MUTED_STROKE, width: 14, height: 14 },
        };
      })
    );
  }, []);

  // ═══════════════════════════════════════════════════════════════════════════
  // SIMULATION — animated step-by-step
  // ═══════════════════════════════════════════════════════════════════════════

  const handleSimulate = useCallback(() => {
    if (!design || nodes.length === 0) return;

    clearSimulation();
    setIsSimulating(true);
    resetStyles();

    const components = design.components;
    const connections = design.connections;

    // Build traversal order using BFS from client nodes (or first node)
    const clientNodes = nodes.filter(
      (n) => (n.data as Record<string, unknown>).type === "client"
    );
    const startNodes = clientNodes.length > 0 ? clientNodes : [nodes[0]];

    // BFS to get traversal layers
    const visited = new Set<string>();
    const layers: string[][] = [];
    let currentLayer = startNodes.map((n) => n.id);

    while (currentLayer.length > 0) {
      const newLayer: string[] = [];
      for (const nodeId of currentLayer) {
        if (visited.has(nodeId)) continue;
        visited.add(nodeId);
        newLayer.push(nodeId);
      }
      if (newLayer.length > 0) layers.push(newLayer);

      // Find next layer: all targets of edges from current layer
      const nextIds: string[] = [];
      for (const nodeId of currentLayer) {
        for (const edge of edges) {
          if (edge.source === nodeId && !visited.has(edge.target)) {
            nextIds.push(edge.target);
          }
        }
      }
      currentLayer = [...new Set(nextIds)];
    }

    // Add any unvisited nodes as a final layer
    const unvisited = nodes.filter((n) => !visited.has(n.id)).map((n) => n.id);
    if (unvisited.length > 0) layers.push(unvisited);

    // Run the actual simulation engine
    const result = runSimulation(components, connections, currentLevel);

    // Build sets of affected nodes/edges for quick lookup
    const errorNodeIds = new Set<string>();
    const warningNodeIds = new Set<string>();
    const errorEdgeIds = new Set<string>();
    const warningEdgeIds = new Set<string>();

    for (const issue of result.issues) {
      const ids = issue.severity === "critical" ? errorNodeIds : warningNodeIds;
      const edgeSet = issue.severity === "critical" ? errorEdgeIds : warningEdgeIds;
      issue.affectedNodeIds.forEach((id) => ids.add(id));
      issue.affectedEdgeIds.forEach((id) => edgeSet.add(id));
    }

    // Animate layer by layer
    const LAYER_DELAY = 600; // ms between layers
    const timers: ReturnType<typeof setTimeout>[] = [];

    layers.forEach((layerNodeIds, layerIdx) => {
      // 1. Set nodes in this layer to "active" (blue pulse)
      const t1 = setTimeout(() => {
        setNodes((nds) =>
          nds.map((n) =>
            layerNodeIds.includes(n.id)
              ? { ...n, data: { ...n.data, simulationStatus: "active" } }
              : n
          )
        );

        // Animate edges FROM this layer
        const layerEdgeIds = edges
          .filter((e) => layerNodeIds.includes(e.source))
          .map((e) => e.id);

        setEdges((eds) =>
          eds.map((e) =>
            layerEdgeIds.includes(e.id)
              ? { ...e, animated: true, style: ACTIVE_EDGE_STYLE }
              : e
          )
        );
      }, layerIdx * LAYER_DELAY);
      timers.push(t1);

      // 2. After a beat, resolve to final status (pass/warning/error)
      const t2 = setTimeout(() => {
        setNodes((nds) =>
          nds.map((n) => {
            if (!layerNodeIds.includes(n.id)) return n;
            let status: string = "passed";
            if (errorNodeIds.has(n.id)) status = "error";
            else if (warningNodeIds.has(n.id)) status = "warning";
            return { ...n, data: { ...n.data, simulationStatus: status } };
          })
        );

        setEdges((eds) =>
          eds.map((e) => {
            if (errorEdgeIds.has(e.id)) {
              return {
                ...e,
                animated: false,
                style: ERROR_EDGE_STYLE,
                markerEnd: { type: MarkerType.ArrowClosed, color: "#ef4444" },
              };
            }
            if (warningEdgeIds.has(e.id)) {
              return {
                ...e,
                animated: false,
                style: WARNING_EDGE_STYLE,
                markerEnd: { type: MarkerType.ArrowClosed, color: "#eab308" },
              };
            }
            // Edges from this layer that aren't problematic
            const isFromThisLayer = edges.some(
              (orig) => orig.id === e.id && layerNodeIds.includes(orig.source)
            );
            if (isFromThisLayer) {
              return {
                ...e,
                animated: false,
                style: PASS_EDGE_STYLE,
                markerEnd: { type: MarkerType.ArrowClosed, color: "#22c55e" },
              };
            }
            return e;
          })
        );
      }, layerIdx * LAYER_DELAY + LAYER_DELAY * 0.6);
      timers.push(t2);
    });

    // 3. After all layers, show results
    const finalDelay = layers.length * LAYER_DELAY + 400;
    const tFinal = setTimeout(() => {
      setIsSimulating(false);
      setSimResult(result);
      setSimResultsOpen(true);
      if (result.score >= 70) {
        toast.success(`Simulation complete — Score: ${result.score}/100`);
      } else {
        toast.error(`Simulation complete — Score: ${result.score}/100`);
      }
    }, finalDelay);
    timers.push(tFinal);

    simAnimationRef.current = timers;
  }, [design, nodes, edges, currentLevel, clearSimulation, resetStyles]);

  // Highlight specific nodes/edges when clicking an issue
  const handleHighlightIssue = useCallback(
    (nodeIds: string[], edgeIds: string[]) => {
      // Flash the affected nodes
      setNodes((nds) =>
        nds.map((n) =>
          nodeIds.includes(n.id)
            ? { ...n, data: { ...n.data, simulationStatus: "error" } }
            : n
        )
      );
      setEdges((eds) =>
        eds.map((e) =>
          edgeIds.includes(e.id)
            ? {
                ...e,
                style: ERROR_EDGE_STYLE,
                markerEnd: { type: MarkerType.ArrowClosed, color: "#ef4444" },
              }
            : e
        )
      );

      // Fit view to affected nodes
      if (nodeIds.length > 0) {
        reactFlow.fitView({
          nodes: nodeIds.map((id) => ({ id })),
          padding: 0.3,
          duration: 500,
        });
      }
    },
    [reactFlow]
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // Auto-save design
  // ═══════════════════════════════════════════════════════════════════════════

  const persistDesign = useCallback(
    (updatedNodes: Node[], updatedEdges: Edge[], responses?: Record<string, string>) => {
      if (!design) return;

      const updated: Design = {
        ...design,
        components: updatedNodes.map((n) => ({
          id: n.id,
          type: (n.data as Record<string, unknown>).type as string,
          label: (n.data as Record<string, unknown>).label as string,
          config: ((n.data as Record<string, unknown>).config as Record<string, unknown>) || {},
          positionX: n.position.x,
          positionY: n.position.y,
        })),
        connections: updatedEdges.map((e) => ({
          id: e.id,
          fromComponentId: e.source,
          toComponentId: e.target,
          label: (e.label as string) || "",
          style: (e.data as Record<string, unknown>)?.async === true ? ("async" as const) : ("sync" as const),
        })),
        challengeResponses: responses ?? design.challengeResponses,
      };

      setDesign(updated);
      if (saveTimeout.current) clearTimeout(saveTimeout.current);
      saveTimeout.current = setTimeout(() => saveDesign(updated), 300);
    },
    [design]
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // Auto-arrange (dagre layout)
  // ═══════════════════════════════════════════════════════════════════════════

  const handleAutoArrange = useCallback(() => {
    if (nodes.length === 0) return;
    const arranged = autoLayout(nodes, edges);
    setNodes(arranged);
    persistDesign(arranged, edges);
    setTimeout(() => reactFlow.fitView({ padding: 0.15, duration: 500 }), 50);
    toast.success("Layout arranged");
  }, [nodes, edges, persistDesign, reactFlow]);

  const onNodesChange: OnNodesChange = useCallback(
    (changes) => {
      setNodes((nds) => {
        const updated = applyNodeChanges(changes, nds);
        persistDesign(updated, edges);
        return updated;
      });
    },
    [edges, persistDesign]
  );

  const onEdgesChange: OnEdgesChange = useCallback(
    (changes) => {
      setEdges((eds) => {
        const updated = applyEdgeChanges(changes, eds);
        persistDesign(nodes, updated);
        return updated;
      });
    },
    [nodes, persistDesign]
  );

  const onConnect: OnConnect = useCallback(
    (connection) => {
      setEdges((eds) => {
        const updated = addEdge(
          {
            ...connection,
            id: crypto.randomUUID(),
            type: "custom",
            data: { async: false },
            markerEnd: { type: MarkerType.ArrowClosed, color: MUTED_STROKE, width: 14, height: 14 },
            style: DEFAULT_EDGE_STYLE,
          },
          eds
        );
        persistDesign(nodes, updated);
        return updated;
      });
    },
    [nodes, persistDesign]
  );

  // Drop handler for palette drag
  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const componentType = e.dataTransfer.getData("application/scale-architect-type");
      if (!componentType) return;

      const catalog = CATALOG_BY_TYPE[componentType];
      if (!catalog) return;

      const position = reactFlow.screenToFlowPosition({
        x: e.clientX,
        y: e.clientY,
      });

      const newNode: Node = {
        id: crypto.randomUUID(),
        type: "component",
        position,
        data: {
          type: componentType,
          label: catalog.name,
          config: { instances: 1 },
          simulationStatus: "idle",
        },
      };

      setNodes((nds) => {
        const updated = [...nds, newNode];
        persistDesign(updated, edges);
        return updated;
      });
    },
    [reactFlow, edges, persistDesign]
  );

  // Node selection
  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    setSelectedNodeId(node.id);
  }, []);

  const onPaneClick = useCallback(() => {
    setSelectedNodeId(null);
  }, []);

  // Properties panel handlers
  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId]
  );

  const selectedComponent = useMemo(() => {
    if (!selectedNode) return null;
    const d = selectedNode.data as Record<string, unknown>;
    return {
      id: selectedNode.id,
      type: d.type as string,
      label: d.label as string,
      config: (d.config as { instances?: number; provider?: string; notes?: string }) || {},
    };
  }, [selectedNode]);

  const onUpdateComponent = useCallback(
    (id: string, updates: { label?: string; config?: object }) => {
      setNodes((nds) => {
        const updated = nds.map((n) => {
          if (n.id !== id) return n;
          return {
            ...n,
            data: {
              ...n.data,
              ...(updates.label !== undefined ? { label: updates.label } : {}),
              ...(updates.config !== undefined
                ? {
                    config: {
                      ...((n.data as Record<string, unknown>).config as object),
                      ...updates.config,
                    },
                  }
                : {}),
            },
          };
        });
        persistDesign(updated, edges);
        return updated;
      });
    },
    [edges, persistDesign]
  );

  const onDeleteComponent = useCallback(
    (id: string) => {
      setNodes((nds) => {
        const updated = nds.filter((n) => n.id !== id);
        const updatedEdges = edges.filter((e) => e.source !== id && e.target !== id);
        setEdges(updatedEdges);
        persistDesign(updated, updatedEdges);
        return updated;
      });
      setSelectedNodeId(null);
    },
    [edges, persistDesign]
  );

  // Existing component types on canvas (for wizard)
  const existingTypes = useMemo(
    () => nodes.map((n) => (n.data as Record<string, unknown>).type as string),
    [nodes]
  );

  // Guided wizard handler
  const handleWizardAdd = useCallback(
    (types: string[], connections: Array<{ from: string; to: string; label?: string }>) => {
      // Create nodes for each type
      const newNodes: Node[] = [];
      const typeToNodeId = new Map<string, string>();

      for (const type of types) {
        // Skip if already on canvas
        if (existingTypes.includes(type)) {
          const existing = nodes.find(
            (n) => (n.data as Record<string, unknown>).type === type
          );
          if (existing) typeToNodeId.set(type, existing.id);
          continue;
        }

        const catalog = CATALOG_BY_TYPE[type];
        if (!catalog) continue;

        const id = crypto.randomUUID();
        typeToNodeId.set(type, id);
        newNodes.push({
          id,
          type: "component",
          position: { x: 0, y: 0 }, // will be auto-laid out
          data: {
            type,
            label: catalog.name,
            config: { instances: 1 },
            simulationStatus: "idle",
          },
        });
      }

      // Create edges for connections
      const newEdges: Edge[] = [];
      for (const conn of connections) {
        const sourceId = typeToNodeId.get(conn.from);
        const targetId = typeToNodeId.get(conn.to);
        if (!sourceId || !targetId) continue;

        // Skip if edge already exists
        const exists = edges.some(
          (e) => e.source === sourceId && e.target === targetId
        );
        if (exists) continue;

        newEdges.push({
          id: crypto.randomUUID(),
          source: sourceId,
          target: targetId,
          label: conn.label || undefined,
          type: "custom",
          data: { async: false },
          markerEnd: { type: MarkerType.ArrowClosed, color: MUTED_STROKE, width: 14, height: 14 },
          style: DEFAULT_EDGE_STYLE,
        });
      }

      const allNodes = [...nodes, ...newNodes];
      const allEdges = [...edges, ...newEdges];

      // Auto-layout everything
      const arranged = autoLayout(allNodes, allEdges);
      setNodes(arranged);
      setEdges(allEdges);
      persistDesign(arranged, allEdges);
      setTimeout(() => reactFlow.fitView({ padding: 0.15, duration: 500 }), 100);
    },
    [nodes, edges, existingTypes, persistDesign, reactFlow]
  );

  // ═══════════════════════════════════════════════════════════════════════════
  // Ctrl+C / Ctrl+V — copy/paste architecture as DSL text
  // ═══════════════════════════════════════════════════════════════════════════

  useEffect(() => {
    const handleKeyDown = async (e: KeyboardEvent) => {
      // Don't intercept if user is typing in an input/textarea
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      // Ctrl+C / Cmd+C — Copy architecture to clipboard
      if ((e.ctrlKey || e.metaKey) && e.key === "c" && design) {
        e.preventDefault();
        const dsl = serialize(
          design.components,
          design.connections,
          project?.title,
          currentLevel
        );
        await navigator.clipboard.writeText(dsl);
        toast.success("Architecture copied to clipboard");
      }

      // Ctrl+V / Cmd+V — Paste architecture from clipboard
      if ((e.ctrlKey || e.metaKey) && e.key === "v") {
        e.preventDefault();
        try {
          const text = await navigator.clipboard.readText();
          if (!isDSL(text)) return;

          const parsed = parse(text);
          if (!parsed) return;

          // Convert parsed components to React Flow nodes
          const newNodes: Node[] = parsed.components.map((c) => ({
            id: c.id,
            type: "component",
            position: { x: 0, y: 0 },
            data: {
              type: c.type,
              label: c.label,
              config: c.config,
              simulationStatus: "idle",
            },
          }));

          const newEdges: Edge[] = parsed.connections.map((conn) => ({
            id: conn.id,
            source: conn.fromComponentId,
            target: conn.toComponentId,
            label: conn.label || undefined,
            type: "custom",
            data: { async: conn.style === "async" },
            markerEnd: {
              type: MarkerType.ArrowClosed,
              color: MUTED_STROKE,
              width: 14,
              height: 14,
            },
            style:
              conn.style === "async"
                ? { ...DEFAULT_EDGE_STYLE, strokeDasharray: "8 4" }
                : DEFAULT_EDGE_STYLE,
          }));

          // Auto-layout and set
          const arranged = autoLayout(newNodes, newEdges);
          setNodes(arranged);
          setEdges(newEdges);
          persistDesign(arranged, newEdges);
          setTimeout(
            () => reactFlow.fitView({ padding: 0.15, duration: 500 }),
            100
          );

          toast.success(`Pasted ${parsed.components.length} components`);
        } catch {
          toast.error("Clipboard doesn't contain a valid architecture");
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [design, project, currentLevel, persistDesign, reactFlow]);

  // Level change
  const handleLevelChange = useCallback(
    (level: number) => {
      setCurrentLevel(level);
      updateProjectLevel(projectId, level);
    },
    [projectId]
  );

  // Challenge responses
  const handleResponseChange = useCallback(
    (challengeId: string, response: string) => {
      if (!design) return;
      const updated = { ...design.challengeResponses, [challengeId]: response };
      persistDesign(nodes, edges, updated);
    },
    [design, nodes, edges, persistDesign]
  );

  const levelId = SCALE_LEVELS.find((l) => l.ordinal === currentLevel)?.id ?? "level-1";

  if (!project) {
    return (
      <div className="flex-1 flex items-center justify-center bg-bg-base">
        <p className="text-text-muted">Loading...</p>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-bg-base overflow-hidden">
      {/* Top bar — scale levels + simulate button */}
      <ScaleLevelBar
        currentLevel={currentLevel}
        onLevelChange={handleLevelChange}
        projectTitle={project.title}
        onSimulate={handleSimulate}
        isSimulating={isSimulating}
        onAutoArrange={handleAutoArrange}
        onOpenWizard={() => setWizardOpen(true)}
      />

      {/* Main content: palette | canvas | properties */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Component Palette */}
        <ComponentPalette />

        {/* Center: Canvas */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 relative">
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onDragOver={onDragOver}
              onDrop={onDrop}
              onNodeClick={onNodeClick}
              onPaneClick={onPaneClick}
              nodeTypes={nodeTypes}
              edgeTypes={edgeTypes}
              fitView
              proOptions={{ hideAttribution: true }}
              defaultEdgeOptions={{
                type: "custom",
                markerEnd: { type: MarkerType.ArrowClosed, color: MUTED_STROKE, width: 14, height: 14 },
                style: DEFAULT_EDGE_STYLE,
              }}
              colorMode="dark"
            >
              <Background gap={20} size={1} color="#1e293b" />
              <Controls
                showInteractive={false}
                className="!bg-bg-surface !border-border-default !rounded-lg !shadow-lg [&>button]:!bg-bg-surface [&>button]:!border-border-default [&>button]:!text-text-secondary [&>button:hover]:!bg-bg-hover"
              />
            </ReactFlow>
          </div>

          {/* Bottom: Challenges */}
          <ChallengePanel
            levelId={levelId}
            responses={design?.challengeResponses ?? {}}
            onResponseChange={handleResponseChange}
            isOpen={challengesOpen}
            onToggle={() => setChallengesOpen(!challengesOpen)}
          />
        </div>

        {/* Right: Properties Panel (hidden when sim results are open) */}
        {!simResultsOpen && (
          <PropertiesPanel
            component={selectedComponent}
            onUpdate={onUpdateComponent}
            onDelete={onDeleteComponent}
          />
        )}
      </div>

      {/* Guided Wizard */}
      <GuidedWizard
        isOpen={wizardOpen}
        onClose={() => setWizardOpen(false)}
        onAddComponents={handleWizardAdd}
        existingTypes={existingTypes}
      />

      {/* Simulation Results overlay */}
      <SimulationResults
        result={simResult}
        isOpen={simResultsOpen}
        onClose={() => {
          setSimResultsOpen(false);
          resetStyles();
        }}
        onHighlightIssue={handleHighlightIssue}
      />
    </div>
  );
}

export default function ProjectEditorPage() {
  return (
    <ReactFlowProvider>
      <EditorInner />
    </ReactFlowProvider>
  );
}
