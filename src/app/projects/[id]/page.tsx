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

import ComponentNode from "@/components/diagram/ComponentNode";
import ComponentPalette from "@/components/diagram/ComponentPalette";
import PropertiesPanel from "@/components/diagram/PropertiesPanel";
import ScaleLevelBar from "@/components/diagram/ScaleLevelBar";
import ChallengePanel from "@/components/diagram/ChallengePanel";
import { CATALOG_BY_TYPE } from "@/data/catalog";
import { SCALE_LEVELS } from "@/data/levels";
import {
  getProject,
  getOrCreateDesign,
  saveDesign,
  updateProjectLevel,
} from "@/lib/store";
import type { Design } from "@/data/types";

const nodeTypes = { component: ComponentNode };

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

    // Convert design components to React Flow nodes
    setNodes(
      d.components.map((c) => ({
        id: c.id,
        type: "component",
        position: { x: c.positionX, y: c.positionY },
        data: { type: c.type, label: c.label, config: c.config },
        selected: false,
      }))
    );

    // Convert design connections to React Flow edges
    setEdges(
      d.connections.map((conn) => ({
        id: conn.id,
        source: conn.fromComponentId,
        target: conn.toComponentId,
        label: conn.label || undefined,
        type: "smoothstep",
        animated: conn.style === "async",
        markerEnd: { type: MarkerType.ArrowClosed, color: "#4f8ff7" },
        style: { stroke: "#4f8ff7", strokeWidth: 2 },
      }))
    );

    setSelectedNodeId(null);
  }, [project, currentLevel]);

  // Auto-save design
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
          style: e.animated ? "async" as const : "sync" as const,
        })),
        challengeResponses: responses ?? design.challengeResponses,
      };

      setDesign(updated);

      // Debounced save
      if (saveTimeout.current) clearTimeout(saveTimeout.current);
      saveTimeout.current = setTimeout(() => saveDesign(updated), 300);
    },
    [design]
  );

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
            type: "smoothstep",
            markerEnd: { type: MarkerType.ArrowClosed, color: "#4f8ff7" },
            style: { stroke: "#4f8ff7", strokeWidth: 2 },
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
                ? { config: { ...(n.data as Record<string, unknown>).config as object, ...updates.config } }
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
      {/* Top bar — scale levels */}
      <ScaleLevelBar
        currentLevel={currentLevel}
        onLevelChange={handleLevelChange}
        projectTitle={project.title}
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
              fitView
              proOptions={{ hideAttribution: true }}
              defaultEdgeOptions={{
                type: "smoothstep",
                markerEnd: { type: MarkerType.ArrowClosed, color: "#4f8ff7" },
                style: { stroke: "#4f8ff7", strokeWidth: 2 },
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

        {/* Right: Properties Panel */}
        <PropertiesPanel
          component={selectedComponent}
          onUpdate={onUpdateComponent}
          onDelete={onDeleteComponent}
        />
      </div>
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
