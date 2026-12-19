"use client";
import { useState, useEffect } from "react";
import {
  question,
  record,
  pairs,
  utcDay,
  type Result,
} from "../lib/challenges";
import { scorers, scoringSource } from "../data/europe";
import { CopyResult } from "./CopyResult";
const panel = "rounded-xl bg-[#07392e] text-[#fff9eb] p-6 sm:p-10 my-5";
const head = "font-newsreader font-bold text-4xl sm:text-5xl my-6";
const button =
  "scroll-m-32 rounded-full px-5 py-3 border border-current font-bold hover:underline";
const key = "ttd-daily-v1";
function read(): Result | null {
  const r = JSON.parse(localStorage.getItem(key) || "null");
  return r &&
    Number.isInteger(r.day) &&
    r.day <= utcDay() &&
    Number.isInteger(r.choice) &&
    r.choice >= 0 &&
    r.choice < 3 &&
    Number.isInteger(r.streak) &&
    r.streak > 0
    ? r
    : null;
}
export function Daily() {
  const [day, date] = useState<number | null>(null),
    [last, set] = useState<Result | null>(null),
    [offline, warn] = useState(false);
  useEffect(() => {
    const load = () => {
      date(utcDay());
      try {
        set(read());
      } catch {
        warn(true);
      }
    };
    load();
    const timer = setInterval(() => date(utcDay()), 15000);
    window.addEventListener("storage", load);
    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", load);
    };
  }, []);
  if (day === null) return <p>Loading today’s question…</p>;
  const q = question(day),
    done = last?.day === day,
    win = last?.choice === q.correct,
    stamp = new Date(day * 86400000).toISOString().slice(0, 10);
  function answer(i: number) {
    const now = utcDay();
    if (day !== now) {
      date(now);
      return;
    }
    let next = record(last, now, i);
    try {
      next = record(read(), now, i);
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      warn(true);
    }
    set(next);
  }
  return (
    <>
      <p className="font-bold uppercase tracking-widest text-xs">
        {stamp} · Champions League
      </p>
      <h1 className={head}>The daily challenge</h1>
      <div className={panel}>
        <h2 className="font-newsreader text-3xl mb-6">{q.prompt}</h2>
        <div className="flex flex-wrap gap-3">
          {q.answers.map((v, i) => (
            <button
              className={
                button +
                (done && i === q.correct ? " bg-[#d4fc69] text-black" : "")
              }
              key={v}
              disabled={done}
              onClick={() => answer(i)}
            >
              {v}
              {done && last.choice === i ? " · Your pick" : ""}
            </button>
          ))}
        </div>
        {done && (
          <p className="mt-6" role="status">
            <b>{win ? "Correct." : "Answer · " + q.answers[q.correct] + "."}</b>{" "}
            {q.reason}{" "}
            <a className="underline" href={q.source}>
              UEFA ↗
            </a>
          </p>
        )}
      </div>
      <p>
        {last && last.day >= day - 1 ? last.streak : 0} consecutive days played
        · Resets at midnight UTC
      </p>
      {offline && (
        <p>Storage unavailable. Your streak may only last this session.</p>
      )}
      {done && (
        <CopyResult
          text={
            "Touchline Daily · " +
            stamp +
            " · " +
            (win ? "1/1" : "0/1") +
            " · " +
            last.streak +
            " days played. Your turn."
          }
          path="/daily"
        />
      )}
    </>
  );
}
function saveCard(round: number, pick: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = "#07392e";
  ctx.fillRect(0, 0, 1080, 1350);
  function line(t: string, y: number, size: number, c = "#fff9eb") {
    if (!ctx) return;
    ctx.font = "bold " + size + "px Georgia";
    ctx.fillStyle = c;
    ctx.fillText(t, 65, y, 950);
  }
  line("THE TOUCHLINE DRIBBLE    /    BLIND PICK " + (round + 1), 110, 31);
  line("I picked " + pairs[round][pick], 300, 76, "#d4fc69");
  line("Champions League appearances to reach each mark", 420, 36);
  pairs[round].forEach((name, i) => {
    line(name, 570 + i * 300, 55);
    scorers[name].forEach((n, j) => {
      line((j + 1) * 10 + " goals", 650 + i * 300, 29);
      ctx.translate(190, 0);
    });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    scorers[name].forEach((n, j) => {
      line(String(n), 735 + i * 300, 62, "#d4fc69");
      ctx.translate(190, 0);
    });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  });
  line("UEFA   /   thetouchlinedribble.in/blind?pair=" + (round + 1), 1240, 34);
  const link = document.createElement("a");
  link.download = "touchline-pick-" + (round + 1) + ".png";
  link.href = canvas.toDataURL("image/png");
  link.click();
}
export function Blind() {
  const [round, set] = useState<number | null>(null),
    [pick, vote] = useState<number | null>(null);
  useEffect(() => {
    function init() {
      const id = Number(new URLSearchParams(location.search).get("pair"));
      set(Number.isInteger(id) && id >= 1 && id <= pairs.length ? id - 1 : 0);
      vote(null);
    }
    init();
    window.addEventListener("popstate", init);
    return () => window.removeEventListener("popstate", init);
  }, []);
  if (round === null) return <p>Drawing the pair…</p>;
  const pair = pairs[round],
    a = scorers[pair[0]],
    b = scorers[pair[1]];
  return (
    <>
      <p className="text-xs tracking-widest font-bold">
        BLIND PICK · {round + 1} / {pairs.length}
      </p>
      <h1 className={head}>Who leads your line?</h1>
      <p>
        Champions League appearances needed to reach each goal tally. Lower is
        quicker. Pick a player to reveal both names.
      </p>
      <div className={panel}>
        <table className="w-full text-center tabular-nums">
          <thead>
            <tr>
              <th>Goals</th>
              {pair.map((_, i) => (
                <th key={i}>Player {"AB"[i]}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {a.map((x, i) => (
              <tr key={i} className="border-t border-white/20">
                <th>{(i + 1) * 10}</th>
                {[x, b[i]].map((v, j) => (
                  <td
                    key={j}
                    className={
                      "py-3 text-2xl font-bold " +
                      (v < Math.max(x, b[i]) ? "text-[#d4fc69]" : "")
                    }
                  >
                    {v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-6 flex flex-wrap gap-3">
          {pair.map((name, i) =>
            pick === null ? (
              <button className={button} key={i} onClick={() => vote(i)}>
                Pick {"AB"[i]}
              </button>
            ) : (
              <p
                key={name}
                className={pick === i ? "font-bold text-[#d4fc69]" : ""}
              >
                {"AB"[i]} · {name}
                {pick === i ? " — your pick" : ""}
              </p>
            ),
          )}
        </div>
      </div>
      {pick !== null && (
        <div aria-live="polite">
          <p>
            From goal 10 to goal 50, {pair[0]} needed another {a[4] - a[0]}{" "}
            appearances and {pair[1]} needed {b[4] - b[0]}.{" "}
            <a href={scoringSource} className="underline">
              UEFA ↗
            </a>
          </p>
          <CopyResult
            path={"/blind?pair=" + (round + 1)}
            text={
              "I picked " + "AB"[pick] + " blind. Which striker would you take?"
            }
          />
          <button className={button} onClick={() => saveCard(round, pick)}>
            Download my pick PNG
          </button>
        </div>
      )}
      <button
        className="my-6 font-bold underline scroll-m-32"
        onClick={() => {
          const next = (round + 1) % pairs.length;
          history.pushState(null, "", "?pair=" + (next + 1));
          set(next);
          vote(null);
        }}
      >
        Next pair →
      </button>
    </>
  );
}
