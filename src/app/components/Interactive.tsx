"use client";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { scorers, scoringSource, timelines, quizzes } from "../data/europe";
const field =
  "min-w-0 max-w-full rounded-lg border border-border bg-background p-3 text-base";
const action =
  "rounded-full bg-[#10523d] px-5 py-3 text-sm font-bold text-white disabled:opacity-40";
const title =
  "font-newsreader text-4xl sm:text-5xl font-bold leading-tight my-6";
const paths = {
  timelines: "Timelines",
  compare: "Player comparisons",
  quizzes: "Quizzes",
};
function Source({ url }: { url: string }) {
  return (
    <p className="mt-8 text-sm text-muted-foreground">
      Figures and match records from{" "}
      <a href={url} className="underline">
        UEFA ↗
      </a>
    </p>
  );
}
export function CopyResult({ text, path }: { text: string; path: string }) {
  const [message, set] = useState("");
  const share = text + " " + "https://www.thetouchlinedribble.in" + path;
  return (
    <div className="my-4">
      <button
        className="font-bold underline underline-offset-4"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(share);
            set("Copied");
          } catch {
            set(share);
          }
        }}
      >
        Copy to share
      </button>
      <span className="ml-3 break-all text-sm" role="status">
        {message}
      </span>
    </div>
  );
}
function Timeline() {
  const [story, setStory] = useState(0),
    [index, setIndex] = useState(0);
  const current = timelines[story],
    [date, heading, body] = current.events[index];
  return (
    <>
      <div className="flex gap-2 flex-wrap">
        {timelines.map((t, i) => (
          <button
            className={i === story ? action : field}
            aria-pressed={story === i}
            key={t.label}
            onClick={() => {
              setStory(i);
              setIndex(0);
            }}
          >
            {t.label}
          </button>
        ))}
      </div>
      <h1 className={title}>{current.title}</h1>
      <div className="flex flex-wrap gap-3 border-b border-border">
        {current.events.map(([year], i) => (
          <button
            key={year}
            className={
              "py-3 px-1 font-bold " +
              (index === i ? "border-b-4 border-green-600" : "")
            }
            aria-pressed={index === i}
            onClick={() => setIndex(i)}
          >
            {year}
          </button>
        ))}
      </div>
      <article
        aria-live="polite"
        className="bg-[#082e25] text-white p-7 sm:p-12 rounded-xl my-5"
      >
        <div className="font-headline text-7xl sm:text-9xl text-[#c4f877]">
          {date}
        </div>
        <h2 className="text-3xl font-newsreader my-5">{heading}</h2>
        <p className="text-lg leading-relaxed max-w-xl">{body}</p>
      </article>
      <div className="flex items-center justify-between">
        <button
          className={action}
          disabled={!index}
          onClick={() => setIndex(index - 1)}
        >
          Previous
        </button>
        {index + 1} / {current.events.length}
        <button
          className={action}
          disabled={index === current.events.length - 1}
          onClick={() => setIndex(index + 1)}
        >
          Next
        </button>
      </div>
      <Source url={current.source} />
    </>
  );
}
function Compare() {
  const names = Object.keys(scorers);
  const [a, setA] = useState(names[0]),
    [b, setB] = useState(names[1]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [png, setPng] = useState("");
  const first = scorers[a],
    second = scorers[b];
  const gap = first[4] - second[4],
    last = first[4] - first[0],
    other = second[4] - second[0];
  const summary =
    gap === 0
      ? a + " and " + b + " both reached 50 in " + first[4] + " games."
      : (gap > 0 ? b : a) +
        " reached 50 in " +
        Math.abs(gap) +
        " fewer " +
        (Math.abs(gap) === 1 ? "game." : "games.");
  useEffect(() => {
    const el = canvas.current!,
      c = el.getContext("2d")!;
    c.fillStyle = "#082e25";
    c.fillRect(0, 0, 1080, 1350);
    function line(t: string, y: number, size: number, color = "#fff9eb") {
      c.fillStyle = color;
      c.font = "bold " + size + "px Georgia";
      c.fillText(t, 72, y, 936);
    }
    line("THE TOUCHLINE DRIBBLE", 106, 34);
    line("The race to 50", 259, 105, "#c4f877");
    line("Champions League appearances to reach each mark", 341, 36);
    line(a + "    /    " + b, 453, 49);
    first.forEach((v, i) => {
      line((i + 1) * 10 + " goals", 565 + i * 111, 39);
      c.fillStyle = "#c4f877";
      c.font = "bold 47px Georgia";
      c.fillText(v + "     /     " + second[i], 510, 565 + i * 111);
      c.fillStyle = "#fff9eb";
      c.fillRect(70, 580 + i * 111, v * 9, 9);
      c.fillStyle = "#c4f877";
      c.fillRect(70, 595 + i * 111, second[i] * 9, 9);
    });
    line(summary, 1150, 40);
    line("Source UEFA     ·     @thetouchlinedribble", 1270, 33);
    let active = true,
      url = "";
    setPng("");
    el.toBlob((blob) => {
      if (active && blob) {
        url = URL.createObjectURL(blob);
        setPng(url);
      }
    });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [a, b, first, second, summary]);
  return (
    <>
      <h1 className={title}>The race to 50</h1>
      <p className="mb-6">
        How many Champions League games did each player need to score 50 goals?
        Pick two to see where the gap opened up.
      </p>
      <div className="grid sm:grid-cols-2 gap-3">
        {[a, b].map((v, i) => (
          <select
            key={i}
            className={field}
            aria-label={"Player " + (i + 1)}
            value={v}
            onChange={(e) => (i ? setB : setA)(e.target.value)}
          >
            {names.map((n) => (
              <option key={n} disabled={n === (i ? a : b)}>
                {n}
              </option>
            ))}
          </select>
        ))}
      </div>
      <div aria-live="polite">
        <h2 className="font-newsreader text-3xl my-6">{summary}</h2>
        <p>
          Now take out the start. From goal ten to goal fifty, {a} needed
          another {last} appearances and {b} needed {other}. A substitute
          appearance counts the same as a full match here.
        </p>
      </div>
      <div className="mt-7 grid grid-cols-[1fr_66px_1fr] items-center gap-y-5 gap-x-3 text-center">
        <strong>{a}</strong>
        <small>Goals</small>
        <strong>{b}</strong>
        {first.map((v, i) => (
          <div key={i} className="contents">
            <div className="text-right">
              {v}
              <div
                className="h-2 bg-emerald-600 ml-auto"
                style={{ width: v + "%" }}
              />
            </div>
            <b>{(i + 1) * 10}</b>
            <div className="text-left">
              {second[i]}
              <div
                className="h-2 bg-amber-500"
                style={{ width: second[i] + "%" }}
              />
            </div>
          </div>
        ))}
      </div>
      <p className="text-sm my-6">Shorter bars mean fewer appearances.</p>
      <canvas hidden ref={canvas} width="1080" height="1350" />
      {png && (
        <a download="touchline-comparison.png" href={png} className={action}>
          Download comparison PNG
        </a>
      )}
      <Source url={scoringSource} />
    </>
  );
}
function Quiz() {
  const [pack, setPack] = useState(0),
    [answers, setAnswers] = useState<number[]>([]),
    [index, setIndex] = useState(0);
  const { questions, label, source } = quizzes[pack],
    q = questions[index],
    picked = answers[index],
    score = answers.filter((v, i) => v === questions[i][2]).length;
  useEffect(() => {
    if (new URLSearchParams(location.search).get("round") === "1") setPack(1);
  }, []);
  function reset(n: number) {
    setPack(n);
    setIndex(0);
    setAnswers([]);
  }
  return (
    <>
      <h1 className={title}>Five questions before kick-off</h1>
      <div className="flex flex-wrap gap-2">
        {quizzes.map((p, i) => (
          <button
            key={p.label}
            className={i === pack ? action : field}
            aria-pressed={i === pack}
            onClick={() => reset(i)}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="my-8 border-y border-border py-7" aria-live="polite">
        {q ? (
          <>
            <p>
              Question {index + 1} of {questions.length} · {score} correct
            </p>
            <h2 className="font-newsreader text-3xl my-5">{q[0]}</h2>
            {q[1].map((choice, i) => (
              <button
                disabled={picked !== undefined}
                key={choice}
                onClick={() => setAnswers([...answers, i])}
                className={
                  field +
                  " w-full text-left mb-2 " +
                  (picked !== undefined && i === q[2]
                    ? "font-bold ring-2 ring-emerald-600"
                    : "")
                }
              >
                {choice}
                {picked === i ? " · Your pick" : ""}
              </button>
            ))}
            {picked !== undefined && (
              <>
                <p className="my-5">
                  {picked === q[2]
                    ? "Correct. "
                    : "The answer is " + q[1][q[2]] + ". "}
                  {q[3]}
                </p>
                <button className={action} onClick={() => setIndex(index + 1)}>
                  {index === 4 ? "See score" : "Next question"}
                </button>
              </>
            )}
          </>
        ) : (
          <>
            <h2 className="text-6xl font-headline">
              {score} / {questions.length}
            </h2>
            <CopyResult
              text={label + " — I scored " + score + "/5. Can you beat me?"}
              path={"/quizzes?round=" + pack}
            />
            <button className={action} onClick={() => reset(pack)}>
              Play again
            </button>
          </>
        )}
      </div>
      <Source url={source} />
    </>
  );
}
export default function Interactive({ page }: { page: keyof typeof paths }) {
  return (
    <main className="max-w-3xl mx-auto px-5 py-12">
      <nav className="flex flex-wrap gap-5 pb-5 mb-7 border-b border-border text-sm font-bold">
        {Object.entries(paths).map(([p, name]) => (
          <Link
            key={p}
            href={"/" + p}
            aria-current={p === page ? "page" : undefined}
            className={p === page ? "underline underline-offset-4" : ""}
          >
            {name}
          </Link>
        ))}
      </nav>
      {page === "compare" ? (
        <Compare />
      ) : page === "timelines" ? (
        <Timeline />
      ) : (
        <Quiz />
      )}
    </main>
  );
}
