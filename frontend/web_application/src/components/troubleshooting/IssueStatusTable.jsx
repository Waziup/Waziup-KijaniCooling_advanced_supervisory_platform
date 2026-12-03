import React, { useMemo, useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import PreviewBanner from "../common/PreviewBanner";
import { ISSUE_STATUS_TEXT, PUBLISHED_ISSUE_TYPES } from "../../content/troubleshooting";
import { ISSUE_STATUS_SAMPLE_DATA_MODE, SAMPLE_ISSUES } from "./issueStatusSampleData";
import { isGuideOnPage } from "./guideLinks";

const STATUS_BADGE = {
  Pending: "bg-red-50 text-red-600",
  Investigating: "bg-orange-50 text-orange-600",
  Resolved: "bg-green-50 text-green-700",
};

const formatOpened = (iso) =>
  new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

// Issue Status table (Req 51). Text comes from src/content/troubleshooting.js; rows are sample
// data until issue tracking (Req 50) is connected. "See guide" opens the linked guide in place.
export default function IssueStatusTable({ onOpenGuide }) {
  const T = ISSUE_STATUS_TEXT;
  const [newestFirst, setNewestFirst] = useState(true);

  const typesById = useMemo(() => new Map(PUBLISHED_ISSUE_TYPES.map((t) => [t.id, t])), []);

  const rows = useMemo(() => {
    if (!ISSUE_STATUS_SAMPLE_DATA_MODE) return [];
    return SAMPLE_ISSUES.filter((issue) => typesById.has(issue.type))
      .map((issue) => ({ ...issue, type: typesById.get(issue.type) }))
      .sort((a, b) => (newestFirst ? b.opened.localeCompare(a.opened) : a.opened.localeCompare(b.opened)));
  }, [typesById, newestFirst]);

  if (!ISSUE_STATUS_SAMPLE_DATA_MODE) {
    return <p className="text-[16px] text-gray-700">{T.notConnected}</p>;
  }

  const SortIcon = newestFirst ? ArrowDown : ArrowUp;

  return (
    <div className="w-full flex flex-col gap-2">
      <PreviewBanner>{T.previewNotice}</PreviewBanner>

      <div className="w-full bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {/* `relative` keeps the absolutely positioned sr-only labels inside the scroll box;
            without it they escape and widen the whole page on phones. */}
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[800px] lg:min-w-0 text-left border-collapse table-fixed">
            <thead className="bg-white border-b border-gray-200">
              <tr className="font-bold text-gray-900 text-[16px]">
                <th scope="col" className="py-2.5 px-5 w-[14%]">{T.columns.alertId}</th>
                <th scope="col" className="py-2.5 px-4 w-[18%]" aria-sort={newestFirst ? "descending" : "ascending"}>
                  <button
                    type="button"
                    onClick={() => setNewestFirst((v) => !v)}
                    className="inline-flex items-center gap-1 font-bold hover:text-[#2F6F37] focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 rounded-sm"
                  >
                    {T.columns.opened}
                    <SortIcon size={16} aria-hidden="true" />
                    <span className="sr-only">{newestFirst ? ", newest first" : ", oldest first"}</span>
                  </button>
                </th>
                <th scope="col" className="py-2.5 px-4 w-[20%]">{T.columns.description}</th>
                <th scope="col" className="py-2.5 px-4 w-[34%]">{T.columns.action}</th>
                <th scope="col" className="py-2.5 px-5 w-[14%] text-center">{T.columns.status}</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-4 px-5 text-center text-[16px] text-gray-600">{T.empty}</td>
                </tr>
              ) : (
                rows.map((issue, index) => (
                  <tr
                    key={issue.alertId}
                    className={`align-top hover:bg-gray-50 transition-colors ${index !== rows.length - 1 ? "border-b border-gray-100" : ""}`}
                  >
                    <td className="py-2.5 px-5 text-[#7A71E6] font-medium text-[16px]">{issue.alertId}</td>
                    <td className="py-2.5 px-4 text-gray-700 text-[15px]">
                      <time dateTime={issue.opened}>{formatOpened(issue.opened)}</time>
                    </td>
                    <td className="py-2.5 px-4 text-gray-800 text-[16px]">{issue.type.description}</td>
                    <td className="py-2.5 px-4 text-gray-600 text-[16px]">
                      {issue.type.action}{" "}
                      {isGuideOnPage(issue.type.guide) && (
                      <button
                        type="button"
                        onClick={() => onOpenGuide(issue.type.guide)}
                        className="inline font-semibold text-[#2F6F37] underline underline-offset-2 hover:text-[#1F4F26] focus:outline-none focus-visible:ring-2 focus-visible:ring-gray-900 rounded-sm"
                      >
                        {T.seeGuide}
                        <span className="sr-only">: {issue.type.description}</span>
                      </button>
                      )}
                    </td>
                    <td className="py-2.5 px-5 text-center">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-[14px] font-medium ${STATUS_BADGE[issue.status] ?? "bg-gray-100 text-gray-600"}`}
                      >
                        {issue.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-[15px] text-gray-700 leading-snug">
        {T.legend.map((item, i) => (
          <React.Fragment key={item.status}>
            {i > 0 && " "}
            <span className="font-bold">{item.status}:</span> {item.text}
          </React.Fragment>
        ))}
      </p>
    </div>
  );
}
