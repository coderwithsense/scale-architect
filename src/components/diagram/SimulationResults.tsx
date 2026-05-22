"use client";

import { useState } from "react";
import type { SimulationResult, SimulationIssue } from "@/lib/simulation";

interface SimulationResultsProps {
  result: SimulationResult | null;
  isOpen: boolean;
  onClose: () => void;
  onHighlightIssue: (nodeIds: string[], edgeIds: string[]) => void;
}

const GRADE_COLORS: Record<SimulationResult["grade"], string> = {
  A: "bg-emerald-500",
  B: "bg-[#8B5CF6]",
  C: "bg-amber-500",
  D: "bg-orange-500",
  F: "bg-red-500",
};

const GRADE_TEXT_COLORS: Record<SimulationResult["grade"], string> = {
  A: "text-emerald-400",
  B: "text-[#8B5CF6]",
  C: "text-amber-400",
  D: "text-orange-400",
  F: "text-red-400",
};

const SEVERITY_BADGE: Record<
  SimulationIssue["severity"],
  { label: string; className: string }
> = {
  critical: { label: "Critical", className: "bg-red-500/15 text-red-400 border-red-500/25" },
  warning: { label: "Warning", className: "bg-amber-500/15 text-amber-400 border-amber-500/25" },
  info: { label: "Info", className: "bg-[#8B5CF6]/15 text-[#8B5CF6] border-[#8B5CF6]/25" },
};

const SEVERITY_ORDER: Record<SimulationIssue["severity"], number> = {
  critical: 0,
  warning: 1,
  info: 2,
};

export default function SimulationResults({
  result,
  isOpen,
  onClose,
  onHighlightIssue,
}: SimulationResultsProps) {
  const [passedExpanded, setPassedExpanded] = useState(false);

  if (!result) return null;

  const sortedIssues = [...result.issues].sort(
    (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity],
  );

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40"
          onClick={onClose}
        />
      )}

      {/* Slide-in panel */}
      <div
        className={`
          fixed top-0 right-0 h-full w-[420px] z-50
          bg-bg-surface border-l border-border-default
          shadow-2xl shadow-black/60
          transform transition-transform duration-300 ease-in-out
          ${isOpen ? "translate-x-0" : "translate-x-full"}
          flex flex-col
        `}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border-default shrink-0">
          <h2 className="text-sm font-semibold text-text-primary">
            Simulation Results
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-bg-hover text-text-muted hover:text-text-primary transition-colors"
          >
            &#x2715;
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {/* Score / Grade / User count */}
          <div className="flex items-center gap-5">
            {/* Score */}
            <div className="flex flex-col items-center">
              <span className={`text-5xl font-bold tabular-nums ${GRADE_TEXT_COLORS[result.grade]}`}>
                {result.score}
              </span>
              <span className="text-[10px] text-text-muted uppercase tracking-wider mt-1">
                Score
              </span>
            </div>

            {/* Grade badge */}
            <div
              className={`w-14 h-14 rounded-xl flex items-center justify-center text-2xl font-black text-white ${GRADE_COLORS[result.grade]}`}
            >
              {result.grade}
            </div>

            {/* User count */}
            <div className="flex flex-col ml-auto text-right">
              <span className="text-base font-semibold text-text-primary">
                {result.userCount}
              </span>
              <span className="text-[10px] text-text-muted uppercase tracking-wider">
                Scale target
              </span>
            </div>
          </div>

          {/* Passed Checks */}
          {result.passedChecks.length > 0 && (
            <div>
              <button
                onClick={() => setPassedExpanded((v) => !v)}
                className="flex items-center gap-2 text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors w-full"
              >
                <span className="text-[10px]">
                  {passedExpanded ? "\u25BC" : "\u25B6"}
                </span>
                Passed Checks ({result.passedChecks.length})
              </button>

              {passedExpanded && (
                <ul className="mt-3 space-y-2">
                  {result.passedChecks.map((check, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2.5 text-xs text-text-secondary"
                    >
                      <span className="text-emerald-400 shrink-0 mt-px">
                        &#x2713;
                      </span>
                      <span>{check}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Issues */}
          {sortedIssues.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3">
                Issues ({sortedIssues.length})
              </h3>
              <div className="space-y-3">
                {sortedIssues.map((issue) => {
                  const badge = SEVERITY_BADGE[issue.severity];
                  return (
                    <button
                      key={issue.id}
                      onClick={() =>
                        onHighlightIssue(
                          issue.affectedNodeIds,
                          issue.affectedEdgeIds,
                        )
                      }
                      className="w-full text-left bg-bg-elevated border border-border-default rounded-xl p-4 hover:border-[#8B5CF6]/40 transition-colors cursor-pointer"
                    >
                      {/* Top row: severity + category */}
                      <div className="flex items-center gap-2 mb-2">
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                        <span className="text-[10px] text-text-muted bg-bg-hover px-2 py-0.5 rounded-full">
                          {issue.category}
                        </span>
                      </div>

                      {/* Title */}
                      <p className="text-sm font-medium text-text-primary mb-1.5">
                        {issue.title}
                      </p>

                      {/* Description */}
                      <p className="text-xs text-text-secondary leading-relaxed mb-2">
                        {issue.description}
                      </p>

                      {/* Suggestion */}
                      <p className="text-xs text-[#8B5CF6]/80 leading-relaxed">
                        Suggestion: {issue.suggestion}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* No issues state */}
          {sortedIssues.length === 0 && (
            <div className="text-center py-10">
              <span className="text-4xl">&#x2705;</span>
              <p className="text-sm text-text-secondary mt-3">
                No issues found. Your architecture looks solid at this scale.
              </p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
