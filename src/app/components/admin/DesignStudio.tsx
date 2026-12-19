import { useState, useRef, useEffect } from "react";
import { sizes, layouts, type Brief } from "../../lib/desk";
import s from "./Desk.module.css";

export function paint(
  canvas: HTMLCanvasElement,
  b: Brief,
  image: HTMLImageElement | null,
  focus: number,
) {
  const d = b.design,
    [w, h] = sizes[d.format],
    wide = w > h,
    story = h > 1600;
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d")!;
  const ink = d.paper ? "#123c2d" : "#fff9ec",
    accent = d.paper ? "#ba4529" : "#b9ed74",
    margin = 72;
  const top = story ? 205 : 65,
    bottom = story ? h - 246 : h - 70;
  c.fillStyle = d.paper ? "#f6efdb" : "#0c382b";
  c.fillRect(0, 0, w, h);
  c.textBaseline = "top";
  function text(
    value: string,
    x: number,
    y: number,
    size: number,
    color = ink,
    font = "bold Arial",
    max = w - margin * 2,
  ) {
    c.fillStyle = color;
    c.font = font.replace(" ", " " + size + "px ");
    c.fillText(value, x, y, max);
  }
  function rule(y: number) {
    c.fillStyle = ink;
    c.fillRect(margin, y, w - 2 * margin, 3);
  }
  text("The Touchline Dribble", margin, top, 48, ink, "bold Georgia");
  c.textAlign = "right";
  text("TTD   /   FOOTBALL", w - margin, top + 14, 22);
  c.textAlign = "left";
  rule(top + 69);
  rule(bottom - 47);
  text("@thetouchlinedribble", margin, bottom - 20, 26);
  c.textAlign = "right";
  text("thetouchlinedribble.in", w - margin, bottom - 20, 26);
  c.textAlign = "left";
  let y = top + 106,
    x = margin,
    width = w - margin * 2;
  const end = bottom - 79;
  if (image) {
    const iw = wide ? 585 : width,
      ih = wide ? end - y : story ? 530 : 396;
    const scale = Math.max(iw / image.width, ih / image.height);
    c.drawImage(
      image,
      ((image.width - iw / scale) * focus) / 100,
      ((image.height - ih / scale) * focus) / 100,
      iw / scale,
      ih / scale,
      x,
      y,
      iw,
      ih,
    );
    if (wide) {
      x += iw + 50;
      width -= iw + 50;
    } else y += ih + 34;
  }
  text(b.series.toUpperCase(), x, y, 28, accent);
  y += 58;
  if (d.layout === "The number") {
    const n = wide || image ? 134 : 215;
    text(d.number || "—", x, y, n, accent, "bold Arial", width);
    y += n + 14;
  }
  const headline = d.headline.trim() || b.title.trim();
  const quote = d.layout === "Pull quote";
  function wrap(value: string, size: number, font: string) {
    c.font = font.replace(" ", " " + size + "px ");
    let line = "";
    const lines: string[] = [];
    for (const word of value.trim().split(/\s+/)) {
      if (!word) continue;
      const next = line ? line + " " + word : word;
      if (line && c.measureText(next).width > width) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    if (line) lines.push(line);
    return lines;
  }
  const font = quote ? "italic Georgia" : "bold Georgia";
  const cap = wrap(d.caption, 34, "normal Arial");
  const space =
    end - y - (cap.length ? cap.length * 42 + 24 : 0) - (d.credit ? 46 : 0);
  let size = wide ? 102 : 128,
    lines: string[] = [];
  for (; size >= 40; size -= 2) {
    lines = wrap(
      quote && headline ? "“" + headline + "”" : headline,
      size,
      font,
    );
    if (
      lines.length * size * 1.09 <= space &&
      lines.every((l) => c.measureText(l).width <= width)
    )
      break;
  }
  if (
    size < 40 ||
    cap.some((l) => {
      c.font = "34px Arial";
      return c.measureText(l).width > width;
    })
  )
    return "Shorten the copy or remove the photo to fit this format.";
  y += Math.max(0, (space - lines.length * size * 1.09) / 2);
  for (const line of lines) {
    text(line, x, y, size, ink, font, width);
    y += size * 1.09;
  }
  y = end - (d.credit ? 46 : 0) - cap.length * 42;
  for (const line of cap) {
    text(line, x, y, 34, ink, "normal Arial", width);
    y += 42;
  }
  if (d.credit) text(d.credit, x, end - 26, 23, accent, "bold Arial", width);
  if (!headline) return "Add a headline to export.";
  if (d.layout === "The number" && !d.number.trim())
    return "Add a number to export.";
  return "";
}

export function DesignStudio({
  brief,
  update,
}: {
  brief: Brief;
  update: (b: Partial<Brief>) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [photo, setPhoto] = useState<File | null>(null),
    [image, setImage] = useState<HTMLImageElement | null>(null),
    [focus, setFocus] = useState(50);
  const [error, setError] = useState(""),
    [broken, setBroken] = useState(false);
  const d = brief.design,
    change = (v: Partial<typeof d>) => update({ design: { ...d, ...v } });
  useEffect(() => {
    setBroken(false);
    setImage(null);
    if (!photo) return;
    const url = URL.createObjectURL(photo),
      img = new Image();
    img.onload = () => setImage(img);
    img.onerror = () => setBroken(true);
    img.src = url;
    return () => {
      img.onload = img.onerror = null;
      URL.revokeObjectURL(url);
    };
  }, [photo]);
  const pngBlob = useRef<Blob | null>(null);
  const [notice, setNotice] = useState("");
  const [png, setPng] = useState("");
  const file =
    brief.series.replace(/[^a-z0-9]+/gi, "-").replace(/-$/, "") +
    "-" +
    sizes[d.format].join("x") +
    ".png";
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    setNotice("");
    setPng("");
    const reason = paint(el, brief, image, focus);
    setError(reason);
    if (reason || (photo && !image)) return;
    let cancelled = false,
      url = "";
    const timer = setTimeout(() => {
      try {
        el.toBlob((blob) => {
          if (cancelled) return;
          if (!blob) {
            setError("Could not create PNG. Try a smaller image.");
            return;
          }
          pngBlob.current = blob;
          url = URL.createObjectURL(blob);
          setPng(url);
        }, "image/png");
      } catch {
        setError("Could not export this photo. Try a different image.");
      }
    }, 100);
    return () => {
      clearTimeout(timer);
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [brief, image, focus, photo]);
  return (
    <div className={s.grid}>
      <div className={s.stack}>
        <label>
          Layout
          <select
            value={d.layout}
            onChange={(e) =>
              change({ layout: e.target.value as typeof d.layout })
            }
          >
            {layouts.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          Canvas
          <select
            value={d.format}
            onChange={(e) =>
              change({ format: e.target.value as typeof d.format })
            }
          >
            {(Object.keys(sizes) as Array<keyof typeof sizes>).map((v) => (
              <option key={v} value={v}>
                {v} · {sizes[v].join(" × ")}
              </option>
            ))}
          </select>
        </label>
        {d.layout === "The number" && (
          <label>
            Figure
            <input
              maxLength={14}
              value={d.number}
              onChange={(e) => change({ number: e.target.value })}
            />
          </label>
        )}
        <label>
          {d.layout === "Pull quote" ? "Quote" : "Headline"}
          <textarea
            maxLength={240}
            placeholder={brief.title || "Your words"}
            value={d.headline}
            onChange={(e) => change({ headline: e.target.value })}
          />
        </label>
        <label>
          Context
          <textarea
            maxLength={240}
            value={d.caption}
            onChange={(e) => change({ caption: e.target.value })}
          />
        </label>
        <label>
          Credit or source
          <input
            maxLength={96}
            value={d.credit}
            onChange={(e) => change({ credit: e.target.value })}
          />
        </label>
        <label>
          Palette
          <select
            value={d.paper ? "Paper" : "Pitch"}
            onChange={(e) => change({ paper: e.target.value === "Paper" })}
          >
            <option>Pitch</option>
            <option>Paper</option>
          </select>
        </label>
        <label>
          Your photo
          <input
            type="file"
            key={photo ? "picked" : "empty"}
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setPhoto(e.target.files?.[0] || null)}
          />
        </label>
        {photo && (
          <>
            <label>
              Crop position
              <input
                type="range"
                value={focus}
                onChange={(e) => setFocus(+e.target.value)}
              />
            </label>
            <button onClick={() => setPhoto(null)}>Remove photo</button>
          </>
        )}
        <small>
          Use a photo you have rights to. It stays on this device for this
          preview only. Saved designs keep the copy and layout.
        </small>
      </div>
      <div className={s.preview}>
        <canvas ref={canvas} aria-label="Graphic preview" />
        {(error || broken) && (
          <p role="alert">
            {broken ? "Couldn’t open that image. Try a JPEG or PNG." : error}
          </p>
        )}
        {png && !broken && !error ? (
          <>
            <a className={s.download} href={png} download={file}>
              Download PNG
            </a>
            <button
              type="button"
              onClick={async () => {
                try {
                  const blob = pngBlob.current!;
                  await navigator.clipboard.write([
                    new ClipboardItem({ "image/png": blob }),
                  ]);
                  setNotice("Image copied");
                } catch {
                  setNotice(
                    "Clipboard blocked. Use the full-size PNG to save your image.",
                  );
                }
              }}
            >
              Copy image
            </button>
            <small role="status">{notice}</small>
            <a href={png} target="_blank" rel="noreferrer">
              Open full-size PNG
            </a>
          </>
        ) : (
          <button className={s.primary} disabled>
            Download PNG
          </button>
        )}
      </div>
    </div>
  );
}
