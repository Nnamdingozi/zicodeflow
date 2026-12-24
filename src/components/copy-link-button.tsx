// "use client";

// import { useState } from "react";

// export function CopyLinkButton({
//   token,
//   base = "p",
//   baseUrl,
// }: {
//   token: string;
//   base?: "p" | "i" | "feedback";
//   baseUrl?: string;
// }) {
//   const [copied, setCopied] = useState(false);

//   async function copy() {
//     const origin = baseUrl || window.location.origin;
//     const url = `${origin}/${base}/${token}`;
//     try {
//       await navigator.clipboard.writeText(url);
//       setCopied(true);
//       setTimeout(() => setCopied(false), 2000);
//     } catch {
//       window.prompt("Copy this link:", url);
//     }
//   }

//   return (
//     <button
//       type="button"
//       onClick={copy}
//       className="rounded-md border px-3 py-1.5 text-sm hover:bg-gray-100"
//     >
//       {copied ? "Copied!" : "Copy link"}
//     </button>
//   );
// }



"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyLinkButton({
  token,
  base = "p",
  baseUrl,
  url,
}: {
  token?: string;
  base?: "p" | "i" | "feedback";
  baseUrl?: string;
  url?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    const origin = baseUrl || window.location.origin;
    const link = url || (token ? `${origin}/${base}/${token}` : "");

    if (!link) return;

    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link:", link);
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-[#c9a227]/40 bg-[#c9a227]/10 px-4 py-2.5 text-sm font-semibold text-[#252525] shadow-sm transition-all hover:border-[#c9a227] hover:bg-[#c9a227]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c9a227] focus-visible:ring-offset-2"
    >
      {copied ? (
        <>
          <Check className="size-4" />
          Copied!
        </>
      ) : (
        <>
          <Copy className="size-4" />
          Copy link
        </>
      )}
    </button>
  );
}
