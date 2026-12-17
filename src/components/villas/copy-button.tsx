"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyButton({
  text,
  label = "Copy link",
}: {
  text: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be blocked (non-secure context); the URL is visible.
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 rounded-full border border-night/15 bg-white px-4 py-2 text-sm font-semibold text-night transition-colors hover:bg-night/5"
    >
      {copied ? (
        <Check aria-hidden className="size-4 text-mangrove" />
      ) : (
        <Copy aria-hidden className="size-4" />
      )}
      {copied ? "Copied" : label}
    </button>
  );
}
