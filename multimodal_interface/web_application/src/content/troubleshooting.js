// Troubleshooting page content.
// Source: "Troubleshooting Page: Proposed Content" (17 Nov 2026), items tagged PUBLISH NOW only.
// Exceptions (project decision, 2 Dec 2026): G2 (Publish after fix) and G8 (Hold) are on the page anyway,
// without a draft label. G3 and G5 (Publish after review) are still left out; add them here with
// status "publish" once they are cleared.
//
// Status "off-page": the guide is cleared but its card was taken off the page (2 Dec 2026, project decision:
// only the Network, Pumps and Chilling Room cards are shown). G4, G6 and G7 have this status. A card shows only
// when at least one of its guides is "publish", so the Abnormal Readings and Platform cards disappear with them.
//
// Guide fields (optional ones marked ?): causes may mix plain strings and groups
// { heading, items?, table?: { columns, rows } }; doNot? is a list shown in a "Do not" box after the steps.
//
// Text conventions (rendered by GuideText):
//   [square brackets]  information the project must supply; shown highlighted, never filled in here
//   {G4}               a reference to another guide. On screen it shows that guide's plain name as a
//                      link (guide IDs are never shown to users); if the guide is not published it
//                      shows the name without a link.
// Step levels: "you" = any user (browser, Dashboard, looking); "site" = trained site staff.
// `sources` are kept for reviewers and are not shown on screen.
// `anchor` is the readable URL fragment that opens a guide directly (/troubleshooting#no-readings).
// Guide IDs never appear in URLs. Keep anchors stable: the Dashboard and the 404 page link to them.

// The intro line ("Use these guides when…") was removed on 2 Dec 2026 (project decision); only the safety
// line remains at the top of the page.
export const TROUBLESHOOTING_INTRO = {
  safety:
    "The platform only shows readings. It cannot stop equipment. Biogas is flammable and contains toxic hydrogen sulphide. The chiller contains ammonia under pressure. If you smell gas or rotten eggs, see a leak, smoke or fire, or anyone is at risk: move away, use the emergency stop on the plant control panel if it is safe to reach, and follow your site emergency procedure: [site emergency contact].",
  sources: ["D2.1 §3.2.16 (emergency stop)", "D2.2 Part B (ammonia chiller)", "D2.4 §2.2.1 and §5.5 (H₂S)"],
};

export const TROUBLESHOOTING_CARDS = [
  {
    id: "network",
    title: "Network Connectivity Issues",
    summary: 'Dashboard shows "--", a no-data warning, or values have stopped changing.',
    icon: "network",
  },
  {
    id: "pumps",
    title: "Pump Alarms and Stopped Pumps",
    summary: "A pump shows a red alarm dot or is OFF when it should run.",
    icon: "pumps",
    // Shown at the top of the open card, above its guide.
    intro:
      "Many pumps start and stop automatically on timers and level switches. Check the table in the pump guide before reporting a stopped pump.",
  },
  {
    id: "readings",
    title: "Abnormal Readings",
    // Card text narrowed to G4, the only published guide in this card. The full card text
    // ("…out of its normal range, gas production is falling…") returns when G3 and G5 are cleared.
    summary: 'One sensor shows "--" or a value that cannot be right.',
    icon: "readings",
  },
  {
    id: "platform",
    title: "Platform and Display Problems",
    summary: "A page will not open, shows example data, or changes are not saved.",
    icon: "platform",
  },
  {
    id: "chilling",
    title: "Chilling Room Temperature",
    summary: "The chilling room is above its safe temperature.",
    icon: "chilling",
  },
];

// Titles of guides that other guides refer to but that are not on the page yet. A {G3} or {G5}
// reference shows the title in quotes as plain text (no link). Titles only: the guide text itself stays
// out of the bundle until the guide is cleared.
export const UNPUBLISHED_GUIDE_TITLES = {
  G3: "A reading is outside its normal range",
  G5: "Gas production is falling",
};

export const TROUBLESHOOTING_GUIDES = [
  {
    id: "G1",
    card: "network",
    status: "publish",
    anchor: "no-readings",
    // 2 Dec 2026: the former guide "Readings have stopped changing" was merged into this one (project decision):
    // after fix F3 both covered the same Dashboard warning and the same checks. Steps 1–5 keep their numbers,
    // because G6 refers to "{G1}, step 3". The sensor-fault cause and the step "If only some values show '--':
    // go to {G4}" were removed the same day, after G4 was taken off the page (project decision).
    // Same day, all guides were renumbered in page order, with the Google Doc. Old → new:
    // G3 + G4 (pump alarm, pump OFF; merged) → G2, G5 → G3, G6 → G4, G10 → G5, G7 → G6, G8 → G7, G9 → G8.
    title: 'Dashboard shows "--", a no-data warning, or frozen readings',
    symptoms: [
      'Some or all values on the Biodigester and Chiller cards show "--".',
      'Pump status shows "--" and grey dots.',
      'The performance values show "--".',
      'The Dashboard shows a warning, "No data from the gateway" or "No new data from the gateway since …", and the readings are greyed out.',
      "Readings stay exactly the same for several minutes with no warning, including values that normally move a little, such as temperatures and flow rates.",
      "On-site gauges show different values from the Dashboard.",
    ],
    causes: [
      "The page has just opened and the first reading has not arrived.",
      "Your computer or phone has lost its network connection.",
      "The site gateway is switched off, restarting, or not connected to the site network.",
      "The platform address is wrong.",
      "The gateway is running but no longer receives data from the plant. The Dashboard cannot tell this apart from normal operation, so no warning appears.",
    ],
    steps: [
      { level: "you", text: "Wait 10 seconds. Readings update about every 2 seconds." },
      { level: "you", text: "Reload the page (F5, or pull down on a phone)." },
      { level: "you", text: "Check that your device is connected to the network. Open another page to confirm." },
      { level: "you", text: "Check that you are using the platform address given by your site: [platform address]." },
      {
        level: "you",
        text: 'If all values show "--", or the warning is shown: check that the gateway is switched on and its lights are on, if you are allowed to approach it. Do not unplug or restart it unless your site procedure allows it.',
      },
      {
        level: "you",
        text: "If there is no warning but values do not change, compare two or three of them with on-site gauges or the control panel display.",
      },
      { level: "you", text: "Until the problem is solved, use on-site instruments, not the Dashboard, for decisions." },
    ],
    expected:
      "Within a few seconds of reloading, the warning clears, readings appear and change again, and they match on-site instruments.",
    escalate: [
      'Values still show "--", or the warning is still shown, five minutes after a reload, and your own network works.',
      "The gateway has no lights or shows an error.",
      "Values stay frozen with no warning, or differ from on-site gauges.",
    ],
    contact:
      'Contact [technical support contact]. Send: the time it started, which values show "--" or are frozen (all or some), the on-site reading for frozen values, whether the gateway is powered, and a screenshot.',
  },
  {
    id: "G2",
    card: "pumps",
    // On the page since 2 Dec 2026 by project decision, although the Google Doc still tags it "Publish after
    // fix": code fix F1 (pump alarm logic) is not done, so the Dashboard alarm dots for Chiller pumps 1–3 are
    // still wrong, and the process engineer and Plant Manager have not reviewed it. Shown without a draft label
    // (project decision). Merged the same day from the old "red alarm dot" and "pump OFF" guides.
    status: "publish",
    anchor: "pump-alarm-or-off",
    title: "A pump shows a red alarm dot or is OFF when it should be running",
    symptoms: [
      "In Dashboard → Pump status, the Alarm column shows a red dot for a pump.",
      "In Pump status, Status shows OFF for a pump you expect to be running.",
    ],
    // Grouped causes: each group has a lead-in line and either a list or a table.
    causes: [
      {
        heading: "If the alarm dot is red:",
        items: [
          "The plant control panel has stopped the pump to protect it, for example after a motor overload. The panel stops equipment automatically when an alarm occurs.",
          "Feeding pump: blocked substrate line or hopper, or the pump ran without substrate.",
          "Digestate pump: thick digestate or a blocked outlet.",
          "S-Recycle pump: blocked recirculation line or heat exchanger. While it is stopped, the digester is neither mixed nor heated (see {G3}, substrate temperature).",
          "St – pump stirrer: settled solids in the storage tank.",
          "Chiller pumps: a fault in the chiller circuit.",
          "A wiring or signal fault shows an alarm that is not real.",
        ],
      },
      {
        heading:
          "If the pump is OFF and its alarm dot is green: many pumps are switched on and off automatically. Check this table first.",
        table: {
          columns: ["Pump", "Normally OFF when…", "Possible fault if…"],
          rows: [
            ["Slurry pump", "No new batch is being prepared. Batches are made every few days.", "It does not start during batch preparation."],
            ["St – pump stirrer", "Between its timed runs.", "It stays OFF longer than its normal interval."],
            [
              "Feeding pump",
              "The feed hopper is nearly empty, or the digester is full and the feed valve has closed to stop overfilling.",
              "The hopper has substrate, Biomass level is normal, and the pump is still OFF.",
            ],
            ["S-Recycle pump", "Between cycles, if your site runs it on a timer.", "Substrate temperature is falling while it is OFF."],
            [
              "Digestate pump",
              "Between timed runs. It also starts by itself when the digester level is very high.",
              "Biomass level is very high and the pump is still OFF.",
            ],
            [
              "Chiller pumps 1–3",
              "The cold room and cold tank are already cold enough. The chiller runs in cycles.",
              "The cold room is above its target and the pumps are OFF.",
            ],
          ],
        },
      },
      {
        heading: "Other causes for any pump:",
        items: [
          "its selector is set to manual or off at the control panel;",
          "the panel has stopped it after an alarm (the alarm dot is red; see the causes above);",
          "the running signal is not reaching the platform.",
        ],
      },
    ],
    steps: [
      { level: "you", text: "Check the alarm dot. Note the pump name, its Status (ON or OFF) and the time." },
      { level: "you", text: "Reload the page to confirm what is shown." },
      {
        level: "you",
        text: "If the dot is green and the pump is OFF: check the table above, and whether the pump is expected to run now: [operating schedule reference].",
      },
      {
        level: "you",
        text: "Check the related Dashboard reading: Biomass level for the feeding and digestate pumps; Substrate temperature for the S-Recycle pump.",
      },
      {
        level: "you",
        text: "If the dot is red, or the pump should be running, report it to the Plant Operator or Plant Manager on duty.",
      },
      {
        level: "site",
        text: "Check the pump and the control panel, following the plant procedure for that pump: [procedure reference].",
      },
      { level: "site", text: "Record what was found and what was done." },
      {
        level: "you",
        text: "If the pump is running on site but shows OFF, or the dot is red but the control panel shows no alarm, report a signal problem.",
      },
    ],
    doNot: [
      "Reset or silence an alarm before the cause is found.",
      "Bypass a protection, interlock or level switch to keep a pump running.",
      "Change a pump's control mode (manual or automatic) unless your procedure allows it.",
      "Drain, refill or bypass the water seals on the gas line.",
      "Open pipework, or put hands near moving parts, without isolating the pump as your procedure requires.",
      "Open the chiller or its burner. Call chiller service.",
    ],
    expected:
      "Either the stop is expected, or the cause is found and fixed on site. Within a few seconds the alarm dot turns green and the pump shows ON.",
    escalate: [
      "The alarm comes back after reset, the cause is not clear, or the pump will not restart on site: Plant Manager, then [equipment supplier contact].",
      "The alarm is on a chiller pump, or chiller pumps stay OFF while the cold room is warm: [chiller service contact].",
      "The Dashboard and the site disagree (a red dot but no alarm on the control panel, or a pump running on site but shown OFF): [technical support contact], with the pump name and a screenshot.",
    ],
    contact: null,
    sources: ["Pump causes and OFF table: D2.2 Appendix C (control loops), D2.3, D2.4"],
  },
  {
    id: "G4",
    card: "readings",
    status: "off-page", // card removed from the page 2 Dec 2026 (project decision); set back to "publish" to restore
    anchor: "sensor-fault",
    title: 'One sensor shows "--" or an impossible value',
    symptoms: [
      'One or two values show "--" while the others update normally.',
      "A value cannot be right: a negative level, a biomass level above 100 %, or a temperature that jumps by tens of degrees between readings.",
      "A value is stuck at the bottom of its range.",
      "The Dashboard value differs from the on-site gauge.",
    ],
    causes: [
      "Sensor fault or broken cable. Plant sensors send a signal that drops to its minimum if a wire breaks.",
      "The sensor is not set up on the gateway, or is set up under a different name.",
      "The on-site gauge needs calibration.",
    ],
    steps: [
      { level: "you", text: "Reload the page." },
      { level: "you", text: "Compare with the on-site gauge, if one exists." },
      {
        level: "you",
        text: "Note the reading name on the Dashboard and, if you can find it, its ID in Device Management (for example DEV-PI_06_3).",
      },
      { level: "you", text: "Treat the value as unreliable. Use on-site instruments until it is fixed." },
    ],
    expected: "This is not usually something a user can fix. The aim is a clear report.",
    escalate: [
      "It lasts more than 15 minutes. Contact [technical support contact] with the reading name, ID, value shown, on-site value and time. Do not open sensor housings or junction boxes unless that is your trained task.",
    ],
    contact: null,
    sources: ["Broken-wire cause: plant transmitters are 4–20 mA (D2.2 Appendix C)"],
  },
  {
    id: "G6",
    card: "platform",
    status: "off-page", // card removed from the page 2 Dec 2026 (project decision); set back to "publish" to restore
    anchor: "page-not-found",
    title: 'A page will not open or shows "This page does not exist"',
    symptoms: [
      '"404 – This page does not exist".',
      "The page stays blank or does not finish loading.",
      "The left menu is missing on a phone.",
    ],
    causes: [
      "Mistyped or old address or bookmark.",
      "Network problem.",
      "On small screens the menu is hidden by design.",
    ],
    steps: [
      { level: "you", text: "On a 404 page, click Back to Dashboard and use the menu." },
      { level: "you", text: "On a phone or narrow window, tap the menu icon (☰) at the top left." },
      { level: "you", text: "Reload the page. If it stays blank, check your network ({G1}, step 3)." },
      { level: "you", text: "Try another up-to-date browser (Chrome, Edge or Firefox)." },
    ],
    expected: "The page opens from the menu.",
    escalate: [
      "Pages stay blank in two browsers while your network works. Send the address and a screenshot to [technical support contact].",
    ],
    contact: null,
  },
  {
    id: "G7",
    card: "platform",
    status: "off-page", // card removed from the page 2 Dec 2026 (project decision); set back to "publish" to restore
    anchor: "preview-pages",
    title: "Numbers look wrong on a report, device or notification page, or changes are not saved",
    symptoms: [
      "Reports overview, Device Management, Notifications or Issue Status show values that do not match the plant.",
      'Logistics or Issue Status shows a "Preview mode" banner.',
      "A deleted device comes back after reload; a new device does not appear; Settings changes have no effect.",
    ],
    causes: [
      'These pages are previews and show example content. They are not yet connected to the plant. See Help → "Which pages show live data?"',
    ],
    steps: [
      { level: "you", text: "Use the Dashboard for live plant data." },
      { level: "you", text: "Do not act on values from preview pages." },
    ],
    expected: "You know which data to trust.",
    escalate: ["The Dashboard itself shows values that do not match the plant. Follow {G1} or {G4}."],
    contact: null,
    // Reviewer note: update this guide as each module goes live.
  },
  {
    id: "G8",
    card: "chilling",
    // On the page since 2 Dec 2026 by project decision, although the Google Doc tags it "Hold": Chilling Room
    // Management (Logistics) still shows sample data, and the 0–4 °C band is not confirmed (decision D2).
    // Shown without a draft label (project decision).
    // Reviewer note (doc): the deliverables give 4 °C or lower as the target and say freezing temperatures are
    // also needed, so a 0 °C lower limit cannot be assumed.
    status: "publish",
    anchor: "chilling-room-warm",
    title: "Chilling room is above its safe temperature",
    symptoms: ["Chilling room temperature is above 4 °C.", "Cooling status shows Fault or Offline."],
    causes: [
      "Door left open or opened often.",
      "A large load of warm produce has just been added.",
      "The chiller is in an OFF cycle and the cold tank has warmed up. It should restart by itself.",
      "Not enough biogas stored to run the chiller.",
      "Fan coil or chiller pump fault.",
    ],
    steps: [
      { level: "you", text: "Check the door is closed. Avoid loading more warm produce until the temperature recovers." },
      { level: "you", text: "On the Dashboard, check the Chiller card and Chiller pumps 1–3." },
      { level: "you", text: "Check Biogas pressure and Gas production on the Dashboard. If gas production is low, see {G5}." },
      { level: "site", text: "Check the fan coil is running, following the cold room procedure." },
    ],
    doNot: ["Open the chiller casing or its burner."],
    expected: "The temperature falls back to 4 °C or below within [recovery time].",
    escalate: [
      "The temperature stays high after the door is closed and the chiller is running: [chiller service contact].",
      "Produce has been above the limit for longer than [time limit]: follow the site's spoilage procedure.",
    ],
    contact: null,
    sources: [
      "D2.2 Part B; D2.3 Part B (thermostat, fan coil, cold tank, biogas tank, door openings); D2.2 §4 (risk of limited biogas for the chiller)",
    ],
  },
];

// Only guides cleared for publishing reach the page.
export const PUBLISHED_GUIDES = TROUBLESHOOTING_GUIDES.filter((g) => g.status === "publish");

// Title of every guide that may be referenced but is not on the page (off-page guides and guides not in this
// file). GuideText shows these in quotes as plain text.
export const OFF_PAGE_GUIDE_TITLES = {
  ...UNPUBLISHED_GUIDE_TITLES,
  ...Object.fromEntries(TROUBLESHOOTING_GUIDES.filter((g) => g.status !== "publish").map((g) => [g.id, g.title])),
};

// ---------------------------------------------------------------------------------------------
// Issue Status section.
// The content document tags this section Hold until issue tracking (Req 50) is connected. On
// 2 Dec 2026 the project chose to show it in preview mode: example rows (kept apart in
// src/components/troubleshooting/issueStatusSampleData.js) under a visible "Preview mode" banner.
// The Owner column stays hidden until user management (Req 5) exists.
// ---------------------------------------------------------------------------------------------

export const ISSUE_STATUS_TEXT = {
  previewNotice:
    "Preview mode: this table shows example issues for layout purposes. Issue tracking is not connected to the plant yet.",
  notConnected: "Issue tracking will be available in a later release.",
  empty: "No open issues.",
  columns: {
    alertId: "Alert ID",
    opened: "Opened",
    description: "Description",
    action: "Recommended Action",
    status: "Status",
  },
  seeGuide: "See guide",
  legend: [
    { status: "Pending", text: "reported, not yet looked at." },
    { status: "Investigating", text: "someone is working on it." },
    { status: "Resolved", text: "the cause has been fixed and readings are back to normal." },
  ],
};

// Issue types, each linked to the guide that explains it. Only types whose text has been cleared are in
// this file (No data from gateway → G1, Sensor fault → G4; G4 is off the page, so that row has no link).
// The others in the content document are kept out by project decision ("keep them as is", 2 Dec 2026):
// Low biogas pressure, Substrate temperature low, Digester level high, High chiller temperature (G3),
// Gas production falling (G5), Pump alarm and Pump stopped (G2, the merged pump guide).
export const ISSUE_TYPES = [
  {
    id: "no-data",
    status: "publish",
    description: "No data from gateway",
    action: "Reload; check network and gateway power.",
    guide: "G1",
  },
  {
    id: "sensor-fault",
    status: "publish",
    description: "Sensor fault",
    action: "Use site gauge; report sensor ID.",
    guide: "G4",
  },
];

// A type is shown when its own text is cleared. Its "See guide" link appears only when the guide is on the page
// (Sensor fault → G4 is off the page since 2 Dec 2026, so that row has no link).
export const PUBLISHED_ISSUE_TYPES = ISSUE_TYPES.filter((t) => t.status === "publish");
