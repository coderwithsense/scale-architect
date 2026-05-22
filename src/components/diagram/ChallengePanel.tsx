"use client";

import { useState } from "react";
import { getChallengesForLevel } from "@/data/levels";

interface ChallengePanelProps {
  levelId: string;
  responses: Record<string, string>;
  onResponseChange: (challengeId: string, response: string) => void;
  isOpen: boolean;
  onToggle: () => void;
}

/** Category badge colors */
const CATEGORY_COLORS: Record<string, string> = {
  architecture: "bg-indigo-500/15 text-indigo-400 border-indigo-500/25",
  database: "bg-emerald-500/15 text-emerald-400 border-emerald-500/25",
  networking: "bg-cyan-500/15 text-cyan-400 border-cyan-500/25",
  storage: "bg-slate-500/15 text-slate-400 border-slate-500/25",
  reliability: "bg-amber-500/15 text-amber-400 border-amber-500/25",
  scaling: "bg-violet-500/15 text-violet-400 border-violet-500/25",
  caching: "bg-red-500/15 text-red-400 border-red-500/25",
  observability: "bg-pink-500/15 text-pink-400 border-pink-500/25",
  security: "bg-orange-500/15 text-orange-400 border-orange-500/25",
};

export default function ChallengePanel({
  levelId,
  responses,
  onResponseChange,
  isOpen,
  onToggle,
}: ChallengePanelProps) {
  const challenges = getChallengesForLevel(levelId);
  const [revealedHints, setRevealedHints] = useState<Record<string, boolean>>({});

  const toggleHint = (id: string) =>
    setRevealedHints((prev) => ({ ...prev, [id]: !prev[id] }));

  const answeredCount = challenges.filter((c) => (responses[c.id] ?? "").trim().length > 0).length;

  return (
    <div className="bg-bg-base border-t border-border-default flex flex-col">
      {/* Toggle bar */}
      <button
        onClick={onToggle}
        className="flex items-center justify-between px-4 py-2 hover:bg-bg-hover transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <span
            className={`text-[10px] transition-transform duration-150 ${
              isOpen ? "rotate-180" : ""
            }`}
          >
            ▲
          </span>
          <span className="text-sm font-medium text-text-primary">
            Challenges
          </span>
          <span className="text-xs text-text-muted">
            {answeredCount}/{challenges.length} answered
          </span>
        </div>

        {/* Progress dots */}
        <div className="flex gap-1">
          {challenges.map((c) => (
            <div
              key={c.id}
              className={`w-1.5 h-1.5 rounded-full ${
                (responses[c.id] ?? "").trim()
                  ? "bg-accent"
                  : "bg-border-default"
              }`}
            />
          ))}
        </div>
      </button>

      {/* Collapsible content */}
      {isOpen && (
        <div className="overflow-y-auto max-h-[320px] px-4 pb-4">
          <div className="grid gap-4 md:grid-cols-2">
            {challenges.map((challenge) => {
              const badgeClass =
                CATEGORY_COLORS[challenge.category] ??
                "bg-bg-surface text-text-muted border-border-default";

              return (
                <div
                  key={challenge.id}
                  className="rounded-lg border border-border-subtle bg-bg-surface p-3 space-y-2"
                >
                  {/* Category badge + question */}
                  <div className="flex items-start gap-2">
                    <span
                      className={`text-[10px] font-medium uppercase tracking-wider px-1.5 py-0.5 rounded border shrink-0 mt-0.5 ${badgeClass}`}
                    >
                      {challenge.category}
                    </span>
                  </div>
                  <p className="text-sm text-text-primary leading-snug">
                    {challenge.questionText}
                  </p>

                  {/* Hint toggle */}
                  <div>
                    <button
                      onClick={() => toggleHint(challenge.id)}
                      className="text-xs text-accent hover:text-accent-hover transition-colors cursor-pointer"
                    >
                      {revealedHints[challenge.id] ? "Hide hint" : "Show hint"}
                    </button>
                    {revealedHints[challenge.id] && (
                      <p className="text-xs text-text-muted mt-1 pl-2 border-l-2 border-accent/30">
                        {challenge.hint}
                      </p>
                    )}
                  </div>

                  {/* Response textarea */}
                  <textarea
                    rows={2}
                    placeholder="Your response..."
                    value={responses[challenge.id] ?? ""}
                    onChange={(e) =>
                      onResponseChange(challenge.id, e.target.value)
                    }
                    className="w-full px-2.5 py-1.5 text-sm rounded-md bg-bg-elevated border border-border-default
                               text-text-primary placeholder:text-text-muted resize-none
                               focus:outline-none focus:ring-1 focus:ring-accent"
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
