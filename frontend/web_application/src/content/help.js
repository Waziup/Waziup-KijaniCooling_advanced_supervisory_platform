// Help page content.
// Source of truth: the Google Doc "Help Page: Proposed Content"
// (docs.google.com/document/d/1gr8LIPNcuH8LWz8EHlOHgPR6sXrF-aVc2rHdJVOfYI8). Change that doc together with this file.
//
// On the page (3 Dec 2026, project decision): the introduction and safety notice, and one FAQ from each of the
// doc's seven groups. Only items tagged PUBLISH NOW are in this file. The other FAQs (Publish after fix,
// Publish after review, Hold) are left out entirely, so unreviewed text never ships in the bundle.
// FAQ IDs (H1 … H7, one per doc group) stay in this file and are never shown on screen.
//
// Text conventions (rendered by HelpText):
//   [square brackets]          information the project must supply; shown highlighted, never filled in here
//   {troubleshooting}          link to the Troubleshooting page, labelled "Troubleshooting"
//   {G1|label}                 link to a troubleshooting guide (resolved by troubleshootingHref), shown as `label`
//
// Answer blocks: { type: "p", text }, { type: "list", items }, { type: "table", columns, rows }.
// A list item is a string or { text, items } for a nested list.

export const HELP_INTRO = {
  lead: "Find answers about using the KijaniCooling platform. For equipment problems, see {troubleshooting}.",
  safety: [
    "Biogas is flammable and contains hydrogen sulphide, a toxic gas. If you smell rotten eggs or gas, move away and follow your site emergency procedure.",
    "The chiller contains ammonia under high pressure and runs a gas burner. Only trained service staff may open or work on it.",
    "Some equipment is rated for explosive atmospheres. Follow your site's rules for these areas.",
    "The plant control panel has an emergency stop. Know where it is.",
    "This platform only shows readings. It cannot stop equipment. Never wait for the platform in an emergency.",
  ],
  emergencyContact: "Site emergency contact: [site emergency contact]",
};

export const HELP_FAQS = [
  {
    id: "H1", // Group 1: About the platform
    status: "publish",
    question: "What does this platform do?",
    answer: [
      {
        type: "p",
        text: "The KijaniCooling platform shows the condition of your biogas plant and cooling system in a web browser. It reads data from the site gateway and displays:",
      },
      {
        type: "list",
        items: [
          "biodigester readings: biogas pressure, substrate and biogas temperature, biomass level and substrate flow rate;",
          "chiller readings: biogas flow rate, inlet and outlet temperature, flow rate and pressure;",
          "whether each pump is on or off, and whether its alarm is active;",
          "energy output, gas production and substrate feeding rate.",
        ],
      },
      {
        type: "p",
        text: "The platform is for monitoring only. It cannot start, stop or adjust any equipment. All equipment actions are carried out on site, following your plant procedures.",
      },
    ],
  },
  {
    id: "H2", // Group 2: Dashboard
    status: "publish",
    question: 'What does "--" mean?',
    answer: [
      {
        type: "p",
        text: '"--" means the platform has not received a value for that reading since the page was opened. Common reasons:',
      },
      {
        type: "list",
        items: [
          "the page has just opened and the first reading has not arrived;",
          "the gateway cannot be reached;",
          "the sensor is not sending data.",
        ],
      },
      {
        type: "p",
        text: 'If "--" stays for more than a minute, see {G1|Troubleshooting → Network Connectivity Issues}.',
      },
    ],
  },
  {
    id: "H3", // Group 3: Devices
    status: "publish",
    question: "What is on the Device Management page?",
    answer: [
      {
        type: "p",
        text: "Device Management lists the sensors, pumps, valves and alarm signals that the platform reads from the plant. Each row shows the device name, its ID (for example DEV-TI_06_1) and its type.",
      },
      {
        type: "list",
        items: [
          "Search: type part of a device name or ID.",
          "Filters: choose a device type (Sensors, Pumps, Valves, Alarms) or sort by name, A–Z or Z–A.",
          "Use the arrows at the bottom of the table to move between pages.",
        ],
      },
      {
        type: "p",
        text: "Preview: the Status column and the Edit, Delete and Add Device actions are not connected yet. Changes made here are not saved and do not affect the plant.",
      },
    ],
  },
  {
    id: "H4", // Group 4: Alerts and notifications
    status: "publish",
    question: "What is on the Notifications page?",
    answer: [
      { type: "p", text: "Notifications lists alerts with their Alert ID, Device ID, time and severity." },
      {
        type: "list",
        items: [
          "Critical (red): needs action now.",
          "Medium (yellow): needs attention soon.",
          "Low (green): for information.",
        ],
      },
      { type: "p", text: "Search by alert ID or device ID, or use Severity to show one level." },
      {
        type: "p",
        text: "Preview: the alerts shown are examples. Live alerts are not connected yet. For the current state of the pumps, use Pump status on the Dashboard.",
      },
      {
        type: "p",
        text: "The plant's own control panel has alarm lights, automatic shutdown and an emergency stop. On site, the control panel is the first source of alarms.",
      },
    ],
  },
  {
    id: "H5", // Group 5: Reports and settings
    status: "publish",
    question: "What is in Reports & Analytics?",
    answer: [
      {
        type: "list",
        items: [
          "Overview: a preview of the summary reports planned for the platform. The numbers shown are examples.",
          {
            text: 'Logistics: three tabs. Use the mouse, or the left and right arrow keys, to switch tabs. This page currently shows sample data; a "Preview mode" banner says so.',
            items: [
              "Waste Collection: temperature, refills and delivery predictions for waste collection.",
              "Feedstock Management: feedstock stock, consumption, demand forecasts and digestate produced.",
              "Chilling Room Management: chilling room temperature against the safe band, cooling status and a 24-hour forecast.",
            ],
          },
          "Energy: not available yet.",
        ],
      },
    ],
  },
  {
    id: "H6", // Group 6: Accounts and support
    status: "publish",
    // Reviewer note in the doc: the contacts table ships only when the contacts are supplied. Until then,
    // only these steps ship.
    question: "How do I get help with a problem?",
    answer: [
      {
        type: "list",
        items: [
          "If anyone is in danger, or equipment is unsafe (gas smell, leak, fire, smoke, unusual noise), follow your site emergency procedure. Do not use the platform for emergencies.",
          "For equipment or reading problems, open {troubleshooting} and follow the guide that matches the problem.",
          {
            text: "If the guide does not solve it, contact support using Contact Support at the bottom of this page. Include:",
            items: [
              'the page and the value or pump involved (for example "Dashboard, Biodigester, Biogas pressure");',
              "what you saw and when;",
              "a screenshot if you can;",
              "what you have already checked.",
            ],
          },
        ],
      },
    ],
  },
  {
    id: "H7", // Group 7: Words used in the platform
    status: "publish",
    question: "What do these terms mean?",
    answer: [
      {
        type: "table",
        columns: ["Term", "Meaning"],
        rows: [
          ["Biogas", "Gas made when organic waste breaks down without air. Mainly methane and carbon dioxide."],
          ["Substrate", "Shredded waste mixed with water, ready to feed into the digester."],
          ["Biodigester", "The sealed tank where the waste is digested and biogas is made."],
          ["Digestate", "Material left after digestion. Can be used as fertiliser."],
          ["Water seal", "A water trap on the gas line that limits gas pressure."],
          ["Flare", "A burner for biogas that is not used."],
          ["Absorption chiller", "A chiller driven by heat (here, burning biogas) instead of electricity."],
          ["Fan coil", "A fan and coil that cool the air in the cold room."],
          ["Retention time", "Average time substrate stays in the digester, about 30 days."],
          ["Solution Box", "The KijaniCooling installation at a pilot site (Farm Box, Food Box or Market Box)."],
        ],
      },
    ],
  },
];

export const PUBLISHED_FAQS = HELP_FAQS.filter((faq) => faq.status === "publish");
