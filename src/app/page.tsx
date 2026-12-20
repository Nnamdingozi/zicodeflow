import Link from "next/link";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { SITE_NAME } from "@/lib/site";

export const instant = false;

export const metadata = {
  title: `${SITE_NAME} | Proposals, invoices and payments for web designers`,
  description:
    "Collect client details, send proposals clients can accept online, and get paid deposits and final payments through Paystack.",
};

const FEATURES = [
  {
    title: "Client onboarding form",
    body: "Share one link. Clients tell you about their project, pages and features, and the answers land in your dashboard.",
    soon: false,
  },
  {
    title: "Proposals clients can accept",
    body: "Turn the answers into a proposal with a timeline, fee summary and Accept or Decline buttons. Declines come with a reason.",
    soon: false,
  },
  {
    title: "Paid in your client's currency",
    body: "Clients see prices in their own currency. The deposit is converted to naira and paid through Paystack's secure checkout.",
    soon: false,
  },
  {
    title: "Final-payment invoices",
    body: "When the project is ready, request the remaining balance with one click and share the invoice link.",
    soon: false,
  },
  {
    title: "Instant alerts",
    body: "Get a Telegram message and an email when a form comes in, a proposal is accepted or declined, or a payment lands.",
    soon: false,
  },
  {
    title: "Automatic follow-ups",
    body: "Reminders for unopened proposals, unpaid deposits and unpaid invoices, so you never chase by hand.",
    soon: true,
  },
];

const STEPS = [
  { title: "Share your link", body: "Send clients your onboarding form." },
  { title: "Review their answers", body: "See exactly what they want in your dashboard." },
  { title: "Send a proposal", body: "Set your fee and share the proposal link." },
  { title: "Get paid", body: "Collect the deposit on acceptance and the balance at handover." },
];

export default async function LandingPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  const signedIn = Boolean(session);

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <Link href="/" className="text-lg font-semibold">
          {SITE_NAME}
        </Link>
        <nav className="flex items-center gap-3 text-sm">
          {signedIn ? (
            <Link href="/dashboard" className="rounded-md bg-black px-4 py-2 text-white">
              Go to dashboard
            </Link>
          ) : (
            <>
              <Link href="/login" className="rounded-md px-4 py-2 hover:bg-gray-100">
                Log in
              </Link>
              <Link href="/signup" className="rounded-md bg-black px-4 py-2 text-white">
                Get started
              </Link>
            </>
          )}
        </nav>
      </header>

      <main>
        <section className="mx-auto max-w-5xl px-6 pb-16 pt-14 text-center">
          <h1 className="mx-auto max-w-3xl text-4xl font-semibold leading-tight sm:text-5xl">
            Proposals, invoices and payments for web designers
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-gray-600">
            Collect client details, send a proposal they can accept online, and get paid your deposit
            and final balance, without juggling documents and bank transfers.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {signedIn ? (
              <Link href="/dashboard" className="rounded-md bg-black px-6 py-3 text-white">
                Go to dashboard
              </Link>
            ) : (
              <>
                <Link href="/signup" className="rounded-md bg-black px-6 py-3 text-white">
                  Get started
                </Link>
                <Link href="/login" className="rounded-md border px-6 py-3 hover:bg-gray-50">
                  Log in
                </Link>
              </>
            )}
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-6 py-12">
          <h2 className="text-center text-2xl font-semibold">Everything between hello and paid</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="rounded-lg border p-5">
                <h3 className="flex items-center gap-2 font-semibold">
                  {f.title}
                  {f.soon && (
                    <span className="rounded-full border px-2 py-0.5 text-xs font-normal text-gray-500">
                      Coming soon
                    </span>
                  )}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">{f.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="how" className="mx-auto max-w-5xl px-6 py-12">
          <h2 className="text-center text-2xl font-semibold">How it works</h2>
          <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex flex-col gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black text-sm text-white">
                  {i + 1}
                </span>
                <h3 className="font-semibold">{s.title}</h3>
                <p className="text-sm text-gray-600">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-6 py-6 text-sm text-gray-500">
          <p>{SITE_NAME}</p>
          <div className="flex gap-4">
            <Link href="/login" className="hover:underline">
              Log in
            </Link>
            <Link href="/signup" className="hover:underline">
              Sign up
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}