import React from "react";
import HelpText from "./HelpText";

// Renders a FAQ answer: a list of blocks from src/content/help.js
// ({ type: "p" | "list" | "table" }).

function HelpList({ items }) {
  return (
    <ul className="list-disc pl-6 space-y-1">
      {items.map((item, i) =>
        typeof item === "string" ? (
          <li key={i}>
            <HelpText text={item} />
          </li>
        ) : (
          <li key={i}>
            <HelpText text={item.text} />
            <div className="mt-1">
              <HelpList items={item.items} />
            </div>
          </li>
        )
      )}
    </ul>
  );
}

export default function HelpAnswer({ blocks }) {
  return (
    <div className="space-y-3 text-[16px] text-gray-700 leading-relaxed">
      {blocks.map((block, i) => {
        if (block.type === "list") return <HelpList key={i} items={block.items} />;

        if (block.type === "table") {
          return (
            <div key={i} className="relative overflow-x-auto">
              <table className="w-full min-w-[480px] lg:min-w-0 border-collapse text-left text-[15px]">
                <thead>
                  <tr className="bg-gray-100">
                    {block.columns.map((col) => (
                      <th key={col} scope="col" className="border border-gray-200 px-3 py-2 font-semibold text-gray-900">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row, r) => (
                    <tr key={r}>
                      {row.map((cell, c) =>
                        c === 0 ? (
                          <th key={c} scope="row" className="border border-gray-200 px-3 py-2 font-semibold text-gray-900 align-top">
                            <HelpText text={cell} />
                          </th>
                        ) : (
                          <td key={c} className="border border-gray-200 px-3 py-2 align-top">
                            <HelpText text={cell} />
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

        return (
          <p key={i}>
            <HelpText text={block.text} />
          </p>
        );
      })}
    </div>
  );
}
