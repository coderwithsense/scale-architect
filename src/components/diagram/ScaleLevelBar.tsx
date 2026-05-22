"use client";

import Link from "next/link";
import { SCALE_LEVELS } from "@/data/levels";

interface ScaleLevelBarProps {
  currentLevel: number;
  onLevelChange: (level: number) => void;
  projectTitle: string;
}

export default function ScaleLevelBar({
  currentLevel,
  onLevelChange,
  projectTitle,
}: ScaleLevelBarProps) {
  return (
    <header className="bg-bg-base border-b border-border-default px-4 py-2.5 flex items-center gap-4">
      {/* Back button */}
      <Link
        href="/projects"
        className="flex items-center gap-1 text-sm text-text-secondary hover:text-text-primary transition-colors shrink-0"
      >
        <span className="text-base leading-none">&larr;</span>
        <span>Back</span>
      </Link>

      {/* Divider */}
      <div className="w-px h-5 bg-border-default shrink-0" />

      {/* Project title */}
      <h1 className="text-sm font-semibold text-text-primary truncate max-w-[180px]">
        {projectTitle}
      </h1>

      {/* Divider */}
      <div className="w-px h-5 bg-border-default shrink-0" />

      {/* Level selector */}
      <nav className="flex items-center gap-0 flex-1 justify-center">
        {SCALE_LEVELS.map((level, idx) => {
          const isActive = level.ordinal === currentLevel;
          const isPast = level.ordinal < currentLevel;

          return (
            <div key={level.id} className="flex items-center">
              {/* Connector line */}
              {idx > 0 && (
                <div
                  className={`w-8 h-0.5 ${
                    isPast || isActive ? "bg-accent" : "bg-border-default"
                  } transition-colors`}
                />
              )}

              {/* Level button */}
              <button
                onClick={() => onLevelChange(level.ordinal)}
                title={`${level.name} (${level.userCountLabel})`}
                className={`
                  relative flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg
                  transition-all duration-150 cursor-pointer
                  ${
                    isActive
                      ? "bg-accent/15 ring-1 ring-accent"
                      : "hover:bg-bg-hover"
                  }
                `}
              >
                {/* Ordinal badge */}
                <div
                  className={`
                    w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold
                    transition-colors
                    ${
                      isActive
                        ? "bg-accent text-white"
                        : isPast
                          ? "bg-accent/30 text-accent"
                          : "bg-bg-surface text-text-muted border border-border-default"
                    }
                  `}
                >
                  {level.ordinal}
                </div>

                {/* Name */}
                <span
                  className={`text-[10px] leading-tight whitespace-nowrap ${
                    isActive
                      ? "text-accent font-semibold"
                      : "text-text-muted"
                  }`}
                >
                  {level.name}
                </span>

                {/* User count */}
                <span className="text-[9px] text-text-muted whitespace-nowrap">
                  {level.userCountLabel}
                </span>
              </button>
            </div>
          );
        })}
      </nav>
    </header>
  );
}
