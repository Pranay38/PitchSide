import { scorers, quizzes, scoringSource } from "../data/europe";
const names = Object.keys(scorers);
export const pairs = names.flatMap((a, i) =>
  names.slice(i + 1).map((b) => [a, b]),
);
export const dayMs = 86400000;
export const utcDay = () => Math.floor(Date.now() / dayMs);
export type Result = { day: number; choice: number; streak: number };
export function record(
  previous: Result | null,
  day: number,
  choice: number,
): Result {
  if (previous && previous.day >= day) return previous;
  return {
    day,
    choice,
    streak: previous?.day === day - 1 ? previous.streak + 1 : 1,
  };
}
export function question(day: number) {
  const mixed: {
    prompt: string;
    answers: string[];
    correct: number;
    reason: string;
    source: string;
  }[] = quizzes.flatMap((q) =>
    q.questions.map(([prompt, answers, correct, reason]) => ({
      prompt,
      answers: [...answers] as string[],
      correct,
      reason,
      source: q.source,
    })),
  );
  for (let i = 0; i < names.length * 5; i++) {
    const name = names[i % names.length],
      at = Math.floor(i / names.length),
      games = scorers[name][at];
    const correct = (i * 7 + 1) % 3,
      answers = [games - 3, games + 2, games + 5].map(String);
    answers[correct] = String(games);
    mixed.push({
      prompt:
        "How many Champions League appearances did " +
        name +
        " need to reach " +
        (at + 1) * 10 +
        " goals?",
      answers,
      correct,
      reason:
        name +
        " reached " +
        (at + 1) * 10 +
        " in game " +
        games +
        ". Qualifiers excluded.",
      source: scoringSource,
    });
  }
  return mixed[(day * 17) % mixed.length];
}
