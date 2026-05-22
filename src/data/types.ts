// ─── Core Types ────────────────────────────────────────────────────────────────

export interface Project {
  id: string;
  title: string;
  description: string;
  category: string;
  currentLevel: number;
  createdAt: string;
  updatedAt: string;
}

export interface Design {
  id: string;
  projectId: string;
  scaleLevelId: string;
  status: "in_progress" | "submitted" | "reviewed";
  notes: string;
  aiFeedback: string | null;
  aiScore: number | null;
  components: DesignComponent[];
  connections: DesignConnection[];
  challengeResponses: Record<string, string>; // challengeId → response text
}

export interface DesignComponent {
  id: string;
  type: string;
  label: string;
  config: ComponentConfig;
  positionX: number;
  positionY: number;
}

export interface ComponentConfig {
  instances?: number;
  provider?: string;
  notes?: string;
  [key: string]: unknown;
}

export interface DesignConnection {
  id: string;
  fromComponentId: string;
  toComponentId: string;
  label: string;
  style: "sync" | "async" | "bidirectional";
}

// ─── Handle / Shape Types ─────────────────────────────────────────────────────

export interface HandleDef {
  id: string; // unique per component, e.g. "input-top", "output-db"
  type: "source" | "target";
  position: "top" | "bottom" | "left" | "right";
  label?: string; // e.g. "requests in", "to DB", "consume"
}

// ─── Static Data Types ─────────────────────────────────────────────────────────

export interface ScaleLevel {
  id: string;
  ordinal: number;
  name: string;
  userCountLabel: string;
  description: string;
}

export interface Challenge {
  id: string;
  scaleLevelId: string;
  category: string;
  questionText: string;
  hint: string;
  sortOrder: number;
}

export interface CatalogItem {
  type: string;
  name: string;
  icon: string;
  category: "infrastructure" | "data" | "networking" | "processing" | "client";
  shape: "rectangle" | "cylinder" | "diamond" | "hexagon" | "parallelogram" | "rounded-pill";
  handles: HandleDef[];
  description: string;
  typicalUseCases: string;
  scaleNotes: Record<string, string>;
}
