import { PUBLISHED_GUIDES } from "../../content/troubleshooting";

// Links into the Troubleshooting page from other pages (Dashboard, 404).
// Guides are looked up by ID here so callers never hard-code an anchor. If a guide is not
// published, the link falls back to the Troubleshooting page itself.

export function findPublishedGuide(guideId) {
  return PUBLISHED_GUIDES.find((g) => g.id === guideId) ?? null;
}

// `fallbackId`: the guide to link to instead when `guideId` is not on the page.
export function troubleshootingHref(guideId, fallbackId) {
  const guide = findPublishedGuide(guideId) ?? (fallbackId ? findPublishedGuide(fallbackId) : null);
  return guide?.anchor ? `/troubleshooting#${guide.anchor}` : "/troubleshooting";
}

export function isGuideOnPage(guideId) {
  return findPublishedGuide(guideId) !== null;
}
