/**
 * SectionMarker — Matchday-themed section divider inspired by BackPageFootball's
 * broadsheet page number system. Uses football match minute markers instead of
 * page numbers (e.g., "MIN 1'" for the opening section, "HT" for mid-page, "FT" for final).
 */

import { ReactNode } from "react";

interface SectionMarkerProps {
  /** The minute marker label, e.g. "1'", "15'", "45+2'", "HT", "FT" */
  minute: string;
  /** The section title, e.g. "Opening Whistle", "Quick Takes" */
  label: string;
  /** Optional child elements to render after the marker */
  children?: ReactNode;
}

export function SectionMarker({ minute, label, children }: SectionMarkerProps) {
  return (
    <div className="flex items-center gap-3 mb-6 select-none">
      {/* Minute badge */}
      <div className="flex items-center gap-0">
        <span className="inline-flex items-center justify-center h-7 min-w-11 px-2 rounded bg-[#c4f877] text-[#082e25] text-sm font-black uppercase tracking-[0.14em] font-mono tabular-nums">
          {minute}
        </span>
      </div>

      {/* Label */}
      <span className="font-headline text-xl sm:text-2xl font-bold text-foreground min-w-0 sm:whitespace-nowrap">
        {label}
      </span>

      {/* Horizontal rule */}
      <div className="flex-1 h-px bg-border" />
      {children}
    </div>
  );
}
