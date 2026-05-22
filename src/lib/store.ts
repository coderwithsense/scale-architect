import type { Project, Design, DesignComponent, DesignConnection } from "@/data/types";
import { SCALE_LEVELS } from "@/data/levels";

// ─── localStorage persistence ──────────────────────────────────────────────────

const PROJECTS_KEY = "sa_projects";
const DESIGNS_KEY = "sa_designs";

function load<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function save<T>(key: string, data: T[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(data));
}

// ─── Projects ──────────────────────────────────────────────────────────────────

export function getProjects(): Project[] {
  return load<Project>(PROJECTS_KEY).sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
}

export function getProject(id: string): Project | undefined {
  return load<Project>(PROJECTS_KEY).find((p) => p.id === id);
}

export function createProject(data: {
  title: string;
  description: string;
  category: string;
}): Project {
  const projects = load<Project>(PROJECTS_KEY);
  const now = new Date().toISOString();
  const project: Project = {
    id: crypto.randomUUID(),
    title: data.title,
    description: data.description,
    category: data.category,
    currentLevel: 1,
    createdAt: now,
    updatedAt: now,
  };
  projects.push(project);
  save(PROJECTS_KEY, projects);

  // Create initial design for level 1
  createDesignForLevel(project.id, "level-1");

  return project;
}

export function deleteProject(id: string) {
  const projects = load<Project>(PROJECTS_KEY).filter((p) => p.id !== id);
  save(PROJECTS_KEY, projects);
  // Also delete all designs for this project
  const designs = load<Design>(DESIGNS_KEY).filter((d) => d.projectId !== id);
  save(DESIGNS_KEY, designs);
}

export function updateProjectLevel(projectId: string, level: number) {
  const projects = load<Project>(PROJECTS_KEY);
  const idx = projects.findIndex((p) => p.id === projectId);
  if (idx === -1) return;
  projects[idx].currentLevel = level;
  projects[idx].updatedAt = new Date().toISOString();
  save(PROJECTS_KEY, projects);
}

// ─── Designs ───────────────────────────────────────────────────────────────────

export function getDesign(projectId: string, scaleLevelId: string): Design | undefined {
  return load<Design>(DESIGNS_KEY).find(
    (d) => d.projectId === projectId && d.scaleLevelId === scaleLevelId
  );
}

export function getOrCreateDesign(projectId: string, scaleLevelId: string): Design {
  const existing = getDesign(projectId, scaleLevelId);
  if (existing) return existing;
  return createDesignForLevel(projectId, scaleLevelId);
}

function createDesignForLevel(projectId: string, scaleLevelId: string): Design {
  const designs = load<Design>(DESIGNS_KEY);

  // Find the previous level's design to clone components from
  const levelIdx = SCALE_LEVELS.findIndex((l) => l.id === scaleLevelId);
  let components: DesignComponent[] = [];
  let connections: DesignConnection[] = [];

  if (levelIdx > 0) {
    const prevLevelId = SCALE_LEVELS[levelIdx - 1].id;
    const prevDesign = designs.find(
      (d) => d.projectId === projectId && d.scaleLevelId === prevLevelId
    );
    if (prevDesign) {
      // Clone components with new IDs, keeping positions
      const idMap = new Map<string, string>();
      components = prevDesign.components.map((c) => {
        const newId = crypto.randomUUID();
        idMap.set(c.id, newId);
        return { ...c, id: newId };
      });
      connections = prevDesign.connections.map((conn) => ({
        ...conn,
        id: crypto.randomUUID(),
        fromComponentId: idMap.get(conn.fromComponentId) || conn.fromComponentId,
        toComponentId: idMap.get(conn.toComponentId) || conn.toComponentId,
      }));
    }
  }

  const design: Design = {
    id: crypto.randomUUID(),
    projectId,
    scaleLevelId,
    status: "in_progress",
    notes: "",
    aiFeedback: null,
    aiScore: null,
    components,
    connections,
    challengeResponses: {},
  };
  designs.push(design);
  save(DESIGNS_KEY, designs);
  return design;
}

export function saveDesign(design: Design) {
  const designs = load<Design>(DESIGNS_KEY);
  const idx = designs.findIndex((d) => d.id === design.id);
  if (idx === -1) {
    designs.push(design);
  } else {
    designs[idx] = design;
  }
  save(DESIGNS_KEY, designs);
}
