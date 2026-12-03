// Example rows for the Issue Status table on the Troubleshooting page.
//
// Issue tracking (Req 50) is not connected and no endpoint exists for it, so these rows are
// sample data for layout only. They are shown with the "Preview mode" banner whenever
// ISSUE_STATUS_SAMPLE_DATA_MODE is true (CLAUDE.md rule 2; same pattern as logisticsSampleData.js).
// When issue tracking goes live: set the flag to false and feed real issues to IssueStatusTable.
// With the flag off and no source, the table shows "Issue tracking will be available in a later release."
//
// `type` must be an id in PUBLISHED_ISSUE_TYPES (src/content/troubleshooting.js); rows with any
// other type are not shown. No owner names: the Owner column is hidden until user management exists.

export const ISSUE_STATUS_SAMPLE_DATA_MODE = true;

export const SAMPLE_ISSUES = [
  { alertId: "ALERT-003", type: "no-data", opened: "2026-11-30T08:15:00", status: "Pending" },
  { alertId: "ALERT-002", type: "sensor-fault", opened: "2026-11-28T14:40:00", status: "Investigating" },
  { alertId: "ALERT-001", type: "no-data", opened: "2026-11-25T06:05:00", status: "Resolved" },
];
