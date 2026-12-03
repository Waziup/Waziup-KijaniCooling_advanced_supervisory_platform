import React from "react";
import { Link } from "react-router-dom";
import { troubleshootingHref } from "../troubleshooting/guideLinks";

// Renders one string of Help content (see src/content/help.js for the conventions).
// - [placeholder]: information the project still has to supply. Shown highlighted, never filled in.
// - {troubleshooting}: link to the Troubleshooting page.
// - {G1|label}: link to a troubleshooting guide, shown as `label` (guide IDs are never shown).
const TOKEN = /(\[[^\]]+\]|\{troubleshooting\}|\{G\d+\|[^}]+\})/g;
const GUIDE_LINK = /^\{(G\d+)\|([^}]+)\}$/;
const LINK_CLASS =
  "font-semibold text-[#2F6F37] underline underline-offset-2 hover:text-[#1F4F26] focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 rounded-sm";

export default function HelpText({ text }) {
  return (
    <>
      {text.split(TOKEN).map((part, i) => {
        if (!part) return null;

        if (part.startsWith("[") && part.endsWith("]")) {
          return (
            <mark key={i} title="To be supplied by the project" className="bg-amber-100 text-amber-900 rounded px-1">
              {part}
            </mark>
          );
        }

        if (part === "{troubleshooting}") {
          return (
            <Link key={i} to="/troubleshooting" className={LINK_CLASS}>
              Troubleshooting
            </Link>
          );
        }

        const guide = part.match(GUIDE_LINK);
        if (guide) {
          return (
            <Link key={i} to={troubleshootingHref(guide[1])} className={LINK_CLASS}>
              {guide[2]}
            </Link>
          );
        }

        return <React.Fragment key={i}>{part}</React.Fragment>;
      })}
    </>
  );
}
