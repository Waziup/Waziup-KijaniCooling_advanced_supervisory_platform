import React from "react";
import { Info } from "lucide-react";

// The amber "Preview mode" banner shown on any page or section that displays sample data.
// CLAUDE.md rule 2: sample data must never appear without it.
export default function PreviewBanner({ children, className = "" }) {
  return (
    <div
      role="status"
      className={`flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-[13px] text-amber-800 ${className}`}
    >
      <Info size={16} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}
