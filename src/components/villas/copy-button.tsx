"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

async function copyToClipboard(text: string): Promise<boolean> {
  // Avoid calling the async Clipboard API when the browser already reports
  // that write access is denied (e.g. restricted permissions policy).
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    let denied = false;
    try {
      const permission = await navigator.permissions?.query({
        name: "clipboard-write" as PermissionName,
      });
      denied = permission?.state === "denied";
    } catch {
      // Permissions API may not know the clipboard-write name; try anyway.
    }
    if (!denied) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fall through to the legacy copy path below.
      }
    }
  }

  // Fallback for browsers or contexts that block the async Clipboard API.
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    textarea.remove();
    return copied;
  } catch {
    return false;
  }
}

export function CopyButton({
  text,
  label = "Copy link",
}: {
  text: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const ok = await copyToClipboard(text);
    if (!ok) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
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
      <span aria-live="polite">{copied ? "Copied" : label}</span>
    </button>
  );
}
