import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Wifi, Cog, Gauge, MonitorX, Snowflake, TriangleAlert, X } from "lucide-react";
import { usePageLayout } from "../src/components/layout/usePageLayout";
import TroubleshootingGuide from "../src/components/troubleshooting/TroubleshootingGuide";
import GuideText from "../src/components/troubleshooting/GuideText";
import IssueStatusTable from "../src/components/troubleshooting/IssueStatusTable";
import {
  TROUBLESHOOTING_INTRO,
  TROUBLESHOOTING_CARDS,
  PUBLISHED_GUIDES,
} from "../src/content/troubleshooting";

const CARD_ICONS = { network: Wifi, pumps: Cog, readings: Gauge, platform: MonitorX, chilling: Snowflake };
const PANEL_ID = "troubleshooting-guide-panel";
const cardButtonId = (cardId) => `troubleshooting-card-${cardId}-button`;

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

export default function Troubleshooting() {
  // Which card's guides are open (null = none), and which element to bring into view next.
  const [openCardId, setOpenCardId] = useState(null);
  const [scrollTarget, setScrollTarget] = useState(null);

  const location = useLocation();
  const navigate = useNavigate();

  const guidesById = useMemo(() => new Map(PUBLISHED_GUIDES.map((g) => [g.id, g])), []);
  const guidesByAnchor = useMemo(
    () => new Map(PUBLISHED_GUIDES.filter((g) => g.anchor).map((g) => [g.anchor, g])),
    []
  );
  // A card is shown only when at least one of its guides is published.
  const cards = useMemo(
    () => TROUBLESHOOTING_CARDS.filter((c) => PUBLISHED_GUIDES.some((g) => g.card === c.id)),
    []
  );
  const openCard = cards.find((c) => c.id === openCardId) ?? null;
  const openGuides = PUBLISHED_GUIDES.filter((g) => g.card === openCardId);

  const toggleCard = (cardId) => {
    // Opening or closing a card by hand drops any guide anchor from the address.
    if (location.hash) navigate({ hash: "" }, { replace: true });
    if (openCardId === cardId) {
      setOpenCardId(null);
      setScrollTarget(null);
      // The panel (and its close button) unmounts, so return focus to the card's own button.
      document.getElementById(cardButtonId(cardId))?.focus();
    } else {
      setOpenCardId(cardId);
      setScrollTarget({ elementId: PANEL_ID, focusId: `${PANEL_ID}-title` });
    }
  };

  // Opens the card that holds a guide and brings that guide into view.
  const showGuide = (guide) => {
    setOpenCardId(guide.card);
    setScrollTarget({ elementId: `guide-${guide.id}`, focusId: `guide-${guide.id}-title` });
  };

  // In-text links and "See guide": put the guide's readable anchor in the address, so the view can
  // be shared or bookmarked. The effect below then opens it. Guide IDs never appear in the URL.
  const openGuide = (guideId) => {
    const guide = guidesById.get(guideId);
    if (!guide) return;
    if (guide.anchor) navigate({ hash: guide.anchor }, { replace: true });
    else showGuide(guide);
  };

  // Deep links from other pages: /troubleshooting#no-readings opens that guide. Runs on every
  // navigation (location.key), so following the same link twice still scrolls to it.
  useEffect(() => {
    const guide = guidesByAnchor.get(decodeURIComponent(location.hash.replace(/^#/, "")));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing view state from the URL
    if (guide) showGuide(guide);
  }, [location.hash, location.key, guidesByAnchor]);

  useEffect(() => {
    if (!scrollTarget) return;
    const el = document.getElementById(scrollTarget.elementId);
    if (!el) return;
    el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
    document.getElementById(scrollTarget.focusId)?.focus({ preventScroll: true });
  }, [scrollTarget]);

  usePageLayout("Troubleshooting", "Troubleshooting");

  return (
    <div className="flex-1 pt-4 px-4 sm:px-8 pb-6 relative">

      <div className="w-full flex flex-col">

        {/* Safety line */}
        <div className="mb-4 w-full">
          <div
            role="note"
            aria-label="Safety"
            className="flex items-start gap-2.5 rounded-xl border-2 border-red-300 bg-red-50 px-4 py-3"
          >
            <TriangleAlert size={22} className="mt-0.5 shrink-0 text-red-700" aria-hidden="true" />
            <p className="text-[16px] text-gray-900 leading-snug">
              <span className="font-bold">Safety first. </span>
              <GuideText text={TROUBLESHOOTING_INTRO.safety} />
            </p>
          </div>
        </div>

        {/* Troubleshooting guides: cards, then the open card's guides. No visible heading (removed
            2 Dec 2026 at the project lead's request); the section keeps an accessible name. */}
        <section aria-label="Troubleshooting guides" className="mb-6 w-full">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
            {cards.map((card) => {
              const Icon = CARD_ICONS[card.icon];
              const isOpen = card.id === openCardId;
              return (
                <div
                  key={card.id}
                  className={`bg-white rounded-xl p-4 shadow-sm border flex flex-col w-full ${
                    isOpen ? "border-[#F8D300] ring-2 ring-[#F8D300]" : "border-gray-200"
                  }`}
                >
                  {/* Icon beside the title, not above it, to save a line per card */}
                  <div className="flex items-start gap-2.5 mb-2">
                    {Icon && <Icon className="w-6 h-6 mt-0.5 shrink-0 text-gray-700" strokeWidth={2} aria-hidden="true" />}
                    <h3 className="text-[20px] font-bold text-gray-900 leading-tight">{card.title}</h3>
                  </div>
                  <p className="text-[16px] text-gray-600 mb-3 flex-1 leading-snug">{card.summary}</p>
                  <button
                    id={cardButtonId(card.id)}
                    type="button"
                    onClick={() => toggleCard(card.id)}
                    aria-expanded={isOpen}
                    aria-controls={isOpen ? PANEL_ID : undefined}
                    className="w-fit px-5 py-2 bg-[#F8D300] hover:bg-yellow-400 text-black text-[16px] font-bold rounded shadow-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-gray-900"
                  >
                    {isOpen ? "Hide Guide" : "View Guide"}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Guides for the open card: one column so they read on a phone */}
          {openCard && (
            <section
              id={PANEL_ID}
              aria-labelledby={`${PANEL_ID}-title`}
              className="mt-4 w-full flex flex-col gap-3 scroll-mt-4"
            >
              <div className="flex items-center justify-between gap-4">
                <h3
                  id={`${PANEL_ID}-title`}
                  tabIndex={-1}
                  className="text-[22px] font-bold text-gray-900 leading-tight focus:outline-none"
                >
                  {openCard.title}
                </h3>
                <button
                  type="button"
                  onClick={() => toggleCard(openCard.id)}
                  aria-label={`Close ${openCard.title} guide`}
                  className="shrink-0 p-1.5 rounded-md text-gray-700 hover:bg-gray-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-900"
                >
                  <X size={22} aria-hidden="true" />
                </button>
              </div>
              {openCard.intro && (
                <p className="text-[16px] text-gray-700 leading-snug">
                  <GuideText text={openCard.intro} guidesById={guidesById} onOpenGuide={openGuide} />
                </p>
              )}
              {openGuides.map((guide) => (
                <TroubleshootingGuide
                  key={guide.id}
                  guide={guide}
                  guidesById={guidesById}
                  onOpenGuide={openGuide}
                />
              ))}
            </section>
          )}
        </section>

        {/* Issue Status Section */}
        <div className="w-full">
          <h2 className="text-[26px] font-bold text-gray-900 mb-3 tracking-wide">
            Issue Status
          </h2>
          <IssueStatusTable onOpenGuide={openGuide} />
        </div>

      </div>
    </div>
  );
}
