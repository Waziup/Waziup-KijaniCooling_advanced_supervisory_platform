import React from "react";
import { OctagonX } from "lucide-react";
import GuideText from "./GuideText";

const LEVELS = {
  you: { label: "You", hint: "Any user: checks in the browser, on the Dashboard, or by looking", className: "bg-[#E8F4EA] text-[#2F6F37]" },
  site: { label: "Site", hint: "Trained site staff, following the plant procedure", className: "bg-gray-100 text-gray-800" },
};

function Section({ title, children }) {
  return (
    <div>
      <h5 className="text-[17px] font-bold text-gray-900 mb-1">{title}</h5>
      {children}
    </div>
  );
}

function BulletList({ items, textProps }) {
  return (
    <ul className="list-disc pl-5 space-y-0.5 text-[16px] text-gray-700 leading-snug">
      {items.map((item, i) => (
        <li key={i}>
          <GuideText text={item} {...textProps} />
        </li>
      ))}
    </ul>
  );
}

// A table inside a guide (for example the pump "Normally OFF when…" table). Scrolls sideways on
// phones; `relative` keeps sr-only text inside the scroll box (see memory/conventions.md).
function GuideTable({ table, textProps }) {
  return (
    <div className="relative overflow-x-auto rounded-lg border border-gray-200">
      <table className="w-full min-w-[640px] text-left border-collapse text-[15px]">
        <thead className="bg-gray-50">
          <tr>
            {table.columns.map((col) => (
              <th key={col} scope="col" className="py-1.5 px-3 font-bold text-gray-900 border-b border-gray-200">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, r) => (
            <tr key={r} className={`align-top ${r !== table.rows.length - 1 ? "border-b border-gray-100" : ""}`}>
              {row.map((cell, c) =>
                c === 0 ? (
                  <th key={c} scope="row" className="py-1.5 px-3 font-semibold text-gray-900 whitespace-nowrap">
                    <GuideText text={cell} {...textProps} />
                  </th>
                ) : (
                  <td key={c} className="py-1.5 px-3 text-gray-700 leading-snug">
                    <GuideText text={cell} {...textProps} />
                  </td>
                )
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// "Possible causes" may be a plain list, or groups each with a lead-in line and a list or a table.
function Causes({ causes, textProps }) {
  const blocks = [];
  let loose = [];
  const flush = () => {
    if (loose.length) blocks.push({ items: loose });
    loose = [];
  };
  causes.forEach((c) => {
    if (typeof c === "string") loose.push(c);
    else {
      flush();
      blocks.push(c);
    }
  });
  flush();

  return (
    <div className="flex flex-col gap-2">
      {blocks.map((block, i) => (
        <div key={i} className="flex flex-col gap-1">
          {block.heading && (
            <p className="text-[16px] text-gray-900 font-semibold leading-snug">
              <GuideText text={block.heading} {...textProps} />
            </p>
          )}
          {block.items && <BulletList items={block.items} textProps={textProps} />}
          {block.table && <GuideTable table={block.table} textProps={textProps} />}
        </div>
      ))}
    </div>
  );
}

// One troubleshooting guide. Every guide uses the same headings in the same order:
// Symptoms, Possible causes, Steps, [Do not], Expected result, Escalate when.
// The guide ID is used only for the element id (deep links, scrolling); it is never shown.
export default function TroubleshootingGuide({ guide, guidesById, onOpenGuide }) {
  const textProps = { guidesById, onOpenGuide };
  const headingId = `guide-${guide.id}-title`;

  return (
    <article
      id={`guide-${guide.id}`}
      aria-labelledby={headingId}
      className="bg-white rounded-xl p-4 sm:p-5 shadow-sm border border-gray-200 flex flex-col gap-3 scroll-mt-4"
    >
      <h4 id={headingId} tabIndex={-1} className="text-[20px] font-bold text-gray-900 leading-tight focus:outline-none">
        {guide.title}
      </h4>

      <Section title="Symptoms">
        <BulletList items={guide.symptoms} textProps={textProps} />
      </Section>

      <Section title="Possible causes">
        <Causes causes={guide.causes} textProps={textProps} />
      </Section>

      <Section title="Steps">
        <ol className="space-y-1 text-[16px] text-gray-700 leading-snug">
          {guide.steps.map((step, i) => {
            const level = LEVELS[step.level] ?? LEVELS.you;
            return (
              <li key={i} className="flex gap-2">
                <span className="shrink-0 w-6 text-right font-bold text-gray-900">{i + 1}.</span>
                <span className="flex-1">
                  <span
                    title={level.hint}
                    className={`inline-block mr-1.5 px-1.5 py-px rounded text-[12px] font-semibold align-middle ${level.className}`}
                  >
                    <span aria-hidden="true">{level.label}</span>
                    <span className="sr-only">{level.hint}:</span>
                  </span>
                  <GuideText text={step.text} {...textProps} />
                </span>
              </li>
            );
          })}
        </ol>
      </Section>

      {guide.doNot?.length > 0 && (
        <div role="note" aria-label="Do not" className="rounded-lg border-2 border-red-300 bg-red-50 px-4 py-2.5">
          <h5 className="flex items-center gap-2 text-[17px] font-bold text-red-800 mb-1">
            <OctagonX size={18} aria-hidden="true" />
            Do not
          </h5>
          <BulletList items={guide.doNot} textProps={textProps} />
        </div>
      )}

      <Section title="Expected result">
        <p className="text-[16px] text-gray-700 leading-snug">
          <GuideText text={guide.expected} {...textProps} />
        </p>
      </Section>

      <Section title="Escalate when">
        <BulletList items={guide.escalate} textProps={textProps} />
        {guide.contact && (
          <p className="mt-1.5 text-[16px] text-gray-700 leading-snug">
            <GuideText text={guide.contact} {...textProps} />
          </p>
        )}
      </Section>
    </article>
  );
}
