
"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

const BANK_OPTIONS = [
  { currency: "USD", name: "US Dollar" },
  { currency: "GBP", name: "British Pound" },
  { currency: "EUR", name: "Euro" },
  { currency: "AED", name: "UAE Dirham" },
  { currency: "NGN", name: "Nigerian Naira" },
] as const;

type Props = {
  bankAccounts: Record<string, string>;
  cryptoWallets: string;
};

export function PaymentSettingsOverview({
  bankAccounts,
  cryptoWallets,
}: Props) {
  const [expandedCard, setExpandedCard] = useState<string | null>(null);

  const configuredAccounts = BANK_OPTIONS.filter((account) =>
    bankAccounts[account.currency]?.trim(),
  );

  const cryptoConfigured = Boolean(cryptoWallets.trim());

  function toggleCard(cardId: string) {
    setExpandedCard((current) =>
      current === cardId ? null : cardId,
    );
  }

  return (
    <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <div className="border-b bg-muted/30 px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">
              Payment setup overview
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Select a saved account to view its payment details.
            </p>
          </div>

          <span className="rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
            {configuredAccounts.length}/5 bank accounts
          </span>
        </div>
      </div>

      <div className="space-y-6 p-5 sm:p-6">
        <div>
          <div className="mb-3">
            <h3 className="font-semibold">
              Bank receiving accounts
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Select any saved currency account to see its details.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {BANK_OPTIONS.map((account) => {
              const details = bankAccounts[account.currency] ?? "";
              const configured = Boolean(details.trim());
              const isExpanded = expandedCard === account.currency;

              return (
                <div
                  key={account.currency}
                  className={`overflow-hidden rounded-lg border transition-colors ${
                    isExpanded ? "border-primary/50 bg-primary/[0.02]" : ""
                  }`}
                >
                  <button
                    type="button"
                    disabled={!configured}
                    onClick={() => toggleCard(account.currency)}
                    aria-expanded={isExpanded}
                    className={`flex w-full items-center justify-between gap-3 p-3 text-left ${
                      configured
                        ? "cursor-pointer hover:bg-muted/50"
                        : "cursor-default"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-xs font-bold">
                        {account.currency}
                      </div>

                      <div className="min-w-0">
                        <p className="text-sm font-medium">
                          {account.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {account.currency}
                          {configured ? " · Click to view details" : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          configured
                            ? "bg-green-50 text-green-700"
                            : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {configured ? "Saved" : "Not configured"}
                      </span>

                      {configured &&
                        (isExpanded ? (
                          <ChevronUp className="size-4 text-muted-foreground" />
                        ) : (
                          <ChevronDown className="size-4 text-muted-foreground" />
                        ))}
                    </div>
                  </button>

                  {isExpanded && configured && (
                    <div className="border-t bg-muted/20 px-4 py-4">
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Saved account details
                      </p>
                      <div className="whitespace-pre-wrap break-words rounded-md border bg-background p-3 text-sm leading-relaxed">
                        {details}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="border-t pt-5">
          <div
            className={`overflow-hidden rounded-lg border transition-colors ${
              expandedCard === "crypto"
                ? "border-primary/50 bg-primary/[0.02]"
                : ""
            }`}
          >
            <button
              type="button"
              disabled={!cryptoConfigured}
              onClick={() => toggleCard("crypto")}
              aria-expanded={expandedCard === "crypto"}
              className={`flex w-full items-center justify-between gap-3 p-4 text-left ${
                cryptoConfigured
                  ? "cursor-pointer hover:bg-muted/50"
                  : "cursor-default"
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                  <span className="text-lg font-semibold">$</span>
                </div>

                <div className="min-w-0">
                  <h3 className="text-sm font-semibold">
                    Stablecoin wallets
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {cryptoConfigured
                      ? "Click to view saved wallet details"
                      : "Alternative payment details for USD invoices"}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                    cryptoConfigured
                      ? "bg-green-50 text-green-700"
                      : "bg-amber-50 text-amber-800"
                  }`}
                >
                  {cryptoConfigured ? "Saved" : "Not configured"}
                </span>

                {cryptoConfigured &&
                  (expandedCard === "crypto" ? (
                    <ChevronUp className="size-4 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="size-4 text-muted-foreground" />
                  ))}
              </div>
            </button>

            {expandedCard === "crypto" && cryptoConfigured && (
              <div className="border-t bg-muted/20 px-4 py-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Saved wallet details
                </p>
                <div className="whitespace-pre-wrap break-words rounded-md border bg-background p-3 text-sm leading-relaxed">
                  {cryptoWallets}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="rounded-lg border border-muted bg-muted/20 p-4">
          <p className="text-sm font-semibold">
            {configuredAccounts.length === BANK_OPTIONS.length &&
            cryptoConfigured
              ? "All payment options have been configured."
              : "Payment setup summary"}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {configuredAccounts.length} of 5 bank currencies have saved
            details. Stablecoin wallets are{" "}
            {cryptoConfigured ? "configured" : "not configured"}.
            Configure only the payment methods you intend to offer your clients.
          </p>
        </div>
      </div>
    </section>
  );
}
