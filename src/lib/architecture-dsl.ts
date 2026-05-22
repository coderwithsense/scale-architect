/**
 * Scale Architect DSL — human-readable architecture serialization.
 *
 * Format example:
 * ```
 * === Scale Architect ===
 * Project: My Chat App
 * Level: 3 (Growth Mode, ~10K users)
 *
 * Components:
 *   - Client App [client]
 *   - API Gateway [api_gateway]
 *   - Load Balancer [load_balancer]
 *   - API Server [api_server] x3
 *   - Cache (Redis) [cache]
 *   - SQL Database [database] x2
 *   - Job Queue [queue]
 *   - Worker [worker]
 *   - Monitoring [monitoring]
 *
 * Connections:
 *   Client App -> API Gateway
 *   API Gateway -> Load Balancer
 *   Load Balancer -> API Server
 *   API Server -> Cache (Redis) : cache lookup
 *   API Server -> SQL Database
 *   API Server -> Job Queue : enqueue jobs
 *   Job Queue -> Worker : consume
 *   Monitoring <- API Server
 * ```
 */

import type { DesignComponent, DesignConnection } from "@/data/types";
import { CATALOG_BY_TYPE } from "@/data/catalog";
import { SCALE_LEVELS } from "@/data/levels";

// ─── Serialize (nodes+edges → DSL text) ────────────────────────────────────

export function serialize(
  components: DesignComponent[],
  connections: DesignConnection[],
  projectTitle?: string,
  scaleLevel?: number
): string {
  const lines: string[] = [];

  // Header
  lines.push("=== Scale Architect ===");
  if (projectTitle) {
    lines.push(`Project: ${projectTitle}`);
  }
  if (scaleLevel) {
    const level = SCALE_LEVELS.find((l) => l.ordinal === scaleLevel);
    if (level) {
      lines.push(`Level: ${level.ordinal} (${level.name}, ${level.userCountLabel})`);
    }
  }
  lines.push("");

  // Components
  lines.push("Components:");
  const compById = new Map(components.map((c) => [c.id, c]));

  for (const comp of components) {
    const instances = (comp.config.instances as number) ?? 1;
    const instanceStr = instances > 1 ? ` x${instances}` : "";
    const provider = comp.config.provider as string | undefined;
    const providerStr = provider ? ` (${provider})` : "";
    lines.push(`  - ${comp.label} [${comp.type}]${instanceStr}${providerStr}`);
  }
  lines.push("");

  // Connections
  if (connections.length > 0) {
    lines.push("Connections:");
    for (const conn of connections) {
      const from = compById.get(conn.fromComponentId);
      const to = compById.get(conn.toComponentId);
      if (!from || !to) continue;

      const arrow = conn.style === "async" ? "~>" : "->";
      const labelStr = conn.label ? ` : ${conn.label}` : "";
      lines.push(`  ${from.label} ${arrow} ${to.label}${labelStr}`);
    }
  }

  return lines.join("\n");
}

// ─── Parse (DSL text → nodes+edges) ────────────────────────────────────────

interface ParseResult {
  components: DesignComponent[];
  connections: DesignConnection[];
  projectTitle?: string;
  scaleLevel?: number;
}

export function parse(text: string): ParseResult | null {
  const lines = text.split("\n").map((l) => l.trimEnd());

  // Validate it's a Scale Architect export
  if (!lines.some((l) => l.includes("Scale Architect"))) {
    return null;
  }

  let projectTitle: string | undefined;
  let scaleLevel: number | undefined;
  const components: DesignComponent[] = [];
  const connections: DesignConnection[] = [];
  const labelToId = new Map<string, string>();

  let section: "header" | "components" | "connections" = "header";

  for (const line of lines) {
    const trimmed = line.trim();

    // Skip empty lines and header markers
    if (!trimmed || trimmed === "=== Scale Architect ===") continue;

    // Parse header fields
    if (trimmed.startsWith("Project:")) {
      projectTitle = trimmed.replace("Project:", "").trim();
      continue;
    }
    if (trimmed.startsWith("Level:")) {
      const match = trimmed.match(/Level:\s*(\d+)/);
      if (match) scaleLevel = parseInt(match[1], 10);
      continue;
    }

    // Section headers
    if (trimmed === "Components:") {
      section = "components";
      continue;
    }
    if (trimmed === "Connections:") {
      section = "connections";
      continue;
    }

    // Parse components: "  - Label [type] x3 (provider)"
    if (section === "components" && trimmed.startsWith("-")) {
      const compMatch = trimmed.match(
        /^-\s+(.+?)\s+\[(\w+)\](?:\s+x(\d+))?(?:\s+\((.+?)\))?$/
      );
      if (compMatch) {
        const [, label, type, instancesStr, provider] = compMatch;
        const id = crypto.randomUUID();
        const instances = instancesStr ? parseInt(instancesStr, 10) : 1;

        components.push({
          id,
          type,
          label,
          config: {
            instances,
            ...(provider ? { provider } : {}),
          },
          positionX: 0,
          positionY: 0,
        });
        labelToId.set(label, id);
      }
      continue;
    }

    // Parse connections: "  From -> To : label" or "  From ~> To : label"
    if (section === "connections") {
      // Match: "Label1 -> Label2 : optional label" or "Label1 ~> Label2 : optional label"
      const connMatch = trimmed.match(
        /^(.+?)\s+(->|~>|<-|<~)\s+(.+?)(?:\s+:\s+(.+))?$/
      );
      if (connMatch) {
        let [, fromLabel, arrow, toLabel, label] = connMatch;

        // Handle reverse arrows
        if (arrow === "<-" || arrow === "<~") {
          [fromLabel, toLabel] = [toLabel, fromLabel];
          arrow = arrow === "<~" ? "~>" : "->";
        }

        const fromId = labelToId.get(fromLabel.trim());
        const toId = labelToId.get(toLabel.trim());

        if (fromId && toId) {
          connections.push({
            id: crypto.randomUUID(),
            fromComponentId: fromId,
            toComponentId: toId,
            label: label?.trim() || "",
            style: arrow === "~>" ? "async" : "sync",
          });
        }
      }
      continue;
    }
  }

  if (components.length === 0) return null;

  return { components, connections, projectTitle, scaleLevel };
}

/**
 * Check if clipboard text looks like a Scale Architect DSL export.
 */
export function isDSL(text: string): boolean {
  return text.includes("Scale Architect") && text.includes("Components:");
}
