import { parseWallets } from "@/lib/crypto-wallets";
import { CopyTextButton } from "@/components/copy-text-button";

export function ManualPaymentOptions({
  currency,
  amountText,
  reference,
  bankInstructions,
  cryptoWallets,
  contactEmails,
}: {
  currency: string;
  amountText: string;
  reference: string;
  bankInstructions: string | null;
  cryptoWallets: string | null;
  contactEmails: string[];
}) {
  const { wallets } = parseWallets(cryptoWallets);
  const showBank = Boolean(bankInstructions?.trim());
  const showCrypto = currency === "USD" && wallets.length > 0;
  if (!showBank && !showCrypto) return null;

  return (
    <div className="mt-6 rounded-lg border p-5">
      <h2 className="text-base font-semibold">Prefer another way to pay?</h2>
      <p className="mt-1 text-sm text-gray-600">Amount due: {amountText}. Quote this reference: {reference}.</p>

      {showBank && (
        <div className="mt-4">
          <h3 className="text-sm font-medium">Bank transfer</h3>
          <p className="mt-1 whitespace-pre-line text-sm text-gray-700">{bankInstructions}</p>
        </div>
      )}

      {showCrypto && (
        <div className="mt-4">
          <h3 className="text-sm font-medium">Stablecoin (USD)</h3>
          <p className="mt-1 text-xs text-gray-500">
            Send the equivalent of {amountText} in one of the coins below, on exactly the network
            shown. Sending on a different network can lose the funds permanently, and stablecoin
            payments cannot be reversed.
          </p>
          <ul className="mt-2 flex flex-col gap-2">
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
        </div>
      )}

      <p className="mt-4 text-xs text-gray-500">
        After paying this way, email {contactEmails.join(" or ")} with the reference above (and the
        transaction ID for stablecoins). These payments are confirmed by hand, so they can take a
        little while to show here.
      </p>
    </div>
  );
}