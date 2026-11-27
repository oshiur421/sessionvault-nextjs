export type Session = {
  id: string;
  title: string;
  subject: string;
  category: "Class" | "Meeting";
  date: string;
  time: string;
  duration: string;
  durationMin: number;
  filename: string;
  language: string;
  tokens: number;
  summary: string;
  examHints: { time: string; text: string }[];
  notes: { heading: string; points: string[] }[];
  actions: string[];
};

export const SESSIONS: Session[] = [
  {
    id: "cis313-astar",
    title: "CIS313 — A* Search & Admissibility",
    subject: "CIS313",
    category: "Class",
    date: "2026-11-26",
    time: "10:30",
    duration: "1h 42m",
    durationMin: 102,
    filename: "2026-11-26_10-30_CIS313_AI.md",
    language: "Banglish",
    tokens: 2340,
    summary:
      "Sir covered A* search from the ground up: how the f(n) = g(n) + h(n) evaluation function works, why admissibility of the heuristic decides whether A* stays optimal, and where greedy best-first search fails. The class worked through a route-finding example on the board and compared A* with uniform-cost search and greedy search on the same graph.",
    examHints: [
      { time: "00:12:40", text: "Sir said 'exam-e asbe' — prove why A* is optimal when h(n) is admissible." },
      { time: "00:38:05", text: "Remember the difference between admissible and consistent heuristics — he repeated it twice." },
      { time: "01:05:22", text: "The Romania map example: be ready to run A* step by step and show the frontier." },
    ],
    notes: [
      {
        heading: "A* evaluation function",
        points: [
          "f(n) = g(n) + h(n) — g(n) is the cost so far, h(n) is the estimated cost to the goal.",
          "A* picks the node with the lowest f(n) from the frontier every time.",
          "Banglish note: sir bollo, g(n) ta holo already khoroch, h(n) ta holo andaz.",
        ],
      },
      {
        heading: "Admissibility and consistency",
        points: [
          "A heuristic is admissible if it never overestimates the true cost to the goal.",
          "A consistent heuristic also satisfies h(n) ≤ c(n, a, n′) + h(n′) for every action.",
          "Every consistent heuristic is admissible, but not every admissible heuristic is consistent.",
        ],
      },
      {
        heading: "A* vs greedy best-first search",
        points: [
          "Greedy uses only h(n), so it is fast but can take a bad path and is not optimal.",
          "Uniform-cost search uses only g(n) — optimal, but explores a lot.",
          "A* balances both, and stays optimal with an admissible heuristic.",
        ],
      },
    ],
    actions: [
      "Solve the Romania map A* trace by hand and compare with the class solution.",
      "Write the admissibility proof in your own words before the next class.",
      "Revise the greedy vs A* comparison table for the exam.",
    ],
  },
  {
    id: "cis321-mapreduce",
    title: "CIS321 — MapReduce & Spark Partitioning",
    subject: "CIS321",
    category: "Class",
    date: "2026-11-25",
    time: "14:00",
    duration: "1h 28m",
    durationMin: 88,
    filename: "2026-11-25_14-00_CIS321_MapReduce.md",
    language: "Banglish",
    tokens: 1760,
    summary:
      "The class walked through MapReduce end to end — map, shuffle, sort and reduce — then moved to Spark: RDDs, transformations vs actions, and why partitioning decides whether a job is fast or slow. Sir showed a word-count job and a skewed-key example where one reducer did almost all the work.",
    examHints: [
      { time: "00:09:15", text: "Sir said 'mone rakho' — shuffle is the most expensive phase of MapReduce." },
      { time: "00:47:30", text: "Likely exam question: why does data skew break partitioning, and how do you fix it?" },
      { time: "01:12:00", text: "Transformations are lazy, actions trigger execution — he asked this in the last quiz too." },
    ],
    notes: [
      {
        heading: "MapReduce phases",
        points: [
          "Map: input splits turn into key-value pairs.",
          "Shuffle and sort: pairs with the same key are grouped together and sent to one reducer.",
          "Reduce: each reducer aggregates its group into the final output.",
        ],
      },
      {
        heading: "Spark RDDs",
        points: [
          "Transformations (map, filter) are lazy — they only build the plan.",
          "Actions (collect, count, save) actually run the job.",
          "Sir bollo, lazy evaluation na thakle Spark eto fast hoto na.",
        ],
      },
      {
        heading: "Partitioning and skew",
        points: [
          "Good partitioning spreads keys evenly across workers.",
          "A hot key sends most data to one reducer — that worker becomes the bottleneck.",
          "Fixes discussed: salting the key, repartitioning, and using a combiner.",
        ],
      },
    ],
    actions: [
      "Re-run the word-count example and note the shuffle output size.",
      "Write three lines on how salting fixes a skewed key.",
      "Revise lazy vs eager execution before the lab.",
    ],
  },
  {
    id: "meeting-capture",
    title: "Mobile Capture & Offline Queue Sync",
    subject: "Meetings",
    category: "Meeting",
    date: "2026-11-24",
    time: "16:00",
    duration: "54m",
    durationMin: 54,
    filename: "2026-11-24_16-00_Meeting_Capture_Sync.md",
    language: "Banglish",
    tokens: 1240,
    summary:
      "Team meeting on the mobile capture flow: recording must keep working when the phone goes offline, and the upload queue must sync in order once the network returns. Decisions: local-first storage, a retry queue with backoff, and no recording may be dropped silently — every failed upload shows in the queue.",
    examHints: [
      { time: "00:18:20", text: "Decision: offline recordings are never deleted until the sync confirms success." },
      { time: "00:35:10", text: "Retry backoff agreed — 1 min, 5 min, then 15 min between attempts." },
    ],
    notes: [
      {
        heading: "Decisions made",
        points: [
          "Local-first: every recording is saved on the phone before anything uploads.",
          "Sync queue retries with backoff — 1 min, 5 min, then 15 min.",
          "A failed upload stays visible in the queue; nothing is dropped silently.",
        ],
      },
      {
        heading: "Open questions",
        points: [
          "How large can the offline queue grow before the phone warns the user?",
          "Should sync prefer Wi-Fi only, or also use mobile data for small files?",
        ],
      },
    ],
    actions: [
      "Rahim to confirm the queue size limit with the team by Thursday.",
      "Draft the Wi-Fi-only vs mobile-data setting for the next meeting.",
    ],
  },
  {
    id: "cis313-minimax",
    title: "CIS313 — Minimax & Alpha-Beta Pruning",
    subject: "CIS313",
    category: "Class",
    date: "2026-11-23",
    time: "10:30",
    duration: "1h 35m",
    durationMin: 95,
    filename: "2026-11-23_10-30_CIS313_Minimax.md",
    language: "Banglish",
    tokens: 980,
    summary:
      "Sir taught minimax for two-player games, then alpha-beta pruning: how the alpha and beta bounds cut branches that can never change the result, and why move ordering decides how much pruning you actually get. The class traced a small game tree on the board and counted the nodes pruned.",
    examHints: [
      { time: "00:21:45", text: "Sir said 'exam-e asbe' — trace alpha-beta on a given tree and count pruned nodes." },
      { time: "00:55:30", text: "Best case pruning happens with perfect move ordering — remember the O(b^(d/2)) result." },
    ],
    notes: [
      {
        heading: "Minimax",
        points: [
          "MAX tries to maximise the score, MIN tries to minimise it, alternating levels.",
          "The value of a node is the best value its player can force from that position.",
        ],
      },
      {
        heading: "Alpha-beta pruning",
        points: [
          "Alpha is the best value MAX can guarantee so far; beta is the best value MIN can guarantee.",
          "When beta ≤ alpha, the branch is cut — it cannot change the result.",
          "Sir bollo, ordering bhalo hole pruned node onek beshi hoy.",
        ],
      },
    ],
    actions: [
      "Trace the board game tree again and mark every pruned branch.",
      "Memorise the best-case and worst-case node counts for alpha-beta.",
    ],
  },
];

export function buildRaw(s: Session): string {
  const lines: string[] = [
    "---",
    `date: ${s.date}`,
    `time: ${s.time}`,
    `category: ${s.category}`,
    `subject: ${s.subject}`,
    `duration: ${s.duration}`,
    `language: ${s.language}`,
    "---",
    "",
    `# ${s.title}`,
    "",
    "## Summary",
    "",
    s.summary,
    "",
    "## Exam hints and key takeaways",
    "",
    ...s.examHints.map((h) => `- [${h.time}] ${h.text}`),
    "",
    "## Structured notes",
    "",
    ...s.notes.flatMap((n) => [
      `### ${n.heading}`,
      "",
      ...n.points.map((p) => `- ${p}`),
      "",
    ]),
    "## Action items",
    "",
    ...s.actions.map((a) => `- [ ] ${a}`),
    "",
  ];
  return lines.join("\n");
}
