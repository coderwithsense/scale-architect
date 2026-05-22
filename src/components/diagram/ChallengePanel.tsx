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

/** Category badge colors — muted purple-toned pills */
const CATEGORY_COLORS: Record<string, string> = {
  architecture: "bg-indigo-500/10 text-indigo-300 border-indigo-500/20",
  database: "bg-emerald-500/10 text-emerald-300 border-emerald-500/20",
  networking: "bg-cyan-500/10 text-cyan-300 border-cyan-500/20",
  storage: "bg-slate-500/10 text-slate-300 border-slate-500/20",
  reliability: "bg-amber-500/10 text-amber-300 border-amber-500/20",
  scaling: "bg-violet-500/10 text-violet-300 border-violet-500/20",
  caching: "bg-red-500/10 text-red-300 border-red-500/20",
  observability: "bg-pink-500/10 text-pink-300 border-pink-500/20",
  security: "bg-orange-500/10 text-orange-300 border-orange-500/20",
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
    <div className="bg-bg-surface border-t border-border-default flex flex-col">
      {/* Toggle bar */}
      <button
        onClick={onToggle}
        className="flex items-center justify-between px-5 py-3 hover:bg-bg-hover transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <span
            className={`text-[10px] transition-transform duration-150 ${
              isOpen ? "rotate-180" : ""
            }`}
          >
            &#9650;
          </span>
          <span className="text-sm font-semibold text-text-primary">
            Challenges
          </span>
          <span className="text-xs text-text-muted">
            {answeredCount}/{challenges.length} answered
          </span>
        </div>

        {/* Progress dots */}
        <div className="flex gap-1.5">
          {challenges.map((c) => (
            <div
              key={c.id}
              className={`w-2 h-2 rounded-full transition-colors ${
                (responses[c.id] ?? "").trim()
                  ? "bg-[#8B5CF6]"
                  : "bg-border-default"
              }`}
            />
          ))}
        </div>
      </button>

      {/* Collapsible content */}
      {isOpen && (
        <div className="overflow-y-auto max-h-[360px] px-5 pb-5">
          <div className="grid gap-4 md:grid-cols-2">
            {challenges.map((challenge) => {
              const badgeClass =
                CATEGORY_COLORS[challenge.category] ??
                "bg-bg-elevated text-text-muted border-border-default";

              return (
                <div
                  key={challenge.id}
                  className="rounded-xl border border-border-subtle bg-bg-elevated p-4 space-y-3"
                >
                  {/* Category badge + question */}
                  <div className="flex items-start gap-2">
                    <span
                      className={`text-[10px] font-medium uppercase tracking-wider px-2 py-0.5 rounded-full border shrink-0 mt-0.5 ${badgeClass}`}
                    >
                      {challenge.category}
                    </span>
                  </div>
                  <p className="text-sm text-text-primary leading-relaxed">
                    {challenge.questionText}
                  </p>

                  {/* Hint toggle */}
                  <div>
                    <button
                      onClick={() => toggleHint(challenge.id)}
                      className="text-xs text-[#8B5CF6] hover:text-[#A78BFA] transition-colors cursor-pointer"
                    >
                      {revealedHints[challenge.id] ? "Hide hint" : "Show hint"}
                    </button>
                    {revealedHints[challenge.id] && (
                      <p className="text-xs text-text-muted mt-1.5 pl-3 border-l-2 border-[#8B5CF6]/30">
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
                    className="w-full px-3 py-2 text-sm rounded-lg bg-bg-surface border border-border-default
                               text-text-primary placeholder:text-text-muted resize-none
                               focus:outline-none focus:ring-1 focus:ring-[#8B5CF6] focus:border-[#8B5CF6]/50"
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
