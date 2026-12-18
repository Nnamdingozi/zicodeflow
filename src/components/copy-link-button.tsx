"use client";

import { useState } from "react";

export function CopyLinkButton({ token, base = "p" }: { token: string; base?: "p" | "i" }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    const url = `${window.location.origin}/${base}/${token}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link:", url);
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="rounded-md border px-3 py-1.5 text-sm hover:bg-gray-100"
    >
      {copied ? "Copied!" : "Copy link"}
    </button>
  );
}