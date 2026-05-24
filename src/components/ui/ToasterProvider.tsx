"use client";

import { Toaster } from "react-hot-toast";

export function ToasterProvider() {
  return (
    <Toaster
      position="bottom-right"
      toastOptions={{
        style: {
          background: "#1C1A27",
          color: "#fff",
          border: "1px solid #2E2B3F",
          borderRadius: "12px",
          fontSize: "14px",
          padding: "12px 16px",
        },
        success: {
          iconTheme: { primary: "#22C55E", secondary: "#1C1A27" },
          duration: 3000,
        },
        error: {
          iconTheme: { primary: "#EF4444", secondary: "#1C1A27" },
          duration: 4000,
        },
      }}
    />
  );
}
