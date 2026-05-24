"use client";

import { useEffect, useCallback } from "react";

interface ConfirmModalProps {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "danger" | "warning" | "default";
}

const CONFIRM_COLORS: Record<string, string> = {
  danger: "bg-red-500 hover:bg-red-600 text-white",
  warning: "bg-yellow-500 hover:bg-yellow-600 text-black",
  default: "bg-[#8B5CF6] hover:bg-[#7C3AED] text-white",
};

export default function ConfirmModal({
  isOpen,
  onConfirm,
  onCancel,
  title,
  description,
  confirmText = "Confirm",
  cancelText = "Cancel",
  variant = "default",
}: ConfirmModalProps) {
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    },
    [onCancel]
  );

  useEffect(() => {
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
      return () => window.removeEventListener("keydown", handleKeyDown);
    }
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center animate-in fade-in duration-150">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onCancel}
      />

      {/* Card */}
      <div className="relative z-10 w-full max-w-sm mx-4 rounded-2xl border border-[#2E2B3F] bg-[#1C1A27] p-6 shadow-2xl">
        <h3 className="text-lg font-semibold text-white">{title}</h3>
        <p className="mt-2 text-sm text-[#A09CB0] leading-relaxed">
          {description}
        </p>

        <div className="mt-6 flex items-center gap-3 justify-end">
          <button
            onClick={onCancel}
            className="rounded-lg border border-[#2E2B3F] px-4 py-2 text-sm font-medium text-[#A09CB0] hover:text-white hover:border-[#3E3B4F] transition-all"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-all ${CONFIRM_COLORS[variant]}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
