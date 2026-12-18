import { z } from "zod";
export const seriesNames = [
  "The Verdict",
  "I Was Wrong",
  "The Case Against",
  "Before You Blame Him",
  "Football Amnesia",
  "The Receipts",
  "One Stat, Two Stories",
  "Where Did It Go Wrong?",
] as const;
export const sizes = {
  "Instagram portrait": [1080, 1350],
  "Instagram story": [1080, 1920],
  "X landscape": [1600, 900],
} as const;
export const stages = [
  "Idea",
  "Research",
  "Writing",
  "Ready",
  "Published",
  "Archived",
] as const;
export const channels = ["Website", "Instagram", "X", "Newsletter"] as const;
export const layouts = ["Front page", "Pull quote", "The number"] as const;
export const safeLink = (v: string) => {
  try {
    const u = new URL(v);
    return /^https?:$/.test(u.protocol) && !u.username && !u.password;
  } catch {
    return false;
  }
};
export const briefSchema = z.object({
  id: z.uuid(),
  version: z.number().int().min(0),
  title: z.string().trim().min(1).max(240),
  stage: z.enum(stages),
  series: z.enum(seriesNames),
  postId: z.string().max(200),
  angle: z.string().max(4000),
  notes: z.string().max(12000),
  sources: z
    .string()
    .max(6000)
    .refine((v) => v.split("\n").every((s) => !s.trim() || safeLink(s.trim()))),
  dates: z
    .object({
      Website: z.string(),
      Instagram: z.string(),
      X: z.string(),
      Newsletter: z.string(),
    })
    .refine((d) =>
      Object.values(d).every((v) => !v || z.iso.date().safeParse(v).success),
    ),
  design: z.object({
    headline: z.string().max(240),
    caption: z.string().max(240),
    number: z.string().max(14),
    credit: z.string().max(96),
    layout: z.enum(layouts),
    format: z.enum(["Instagram portrait", "Instagram story", "X landscape"]),
    paper: z.boolean(),
  }),
});
export type Brief = z.infer<typeof briefSchema>;
export function newBrief(title = "", sources = "", postId = ""): Brief {
  return {
    id: crypto.randomUUID(),
    version: 0,
    title,
    stage: "Idea",
    series: "The Verdict",
    postId,
    angle: "",
    notes: "",
    sources,
    dates: { Website: "", Instagram: "", X: "", Newsletter: "" },
    design: {
      headline: "",
      caption: "",
      credit: "",
      number: "",
      layout: "Front page",
      format: "Instagram portrait",
      paper: false,
    },
  };
}
export function agenda(items: Brief[]) {
  return items
    .filter((b) => b.stage !== "Archived")
    .flatMap((b) =>
      channels
        .filter((c) => b.dates[c])
        .map((channel) => ({ brief: b, channel, date: b.dates[channel] })),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function draftId(briefId: string) {
  return "desk-" + briefId;
}
