import React from "react";
import { OFF_PAGE_GUIDE_TITLES } from "../../content/troubleshooting";

// Splits guide text into plain text, [placeholders] and guide references ({G1} … {G10}).
const TOKEN = /(\[[^\]]+\]|\{G(?:10|[1-9])\})/g;
const GUIDE_REF = /^\{(G(?:10|[1-9]))\}$/;

// Renders one string of guide content (see src/content/troubleshooting.js for the conventions).
// - [placeholder]: information the project still has to supply. Shown highlighted, never filled in.
// - {G4}: a reference to another guide. Shown as that guide's plain name, never its ID. It is a
//   link when the guide is published (present in `guidesById`), plain text otherwise.
export default function GuideText({ text, guidesById, onOpenGuide }) {
  const parts = text.split(TOKEN);

  return (
    <>
      {parts.map((part, i) => {
        if (!part) return null;

        if (part.startsWith("[") && part.endsWith("]")) {
          return (
            <mark
              key={i}
              title="To be supplied by the project"
              className="bg-amber-100 text-amber-900 rounded px-1"
            >
              {part}
            </mark>
          );
        }

        const ref = part.match(GUIDE_REF);
        if (ref) {
          const guide = guidesById?.get(ref[1]);
          if (!guide) {
            // Not on the page yet: show its title in quotes as plain text, so there is no dead link.
            const title = OFF_PAGE_GUIDE_TITLES[ref[1]];
            return <React.Fragment key={i}>{title ? `“${title}”` : "the related guide"}</React.Fragment>;
          }
          if (!onOpenGuide) return <React.Fragment key={i}>{guide.title}</React.Fragment>;
          return (
            <button
              key={i}
              type="button"
              onClick={() => onOpenGuide(guide.id)}
              className="inline text-left font-semibold text-[#2F6F37] underline underline-offset-2 hover:text-[#1F4F26] focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 rounded-sm"
            >
              {guide.title}
            </button>
          );
        }

        return <React.Fragment key={i}>{part}</React.Fragment>;
      })}
    </>
  );
}
