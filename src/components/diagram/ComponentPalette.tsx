"use client";

import { useState } from "react";
import { COMPONENT_CATALOG, CATALOG_CATEGORIES } from "@/data/catalog";

export default function ComponentPalette() {
  const [search, setSearch] = useState("");
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const filtered = search.trim()
    ? COMPONENT_CATALOG.filter(
        (c) =>
          c.name.toLowerCase().includes(search.toLowerCase()) ||
          c.type.toLowerCase().includes(search.toLowerCase()) ||
          c.description.toLowerCase().includes(search.toLowerCase()),
      )
    : COMPONENT_CATALOG;

  const toggleCategory = (key: string) =>
    setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));

  const onDragStart = (
    e: React.DragEvent,
    componentType: string,
  ) => {
    e.dataTransfer.setData("application/scale-architect-type", componentType);
    e.dataTransfer.effectAllowed = "move";
  };

  /** Color map matching ComponentNode */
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
  };

  return (
    <aside className="w-64 bg-bg-base border-r border-border-default flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="px-3 pt-3 pb-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-2">
          Components
        </h2>
        <input
          type="text"
          placeholder="Search components..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full px-2.5 py-1.5 text-sm rounded-md bg-bg-surface border border-border-default
                     text-text-primary placeholder:text-text-muted
                     focus:outline-none focus:ring-1 focus:ring-accent"
        />
      </div>

      {/* Category sections */}
      <div className="flex-1 overflow-y-auto px-1.5 pb-3">
        {CATALOG_CATEGORIES.map(({ key, label }) => {
          const items = filtered.filter((c) => c.category === key);
          if (items.length === 0) return null;
          const isCollapsed = collapsed[key];

          return (
            <div key={key} className="mt-1">
              {/* Category header */}
              <button
                onClick={() => toggleCategory(key)}
                className="flex items-center gap-1.5 w-full px-2 py-1.5 text-xs font-semibold uppercase tracking-wider
                           text-text-secondary hover:text-text-primary transition-colors rounded"
              >
                <span
                  className={`inline-block transition-transform duration-150 text-[10px] ${
                    isCollapsed ? "" : "rotate-90"
                  }`}
                >
                  ▶
                </span>
                {label}
                <span className="ml-auto text-text-muted font-normal normal-case">
                  {items.length}
                </span>
              </button>

              {/* Items */}
              {!isCollapsed && (
                <div className="space-y-0.5 mt-0.5">
                  {items.map((item) => {
                    const color = TYPE_COLORS[item.type] ?? "#4f8ff7";
                    const letter = item.type[0].toUpperCase();

                    return (
                      <div
                        key={item.type}
                        draggable
                        onDragStart={(e) => onDragStart(e, item.type)}
                        className="flex items-start gap-2.5 px-2 py-2 rounded-md cursor-grab
                                   hover:bg-bg-hover active:cursor-grabbing transition-colors group"
                      >
                        {/* Icon */}
                        <div
                          className="w-7 h-7 rounded flex items-center justify-center text-xs font-bold text-white shrink-0 mt-0.5"
                          style={{ backgroundColor: color }}
                        >
                          {letter}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-medium text-text-primary truncate">
                            {item.name}
                          </div>
                          <div className="text-[11px] leading-snug text-text-muted line-clamp-2">
                            {item.description}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {filtered.length === 0 && (
          <p className="text-sm text-text-muted text-center mt-8">
            No components match &ldquo;{search}&rdquo;
          </p>
        )}
      </div>
    </aside>
  );
}
