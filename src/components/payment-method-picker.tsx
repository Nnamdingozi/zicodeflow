"use client";

import { useActionState, useState } from "react";
import { declarePayment } from "@/server/actions/declare-payment";
import { CopyTextButton } from "@/components/copy-text-button";

type Wallet = { currency: string; network: string; address: string };
type MethodKey = "card" | "bank" | "crypto";

function DeclareForm({
  token,
  target,
  methods,
  noteLabel,
}: {
  token: string;
  target: "proposal" | "invoice";
  methods: string[];
  noteLabel: string;
}) {
  const [state, action, pending] = useActionState(declarePayment, {});

  if (state.ok) {
    return (
      <p className="mt-4 rounded-md bg-green-50 p-3 text-sm text-green-800">{state.message}</p>
    );
  }

  return (
    <form action={action} className="mt-4 flex flex-col gap-2 rounded-md border p-3 text-sm">
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="target" value={target} />
      <p className="font-medium">Already sent it?</p>
      {methods.length > 1 ? (
        <select name="method" className="rounded-md border p-2" defaultValue={methods[0]}>
          {methods.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      ) : (
        <input type="hidden" name="method" value={methods[0]} />
      )}
      <input name="note" maxLength={300} placeholder={noteLabel} className="rounded-md border p-2" />
      <div>
        <button
          disabled={pending}
          className="rounded-md bg-black px-4 py-2 text-white disabled:opacity-50"
        >
          {pending ? "Sending..." : "I've sent the payment"}
        </button>
      </div>
      {state.message && !state.ok && <p className="text-red-600">{state.message}</p>}
    </form>
  );
}

export function PaymentMethodPicker({
  token,
  target,
  payAction,
  amountText,
  reference,
  providerLabel,
  cardNote,
  bankInstructions,
  wallets,
  contactEmails,
}: {
  token: string;
  target: "proposal" | "invoice";
  payAction: string;
  amountText: string;
  reference: string;
  providerLabel: string;
  cardNote: string;
  bankInstructions: string | null;
  wallets: Wallet[];
  contactEmails: string[];
}) {
  const hasBank = Boolean(bankInstructions?.trim());
  const hasCrypto = wallets.length > 0;
  const coins = Array.from(new Set(wallets.map((w) => w.currency)));

  const options: { key: MethodKey; title: string; hint: string }[] = [
    {
      key: "card",
      title: "Card or online payment",
      hint: `Pay securely on ${providerLabel}'s checkout`,
    },
    ...(hasBank
      ? [{ key: "bank" as const, title: "Bank transfer", hint: "Pay from your bank, then tell us it's sent" }]
      : []),
    ...(hasCrypto
      ? [
          {
            key: "crypto" as const,
            title: "Stablecoin (USDC, USDT, RLUSD)",
            hint: "Send from your crypto wallet or exchange",
          },
        ]
      : []),
  ];

  const [method, setMethod] = useState<MethodKey>("card");

  return (
    <div>
      {options.length > 1 && (
        <fieldset className="mt-4 flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium">How would you like to pay?</legend>
          {options.map((o) => (
            <label
              key={o.key}
              className={`flex cursor-pointer items-start gap-3 rounded-md border p-3 text-sm ${
                method === o.key ? "border-black bg-gray-50" : ""
              }`}
            >
              <input
                type="radio"
                name="payment-method"
                className="mt-1"
                checked={method === o.key}
                onChange={() => setMethod(o.key)}
              />
              <span>
                <span className="block font-medium">{o.title}</span>
                <span className="block text-xs text-gray-500">{o.hint}</span>
              </span>
            </label>
          ))}
        </fieldset>
      )}

      {method === "card" && (
        <div className="mt-4">
          <form method="post" action={payAction}>
            <button className="rounded-md bg-black px-5 py-3 text-white">
              Pay {amountText} securely
            </button>
          </form>
          <p className="mt-3 text-xs text-gray-500">{cardNote}</p>
        </div>
      )}

      {method === "bank" && hasBank && (
        <div className="mt-4">
          <p className="text-sm text-gray-600">
            Amount due: <strong>{amountText}</strong>. Quote this reference: <strong>{reference}</strong>
          </p>
          <p className="mt-3 whitespace-pre-line rounded-md border p-3 text-sm">{bankInstructions}</p>
          <DeclareForm
            token={token}
            target={target}
            methods={["Bank transfer"]}
            noteLabel="Bank reference or transfer receipt number (optional)"
          />
        </div>
      )}

      {method === "crypto" && hasCrypto && (
        <div className="mt-4">
          <p className="text-sm text-gray-600">
            Amount due: <strong>{amountText}</strong>. Send the equivalent in one of the coins below,
            on exactly the network shown.
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Sending on a different network can lose the funds permanently, and stablecoin payments
            cannot be reversed.
          </p>
          <ul className="mt-3 flex flex-col gap-2">
            {wallets.map((w) => (
              <li key={`${w.currency}-${w.network}`} className="rounded-md border p-3 text-sm">
                <p className="font-medium">
                  {w.currency} on {w.network}
                </p>
                <p className="mt-1 break-all font-mono text-xs">{w.address}</p>
                <div className="mt-2">
                  <CopyTextButton text={w.address} label="Copy address" />
                </div>
              </li>
            ))}
          </ul>
          <DeclareForm
            token={token}
            target={target}
            methods={coins}
            noteLabel="Transaction ID (optional)"
          />
        </div>
      )}

      {method !== "card" && (
        <p className="mt-3 text-xs text-gray-500">
          These payments are confirmed by hand, so they can take a little while to show here. Need
          help? Email {contactEmails.join(" or ")}.
        </p>
      )}
    </div>
  );
}