"use client";

import { memo, type ReactNode } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { CATALOG_BY_TYPE } from "@/data/catalog";
import type { HandleDef } from "@/data/types";

// ─── Color map ───────────────────────────────────────────────────────────────

const TYPE_COLORS: Record<string, string> = {
  client: "#6366f1",
  api_server: "#3b82f6",
  load_balancer: "#8b5cf6",
  cdn: "#06b6d4",
  api_gateway: "#f59e0b",
  database: "#10b981",
  nosql_database: "#14b8a6",
  cache: "#ef4444",
  object_storage: "#64748b",
  search_engine: "#f97316",
  queue: "#a855f7",
  worker: "#ec4899",
  message_broker: "#84cc16",
  auth_service: "#f43f5e",
  container_orchestrator: "#0ea5e9",
  monitoring: "#a3e635",
  dns: "#c084fc",
  firewall: "#fb923c",
  rate_limiter: "#f472b6",
  service_mesh: "#22d3ee",
  blob_cdn: "#38bdf8",
  analytics_db: "#818cf8",
  read_replica: "#2dd4bf",
  notification_service: "#e879f9",
  ml_service: "#34d399",
};

// ─── Handle position mapping ─────────────────────────────────────────────────

const POSITION_MAP: Record<string, Position> = {
  top: Position.Top,
  bottom: Position.Bottom,
  left: Position.Left,
  right: Position.Right,
};

const HANDLE_OFFSET_CLASS: Record<string, string> = {
  top: "!-top-1.5",
  bottom: "!-bottom-1.5",
  left: "!-left-1.5",
  right: "!-right-1.5",
};

// ─── Simulation status styling ───────────────────────────────────────────────

type SimulationStatus = "idle" | "active" | "warning" | "error" | "passed";

function simStatusRing(status: SimulationStatus | undefined): string {
  switch (status) {
    case "active":
      return "ring-2 ring-purple-400/60 shadow-[0_0_16px_rgba(139,92,246,0.3)]";
    case "warning":
      return "ring-2 ring-amber-400/60 shadow-[0_0_16px_rgba(251,191,36,0.25)]";
    case "error":
      return "ring-2 ring-red-400/60 shadow-[0_0_16px_rgba(248,113,113,0.3)] sa-shake";
    case "passed":
      return "ring-2 ring-emerald-400/60 shadow-[0_0_16px_rgba(52,211,153,0.25)]";
    default:
      return "";
  }
}

/** Small status dot color */
function simStatusDot(status: SimulationStatus | undefined): string | null {
  switch (status) {
    case "active":
      return "bg-purple-400";
    case "warning":
      return "bg-amber-400";
    case "error":
      return "bg-red-400";
    case "passed":
      return "bg-emerald-400";
    default:
      return null;
  }
}

// ─── Exported data interface ─────────────────────────────────────────────────

export interface ComponentNodeData {
  type: string;
  label: string;
  config: Record<string, unknown>;
  simulationStatus?: SimulationStatus;
  [key: string]: unknown;
}

// ─── Smart handles ───────────────────────────────────────────────────────────

function SmartHandles({ handles }: { handles: HandleDef[] }) {
  return (
    <>
      {handles.map((h) => (
        <Handle
          key={h.id}
          id={h.id}
          type={h.type}
          position={POSITION_MAP[h.position] ?? Position.Top}
          className={`!w-3 !h-3 !rounded-full !bg-[#8B5CF6] !border-[#1C1A27] !border-2 ${HANDLE_OFFSET_CLASS[h.position] ?? ""}`}
        />
      ))}
    </>
  );
}

// ─── Fallback handles (when catalog entry missing) ───────────────────────────

function FallbackHandles() {
  return (
    <>
      <Handle
        type="target"
        position={Position.Top}
        className="!w-3 !h-3 !rounded-full !bg-[#8B5CF6] !border-[#1C1A27] !border-2 !-top-1.5"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-3 !h-3 !rounded-full !bg-[#8B5CF6] !border-[#1C1A27] !border-2 !-bottom-1.5"
      />
    </>
  );
}

// ─── Inner content (icon + label + status) ──────────────────────────────────

function NodeContent({ color, letter, label, type, status }: {
  color: string;
  letter: string;
  label: string;
  type: string;
  status?: SimulationStatus;
}) {
  const dotColor = simStatusDot(status);

  return (
    <div className="flex items-center gap-3">
      <div
        className="w-9 h-9 rounded-lg flex items-center justify-center text-sm font-bold text-white shrink-0"
        style={{ backgroundColor: color }}
      >
        {letter}
      </div>
      <div className="min-w-0">
        <div className="text-[14px] font-semibold text-text-primary truncate leading-tight">
          {label}
        </div>
        <div className="text-[11px] text-text-muted truncate mt-0.5">
          {type.replace(/_/g, " ")}
        </div>
        {dotColor && (
          <div className="flex items-center gap-1.5 mt-1">
            <div className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
            <span className="text-[10px] text-text-muted capitalize">
              {status}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Shape wrappers ──────────────────────────────────────────────────────────

function RectangleShape({ children, className }: { children: ReactNode; className: string }) {
  return (
    <div className={`relative px-5 py-4 min-w-[180px] rounded-xl border border-dashed border-border-default bg-bg-surface transition-all duration-150 ${className}`}>
      {children}
    </div>
  );
}

function CylinderShape({ children, className }: { children: ReactNode; className: string }) {
  return (
    <div className={`relative min-w-[180px] transition-all duration-150 ${className}`}>
      {/* Top ellipse */}
      <div
        className="absolute inset-x-0 top-0 h-4 rounded-[50%] bg-bg-elevated border border-dashed border-border-default z-10"
      />
      {/* Body */}
      <div className="relative bg-bg-surface border-x border-dashed border-border-default px-5 pt-6 pb-4 mt-2">
        {children}
      </div>
      {/* Bottom ellipse */}
      <div
        className="absolute inset-x-0 bottom-0 h-4 rounded-[50%] bg-bg-surface border border-dashed border-border-default"
      />
      <div className="h-2" />
    </div>
  );
}

function DiamondShape({ children, className }: { children: ReactNode; className: string }) {
  return (
    <div className={`relative transition-all duration-150 ${className}`}>
      <div
        className="min-w-[180px] rotate-3 bg-bg-surface border border-dashed border-border-default rounded-xl px-5 py-4"
      >
        <div className="-rotate-3">
          {children}
        </div>
      </div>
    </div>
  );
}

function HexagonShape({ children, className }: { children: ReactNode; className: string }) {
  return (
    <div className={`relative transition-all duration-150 ${className}`}>
      <div className="bg-bg-surface border-l-4 border-l-border-default border border-dashed border-border-default rounded-xl px-5 py-4 min-w-[180px]">
        {children}
      </div>
    </div>
  );
}

function ParallelogramShape({ children, className }: { children: ReactNode; className: string }) {
  return (
    <div
      className={`relative min-w-[180px] border border-dashed border-border-default bg-bg-surface rounded-xl transition-all duration-150 ${className}`}
      style={{ transform: "skewX(-4deg)" }}
    >
      <div className="px-5 py-4" style={{ transform: "skewX(4deg)" }}>
        {children}
      </div>
    </div>
  );
}

function PillShape({ children, className }: { children: ReactNode; className: string }) {
  return (
    <div className={`relative px-5 py-4 min-w-[180px] rounded-full border border-dashed border-border-default bg-bg-surface transition-all duration-150 ${className}`}>
      {children}
    </div>
  );
}

// ─── Shape selector ──────────────────────────────────────────────────────────

function ShapeWrapper({ shape, children, className }: {
  shape: string;
  children: ReactNode;
  className: string;
}) {
  switch (shape) {
    case "cylinder":
      return <CylinderShape className={className}>{children}</CylinderShape>;
    case "diamond":
      return <DiamondShape className={className}>{children}</DiamondShape>;
    case "hexagon":
      return <HexagonShape className={className}>{children}</HexagonShape>;
    case "parallelogram":
      return <ParallelogramShape className={className}>{children}</ParallelogramShape>;
    case "rounded-pill":
      return <PillShape className={className}>{children}</PillShape>;
    default:
      return <RectangleShape className={className}>{children}</RectangleShape>;
  }
}

// ─── Main node component ─────────────────────────────────────────────────────

function ComponentNodeInner({ data, selected }: NodeProps) {
  const nodeData = data as unknown as ComponentNodeData;
  const color = TYPE_COLORS[nodeData.type] ?? "#4f8ff7";
  const letter = (nodeData.type ?? "?")[0].toUpperCase();

  const catalogEntry = CATALOG_BY_TYPE[nodeData.type];
  const shape = catalogEntry?.shape ?? "rectangle";
  const handles: HandleDef[] = catalogEntry?.handles ?? [];

  const selectionClass = selected
    ? "!border-solid ring-2 ring-[#8B5CF6]/70 shadow-[0_0_20px_rgba(139,92,246,0.3)] border-[#8B5CF6]/50"
    : "";

  const simClass = simStatusRing(nodeData.simulationStatus);

  const wrapperClass = `${selectionClass} ${simClass}`;

  return (
    <ShapeWrapper shape={shape} className={wrapperClass}>
      {handles.length > 0 ? <SmartHandles handles={handles} /> : <FallbackHandles />}
      <NodeContent
        color={color}
        letter={letter}
        label={nodeData.label}
        type={nodeData.type}
        status={nodeData.simulationStatus}
      />
    </ShapeWrapper>
  );
}

export const ComponentNode = memo(ComponentNodeInner);
export default ComponentNode;
