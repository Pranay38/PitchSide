"use client";
import { useState } from "react";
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
