"use client";

import { useState, useCallback, useMemo } from "react";
import toast from "react-hot-toast";
import { CATALOG_BY_TYPE } from "@/data/catalog";

/* ─── Types ────────────────────────────────────────────────────────────────── */

interface WizardConnection {
  from: string;
  to: string;
  label?: string;
}

interface GuidedWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onAddComponents: (
    types: string[],
    connections: WizardConnection[],
  ) => void;
  existingTypes: string[];
}

/* ─── Step option definition ───────────────────────────────────────────────── */

interface StepOption {
  type: string;
  label: string;
  hint: string;
  preChecked?: boolean;
  alwaysSelected?: boolean;
}

interface WizardStep {
  title: string;
  description: string;
  options: StepOption[];
}

/* ─── Color map (shared with ComponentPalette & ComponentNode) ─────────────── */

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
  notification_service: "#f59e0b",
  ml_service: "#3b82f6",
  monitoring: "#06b6d4",
  auth_service: "#8b5cf6",
  rate_limiter: "#ef4444",
  firewall: "#64748b",
};

/* ─── Steps ────────────────────────────────────────────────────────────────── */

const STEPS: WizardStep[] = [
  {
    title: "Start with your client",
    description:
      "Every system starts with users. What kind of client do you have?",
    options: [
      {
        type: "client",
        label: "Client App",
        hint: "The starting point — your web, mobile, or desktop frontend that users interact with.",
        alwaysSelected: true,
      },
    ],
  },
  {
    title: "How do requests reach your backend?",
    description:
      "Your client needs to talk to a server. What does the request path look like?",
    options: [
      {
        type: "api_server",
        label: "API Server",
        hint: "Recommended. Handles HTTP requests and your main application logic.",
        preChecked: true,
      },
      {
        type: "load_balancer",
        label: "Load Balancer",
        hint: "Add if you plan to scale horizontally across multiple server instances.",
      },
      {
        type: "api_gateway",
        label: "API Gateway",
        hint: "Add for microservices or complex routing, auth, and rate limiting.",
      },
      {
        type: "cdn",
        label: "CDN",
        hint: "Add if you serve static content like images, videos, or JS/CSS bundles.",
      },
    ],
  },
  {
    title: "Where does your data live?",
    description:
      "Every app needs persistent storage. Choose the data stores that fit your use case.",
    options: [
      {
        type: "database",
        label: "SQL Database",
        hint: "Best for structured relational data — users, orders, transactions.",
        preChecked: true,
      },
      {
        type: "nosql_database",
        label: "NoSQL Database",
        hint: "For flexible document storage — profiles, catalogs, real-time features.",
      },
      {
        type: "cache",
        label: "Cache (Redis)",
        hint: "For fast reads, session storage, and rate limiting.",
      },
      {
        type: "object_storage",
        label: "Object Storage",
        hint: "For files, images, videos, and backups (S3, R2, GCS).",
      },
      {
        type: "search_engine",
        label: "Search Engine",
        hint: "For full-text search, autocomplete, and log aggregation.",
      },
    ],
  },
  {
    title: "Do you need background processing?",
    description:
      "Some work shouldn't block user requests — email sending, video processing, data pipelines.",
    options: [
      {
        type: "queue",
        label: "Job Queue + Worker",
        hint: "Most apps need this. Decouple slow work from your API responses.",
        preChecked: true,
      },
      {
        type: "message_broker",
        label: "Message Broker",
        hint: "For event-driven communication between services (pub/sub).",
      },
      {
        type: "notification_service",
        label: "Notification Service",
        hint: "For push notifications, transactional emails, and SMS.",
      },
      {
        type: "ml_service",
        label: "ML / AI Service",
        hint: "For AI/ML inference — recommendations, NLP, image recognition.",
      },
    ],
  },
  {
    title: "Add supporting infrastructure",
    description:
      "These components keep your system healthy, secure, and observable.",
    options: [
      {
        type: "monitoring",
        label: "Monitoring",
        hint: "Visibility into system health — metrics, logs, traces, and alerts.",
        preChecked: true,
      },
      {
        type: "auth_service",
        label: "Auth Service",
        hint: "Dedicated authentication — OAuth, JWT, SSO, session management.",
      },
      {
        type: "rate_limiter",
        label: "Rate Limiter",
        hint: "Protect your APIs against abuse and enforce fair usage.",
      },
      {
        type: "firewall",
        label: "Firewall / WAF",
        hint: "Filter malicious traffic — DDoS protection, bot mitigation.",
      },
    ],
  },
];

/* ─── Connection builder ───────────────────────────────────────────────────── */

function buildConnections(selectedTypes: Set<string>): WizardConnection[] {
  const conns: WizardConnection[] = [];
  const has = (t: string) => selectedTypes.has(t);

  // Step 2: client → networking layer → api_server
  // Build the chain: client → [cdn] → [api_gateway] → [load_balancer] → api_server
  const chain: string[] = ["client"];
  if (has("cdn")) chain.push("cdn");
  if (has("api_gateway")) chain.push("api_gateway");
  if (has("load_balancer")) chain.push("load_balancer");
  if (has("api_server")) chain.push("api_server");

  for (let i = 0; i < chain.length - 1; i++) {
    if (has(chain[i]) && has(chain[i + 1])) {
      conns.push({ from: chain[i], to: chain[i + 1], label: "requests" });
    }
  }

  // If client is present but the chain ends with just client (no networking), connect directly to api_server
  if (has("client") && has("api_server") && chain.length === 2 && chain[1] === "api_server") {
    // Already added above
  }

  // Step 3: api_server → data stores
  const dataStores = ["database", "nosql_database", "cache", "object_storage", "search_engine"];
  for (const ds of dataStores) {
    if (has("api_server") && has(ds)) {
      const labels: Record<string, string> = {
        database: "queries",
        nosql_database: "queries",
        cache: "get/set",
        object_storage: "read/write",
        search_engine: "search",
      };
      conns.push({ from: "api_server", to: ds, label: labels[ds] });
    }
  }

  // Step 4: api_server → queue → worker
  if (has("api_server") && has("queue")) {
    conns.push({ from: "api_server", to: "queue", label: "enqueue" });
    // queue type always implies worker
    conns.push({ from: "queue", to: "worker", label: "process" });
  }

  if (has("api_server") && has("message_broker")) {
    conns.push({ from: "api_server", to: "message_broker", label: "publish" });
  }

  if (has("api_server") && has("notification_service")) {
    conns.push({ from: "api_server", to: "notification_service", label: "notify" });
  }

  if (has("api_server") && has("ml_service")) {
    conns.push({ from: "api_server", to: "ml_service", label: "inference" });
  }

  // Step 5: supporting infra connected to api_server
  const supportTypes = ["monitoring", "auth_service", "rate_limiter", "firewall"];
  const supportLabels: Record<string, string> = {
    monitoring: "metrics",
    auth_service: "authenticate",
    rate_limiter: "rate check",
    firewall: "filter",
  };
  for (const st of supportTypes) {
    if (has("api_server") && has(st)) {
      // firewall and rate_limiter are upstream
      if (st === "firewall" || st === "rate_limiter") {
        conns.push({ from: st, to: "api_server", label: supportLabels[st] });
      } else {
        conns.push({ from: "api_server", to: st, label: supportLabels[st] });
      }
    }
  }

  return conns;
}

/* ─── Component ────────────────────────────────────────────────────────────── */

export default function GuidedWizard({
  isOpen,
  onClose,
  onAddComponents,
  existingTypes,
}: GuidedWizardProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const totalSteps = STEPS.length;

  // Track selections per step, initialised from preChecked/alwaysSelected
  const [selections, setSelections] = useState<Record<number, Set<string>>>(() => {
    const init: Record<number, Set<string>> = {};
    STEPS.forEach((step, i) => {
      const set = new Set<string>();
      for (const opt of step.options) {
        if (opt.alwaysSelected || opt.preChecked) set.add(opt.type);
      }
      init[i] = set;
    });
    return init;
  });

  const existingSet = useMemo(() => new Set(existingTypes), [existingTypes]);

  const toggleOption = useCallback((stepIndex: number, type: string) => {
    setSelections((prev) => {
      const next = { ...prev };
      const set = new Set(prev[stepIndex]);
      if (set.has(type)) set.delete(type);
      else set.add(type);
      next[stepIndex] = set;
      return next;
    });
  }, []);

  const handleFinish = useCallback(() => {
    // Collect all selected types across all steps
    const allTypes: string[] = [];
    const allTypesSet = new Set<string>();

    for (let i = 0; i < STEPS.length; i++) {
      const set = selections[i];
      for (const t of set) {
        if (!allTypesSet.has(t)) {
          allTypesSet.add(t);
          allTypes.push(t);
        }
      }
    }

    // If queue is selected, also add worker
    if (allTypesSet.has("queue") && !allTypesSet.has("worker")) {
      allTypesSet.add("worker");
      allTypes.push("worker");
    }

    const connections = buildConnections(allTypesSet);
    onAddComponents(allTypes, connections);
    onClose();
    toast.success(`Added ${allTypes.length} components to your architecture`);
  }, [selections, onAddComponents, onClose]);

  const handleNext = () => {
    if (currentStep < totalSteps - 1) setCurrentStep((s) => s + 1);
  };

  const handleBack = () => {
    if (currentStep > 0) setCurrentStep((s) => s - 1);
  };

  if (!isOpen) return null;

  const step = STEPS[currentStep];
  const stepSelections = selections[currentStep];
  const isLastStep = currentStep === totalSteps - 1;
  const progressPercent = ((currentStep + 1) / totalSteps) * 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Card */}
      <div className="relative z-10 w-full max-w-2xl mx-4 bg-bg-surface rounded-2xl shadow-2xl border border-border-default overflow-hidden">
        {/* Progress bar */}
        <div className="h-1 bg-bg-base">
          <div
            className="h-full bg-[#8B5CF6] transition-all duration-300 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Header */}
        <div className="px-8 pt-6 pb-2">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-text-muted uppercase tracking-wider">
              Step {currentStep + 1} of {totalSteps}
            </span>
            <button
              onClick={onClose}
              className="text-text-muted hover:text-text-primary transition-colors p-1 -mr-1"
              aria-label="Close wizard"
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M5 5l10 10M15 5L5 15" />
              </svg>
            </button>
          </div>

          <h2 className="text-xl font-semibold text-text-primary mt-2">
            {step.title}
          </h2>
          <p className="text-sm text-text-secondary mt-1 mb-4">
            {step.description}
          </p>
        </div>

        {/* Options */}
        <div className="px-8 pb-4 space-y-2 max-h-[50vh] overflow-y-auto">
          {step.options.map((opt) => {
            const isAlreadyOnCanvas = existingSet.has(opt.type);
            const isSelected = opt.alwaysSelected || stepSelections.has(opt.type);
            const isDisabled = opt.alwaysSelected;
            const catalogItem = CATALOG_BY_TYPE[opt.type];
            const color = TYPE_COLORS[opt.type] ?? "#4f8ff7";
            const letter = opt.type[0].toUpperCase();

            return (
              <label
                key={opt.type}
                className={`flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer
                  ${
                    isSelected
                      ? "border-[#8B5CF6]/50 bg-[#8B5CF6]/5"
                      : "border-border-default hover:border-border-default hover:bg-bg-hover"
                  }
                  ${isDisabled ? "cursor-default" : ""}
                `}
              >
                {/* Checkbox */}
                <div className="pt-0.5">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    disabled={isDisabled}
                    onChange={() => {
                      if (!isDisabled) toggleOption(currentStep, opt.type);
                    }}
                    className="w-4 h-4 rounded border-border-default text-[#8B5CF6]
                               focus:ring-[#8B5CF6] focus:ring-offset-0
                               disabled:opacity-60 accent-[#8B5CF6]"
                  />
                </div>

                {/* Icon badge */}
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-white shrink-0"
                  style={{ backgroundColor: color }}
                >
                  {letter}
                </div>

                {/* Text */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-text-primary">
                      {opt.label}
                    </span>
                    {isAlreadyOnCanvas && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 font-medium">
                        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                          <path
                            d="M2.5 6.5L4.5 8.5L9.5 3.5"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                        Already added
                      </span>
                    )}
                  </div>
                  <p className="text-[12px] text-text-muted leading-relaxed mt-0.5">
                    {opt.hint}
                  </p>
                  {catalogItem && catalogItem.typicalUseCases && (
                    <p className="text-[11px] text-text-muted/70 mt-1">
                      {catalogItem.typicalUseCases}
                    </p>
                  )}
                </div>
              </label>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-8 py-5 border-t border-border-default flex items-center justify-between">
          <div>
            {currentStep > 0 ? (
              <button
                onClick={handleBack}
                className="px-4 py-2 text-sm font-medium text-text-secondary hover:text-text-primary
                           transition-colors rounded-lg hover:bg-bg-hover"
              >
                Back
              </button>
            ) : (
              <div />
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                onClose();
              }}
              className="text-xs text-text-muted hover:text-text-secondary transition-colors underline underline-offset-2"
            >
              Skip to free canvas
            </button>

            {isLastStep ? (
              <button
                onClick={handleFinish}
                className="px-5 py-2.5 text-sm font-medium text-white bg-[#8B5CF6] hover:bg-[#7C3AED]
                           rounded-lg transition-colors shadow-sm shadow-[#8B5CF6]/25"
              >
                Finish &amp; Build
              </button>
            ) : (
              <button
                onClick={handleNext}
                className="px-5 py-2.5 text-sm font-medium text-white bg-[#8B5CF6] hover:bg-[#7C3AED]
                           rounded-lg transition-colors shadow-sm shadow-[#8B5CF6]/25"
              >
                Next
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
