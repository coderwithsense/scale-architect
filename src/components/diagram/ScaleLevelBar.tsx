"use client";

import Link from "next/link";
import { SCALE_LEVELS } from "@/data/levels";

interface ScaleLevelBarProps {
  currentLevel: number;
  onLevelChange: (level: number) => void;
  projectTitle: string;
  onSimulate: () => void;
  isSimulating: boolean;
  onAutoArrange: () => void;
  onOpenWizard?: () => void;
}

export default function ScaleLevelBar({
  currentLevel,
  onLevelChange,
  projectTitle,
  onSimulate,
  isSimulating,
  onAutoArrange,
  onOpenWizard,
}: ScaleLevelBarProps) {
  return (
    <header className="bg-bg-surface border-b border-border-default px-5 py-3 flex items-center gap-5">
      {/* Back button */}
      <Link
        href="/projects"
        className="flex items-center gap-1.5 text-sm text-text-secondary hover:text-text-primary transition-colors shrink-0"
      >
        <span className="text-base leading-none">&larr;</span>
        <span>Back</span>
      </Link>

      {/* Divider */}
      <div className="w-px h-6 bg-border-default shrink-0" />

      {/* Project title */}
      <h1 className="text-sm font-semibold text-text-primary truncate max-w-[200px]">
        {projectTitle}
      </h1>

      {/* Divider */}
      <div className="w-px h-6 bg-border-default shrink-0" />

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
                  className={`w-10 h-0.5 ${
                    isPast || isActive ? "bg-[#8B5CF6]" : "bg-border-default"
                  } transition-colors`}
                />
              )}

              {/* Level button */}
              <button
                onClick={() => onLevelChange(level.ordinal)}
                title={`${level.name} (${level.userCountLabel})`}
                className={`
                  relative flex flex-col items-center gap-1 px-4 py-2 rounded-xl
                  transition-all duration-150 cursor-pointer
                  ${
                    isActive
                      ? "bg-[#8B5CF6]/15 ring-1 ring-[#8B5CF6]"
                      : "hover:bg-bg-hover"
                  }
                `}
              >
                {/* Ordinal badge */}
                <div
                  className={`
                    w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold
                    transition-colors
                    ${
                      isActive
                        ? "bg-[#8B5CF6] text-white"
                        : isPast
                          ? "bg-[#8B5CF6]/30 text-[#8B5CF6]"
                          : "bg-bg-elevated text-text-muted border border-border-default"
                    }
                  `}
                >
                  {level.ordinal}
                </div>

                {/* Name */}
                <span
                  className={`text-[10px] leading-tight whitespace-nowrap ${
                    isActive
                      ? "text-[#8B5CF6] font-semibold"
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

      {/* Guide button */}
      {onOpenWizard && (
        <button
          onClick={onOpenWizard}
          className="shrink-0 px-3 py-2 rounded-xl text-sm font-medium
            border border-border-default text-text-secondary
            hover:bg-bg-hover hover:text-text-primary
            transition-all duration-150 cursor-pointer
            flex items-center gap-1.5"
        >
          <span className="text-base leading-none">&#10024;</span>
          Guide
        </button>
      )}

      {/* Auto-arrange button */}
      <button
        onClick={onAutoArrange}
        className="shrink-0 px-3 py-2 rounded-xl text-sm font-medium
          border border-border-default text-text-secondary
          hover:bg-bg-hover hover:text-text-primary
          transition-all duration-150 cursor-pointer
          flex items-center gap-1.5"
      >
        <span className="text-base leading-none">&#8862;</span>
        Arrange
      </button>

      {/* Simulate button */}
      <button
        onClick={onSimulate}
        disabled={isSimulating}
        className={`
          shrink-0 px-5 py-2 rounded-xl text-sm font-semibold
          transition-all duration-150
          ${
            isSimulating
              ? "bg-[#8B5CF6]/30 text-[#8B5CF6]/60 cursor-not-allowed"
              : "bg-[#8B5CF6] text-white hover:bg-[#7C3AED] cursor-pointer"
          }
          flex items-center gap-2
        `}
      >
        {isSimulating ? (
          <>
            <svg
              className="animate-spin h-4 w-4"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
            Simulating...
          </>
        ) : (
          <>&#9654; Simulate</>
        )}
      </button>
    </header>
  );
}
