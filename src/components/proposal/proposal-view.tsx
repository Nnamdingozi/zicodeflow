import { formatMoney, splitDeposit } from "@/lib/money";
import type { ProposalContent } from "@/lib/proposal/content";

export type ProposalViewData = {
  title: string;
  clientName: string;
  currency: string;
  depositPercent: number;
  validUntil: Date | null;
  createdAt: Date;
  totalMinor: number;
  items: { id: string; description: string; quantity: number; unitMinor: number }[];
  content: ProposalContent;
  contact?: { name: string; emails: string[] };
};

function dateLong(d: Date) {
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-4 border-b pb-2 text-xl font-semibold">{children}</h2>;
}

export function ProposalView({
  data,
  actions,
}: {
  data: ProposalViewData;
  actions?: React.ReactNode;
}) {
  const c = data.content;
  const snapshot = c.snapshot ?? [];
  const steps = c.process ?? [];
  const included = c.included ?? [];
  const assumptions = c.assumptions ?? [];
  const nextSteps = c.nextSteps ?? [];

  let cursor = 1;
  const phases = (c.phases ?? []).map((p) => {
    const start = cursor;
    cursor += p.weeks;
    return {
      ...p,
      label: p.weeks === 1 ? `Week ${start}` : `Weeks ${start}–${start + p.weeks - 1}`,
    };
  });
  const totalWeeks = cursor - 1;

  const money = (n: number) => formatMoney(n, data.currency);
  const { deposit, balance } = splitDeposit(data.totalMinor, data.depositPercent);
  const balancePercent = 100 - data.depositPercent;

  return (
    <article className="mx-auto max-w-3xl px-6 py-10 text-gray-900">
      <header className="mb-8">
        <p className="text-sm uppercase tracking-wide text-gray-500">Proposal</p>
        <h1 className="mt-1 text-3xl font-semibold">{data.title}</h1>
        <p className="mt-2 text-gray-600">
          Prepared for {data.clientName} by {c.businessName} on {dateLong(data.createdAt)}
        </p>
        {data.validUntil && (
          <p className="mt-1 text-sm text-gray-500">Valid until {dateLong(data.validUntil)}</p>
        )}
        {data.contact && data.contact.emails.length > 0 && (
          <p className="mt-1 text-sm text-gray-500">
            Questions? Contact {data.contact.name} at{" "}
            {data.contact.emails.map((e, i) => (
              <span key={e}>
                {i > 0 && " or "}
                <a href={`mailto:${e}`} className="underline">
                  {e}
                </a>
              </span>
            ))}
          </p>
        )}
      </header>

      <p className="leading-relaxed text-gray-700">{c.intro}</p>

      {snapshot.length > 0 && (
        <section className="mt-10">
          <SectionTitle>What I heard from you</SectionTitle>
          <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[10rem_1fr]">
            {snapshot.map((row) => (
              <div key={row.label} className="contents">
                <dt className="text-gray-500">{row.label}</dt>
                <dd className="whitespace-pre-line">{row.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section className="mt-10">
        <SectionTitle>How we will work together</SectionTitle>
        <ol className="flex flex-col gap-5">
          {steps.map((s, i) => (
            <li key={s.title} className="flex gap-4">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-black text-sm text-white">
                {i + 1}
              </span>
              <div>
                <h3 className="font-semibold">{s.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-gray-700">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-10">
        <SectionTitle>Timeline</SectionTitle>
        <p className="mb-4 text-sm text-gray-700">
          The proposed timeline is <strong>{totalWeeks} {totalWeeks === 1 ? "week" : "weeks"}</strong>,
          split into {phases.length} phases.
        </p>
        <div className="flex flex-col gap-3">
          {phases.map((p, i) => (
            <div key={p.title} className="rounded-lg border p-4">
              <p className="text-xs uppercase tracking-wide text-gray-500">
                Phase {i + 1} · {p.label}
              </p>
              <h3 className="mt-1 font-semibold">{p.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-gray-700">{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      {included.length > 0 && (
        <section className="mt-10">
          <SectionTitle>What is included</SectionTitle>
          <ul className="list-disc space-y-1 pl-5 text-sm text-gray-700">
            {included.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-10">
        <SectionTitle>Fee summary</SectionTitle>
        <table className="w-full text-sm">
          <tbody>
            {data.items.map((it) => (
              <tr key={it.id} className="border-b align-top">
                <td className="py-3 pr-4">
                  {it.description}
                  {it.quantity > 1 && <span className="text-gray-500"> × {it.quantity}</span>}
                </td>
                <td className="py-3 text-right whitespace-nowrap">
                  {it.unitMinor === 0 ? "Included" : money(it.quantity * it.unitMinor)}
                </td>
              </tr>
            ))}
            <tr>
              <td className="pt-4 font-semibold">Total</td>
              <td className="pt-4 text-right text-lg font-semibold">{money(data.totalMinor)}</td>
            </tr>
          </tbody>
        </table>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border p-4">
            <p className="text-xs uppercase tracking-wide text-gray-500">
              Due on acceptance ({data.depositPercent}%)
            </p>
            <p className="mt-1 text-xl font-semibold">{money(deposit)}</p>
            <p className="mt-1 text-xs text-gray-500">Reserves your spot and locks in this rate.</p>
          </div>
          <div className="rounded-lg border p-4">
            <p className="text-xs uppercase tracking-wide text-gray-500">
              Due when you are happy ({balancePercent}%)
            </p>
            <p className="mt-1 text-xl font-semibold">{money(balance)}</p>
            <p className="mt-1 text-xs text-gray-500">Paid before handover and training.</p>
          </div>
        </div>
        <p className="mt-3 text-xs text-gray-500">All prices are shown in {data.currency}.</p>
      </section>

      {assumptions.length > 0 && (
        <section className="mt-10">
          <SectionTitle>Assumptions</SectionTitle>
          <ul className="list-disc space-y-1 pl-5 text-sm text-gray-700">
            {assumptions.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-10">
        <SectionTitle>Next steps</SectionTitle>
        <ol className="list-decimal space-y-2 pl-5 text-sm text-gray-700">
          {nextSteps.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
      </section>

      {actions && <section className="mt-10">{actions}</section>}
    </article>
  );
}