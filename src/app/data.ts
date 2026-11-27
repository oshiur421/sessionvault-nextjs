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

export const SESSIONS: Session[] = [];
// No sample/demo sessions — Sessions start empty. Only real recordings
// saved with Stop are added, in page.tsx.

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
