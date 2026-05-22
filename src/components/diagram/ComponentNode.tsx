"use client";

import { memo } from "react";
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

// ─── Tiered sizing ──────────────────────────────────────────────────────────

const CORE_TYPES = new Set([
  "api_server",
  "api_gateway",
  "load_balancer",
  "database",
  "nosql_database",
]);

const DB_TYPES = new Set([
  "database",
  "nosql_database",
  "read_replica",
  "analytics_db",
]);

function tierClasses(type: string): string {
  if (type === "client") return "min-w-[200px] py-5 px-5";
  if (CORE_TYPES.has(type)) return "min-w-[180px] py-4 px-5";
  return "min-w-[160px] py-3.5 px-4";
}

// ─── Handles ────────────────────────────────────────────────────────────────

function SmartHandles({ handles }: { handles: HandleDef[] }) {
  return (
    <>
      {handles.map((h) => (
        <Handle
          key={h.id}
          id={h.id}
          type={h.type}
          position={POSITION_MAP[h.position] ?? Position.Top}
          className={`!w-2.5 !h-2.5 !rounded-full !bg-[#8B5CF6] !border-[#1C1A27] !border-2 ${HANDLE_OFFSET_CLASS[h.position] ?? ""}`}
        />
      ))}
    </>
  );
}

function FallbackHandles() {
  return (
    <>
      <Handle
        type="target"
        position={Position.Top}
        className="!w-2.5 !h-2.5 !rounded-full !bg-[#8B5CF6] !border-[#1C1A27] !border-2 !-top-1.5"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-2.5 !h-2.5 !rounded-full !bg-[#8B5CF6] !border-[#1C1A27] !border-2 !-bottom-1.5"
      />
    </>
  );
}

// ─── Main node component ─────────────────────────────────────────────────────

function ComponentNodeInner({ data, selected }: NodeProps) {
  const nodeData = data as unknown as ComponentNodeData;
  const color = TYPE_COLORS[nodeData.type] ?? "#4f8ff7";
  const letter = (nodeData.type ?? "?")[0].toUpperCase();

  const catalogEntry = CATALOG_BY_TYPE[nodeData.type];
  const handles: HandleDef[] = catalogEntry?.handles ?? [];

  const isDb = DB_TYPES.has(nodeData.type);
  const dotColor = simStatusDot(nodeData.simulationStatus);

  // Selection + simulation classes
  const selectionClass = selected
    ? "!border-solid ring-2 ring-[#8B5CF6]/70 shadow-[0_0_20px_rgba(139,92,246,0.3)] border-[#8B5CF6]/50"
    : "";
  const simClass = simStatusRing(nodeData.simulationStatus);

  // Database types get border-2 for double-border effect
  const borderClass = isDb
    ? "border-2 border-dashed border-border-default"
    : "border border-dashed border-border-default";

  // Database cylinder hint via CSS inline style
  const dbRadiusStyle = isDb
    ? { borderTopLeftRadius: "50% 8px", borderTopRightRadius: "50% 8px" }
    : undefined;

  return (
    <div
      className={`relative rounded-xl ${borderClass} bg-bg-surface transition-all duration-150 ${tierClasses(nodeData.type)} ${selectionClass} ${simClass}`}
      style={dbRadiusStyle}
    >
      {handles.length > 0 ? <SmartHandles handles={handles} /> : <FallbackHandles />}

      <div className="flex items-center gap-3">
        <div
          className="w-9 h-9 rounded-lg flex items-center justify-center text-sm font-bold text-white shrink-0"
          style={{ backgroundColor: color }}
        >
          {letter}
        </div>
        <div className="min-w-0">
          <div className="text-[14px] font-semibold text-text-primary truncate leading-tight">
            {nodeData.label}
          </div>
          <div className="text-[11px] text-text-muted truncate mt-0.5">
            {nodeData.type.replace(/_/g, " ")}
          </div>
          {dotColor && (
            <div className="flex items-center gap-1.5 mt-1">
              <div className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
              <span className="text-[10px] text-text-muted capitalize">
                {nodeData.simulationStatus}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export const ComponentNode = memo(ComponentNodeInner);
export default ComponentNode;
