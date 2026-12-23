// "use server";

// import { revalidatePath } from "next/cache";
// import { db } from "@/lib/db";
// import { requireUser } from "@/lib/session";
// import { parseWallets } from "@/lib/crypto-wallets";

// export type PaymentSettingsState = { ok?: boolean; message?: string };

// export async function savePaymentSettings(
//   _prev: PaymentSettingsState,
//   formData: FormData,
// ): Promise<PaymentSettingsState> {
//   const user = await requireUser();
//   const bank = String(formData.get("bankInstructions") ?? "").trim().slice(0, 1500);
//   const walletsText = String(formData.get("cryptoWallets") ?? "").trim().slice(0, 2000);

//   const { wallets, errors } = parseWallets(walletsText);
//   if (errors.length > 0) return { ok: false, message: errors.join(" ") };

//   const normalized = wallets.map((w) => `${w.currency} | ${w.network} | ${w.address}`).join("\n");

//   await db.user.update({
//     where: { id: user.id },
//     data: { bankInstructions: bank || null, cryptoWallets: normalized || null },
//   });

//   revalidatePath("/dashboard/settings/payments");
//   return { ok: true, message: "Saved." };
// }


"use server";

import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { parseWallets } from "@/lib/crypto-wallets";

const BANK_CURRENCIES = [
  "USD",
  "GBP",
  "EUR",
  "AED",
  "NGN",
];

export type PaymentSettingsState =
  | {
      ok: true;
      message: string;
      value: string;
    }
  | {
      ok: false;
      message: string;
    };

function errorCode(error: unknown) {
  return typeof error === "object" && error !== null
    ? (error as { code?: string }).code
    : undefined;
}

/**
 * Saves or removes only the selected currency's
 * receiving account.
 *
 * All other bank accounts and wallets remain unchanged.
 */
export async function saveBankAccount(
  currency: string,
  instructions: string,
): Promise<PaymentSettingsState> {
  const user = await requireUser();

  if (!BANK_CURRENCIES.includes(currency)) {
    return {
      ok: false,
      message: "Unsupported currency.",
    };
  }

  if (typeof instructions !== "string") {
    return {
      ok: false,
      message: "Invalid bank instructions.",
    };
  }

  const value = instructions.trim();

  if (value.length > 3000) {
    return {
      ok: false,
      message: "Bank details exceed 3000 characters.",
    };
  }

  // Retry conflicting database transactions.
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await db.$transaction(
        async (tx) => {
          const current = await tx.user.findUniqueOrThrow({
            where: { id: user.id },
            select: { bankAccounts: true },
          });

          const accounts: Record<string, string> = {};

          // Preserve every existing bank account.
          if (
            current.bankAccounts &&
            typeof current.bankAccounts === "object" &&
            !Array.isArray(current.bankAccounts)
          ) {
            for (const [key, existingValue] of Object.entries(
              current.bankAccounts,
            )) {
              if (typeof existingValue === "string") {
                accounts[key] = existingValue;
              }
            }
          }

          // Update or remove only the selected currency.
          if (value) {
            accounts[currency] = value;
          } else {
            delete accounts[currency];
          }

          await tx.user.update({
            where: { id: user.id },
            data: {
              bankAccounts: accounts,
            },
          });
        },
        {
          isolationLevel: "Serializable",
        },
      );

      return {
        ok: true,
        message: value
          ? `${currency} receiving account saved successfully.`
          : `${currency} receiving account removed.`,
        value,
      };
    } catch (error) {
      if (
        errorCode(error) === "P2034" &&
        attempt < 2
      ) {
        continue;
      }

      console.error(
        "Bank account save failed:",
        errorCode(error) ?? "unknown",
      );

      return {
        ok: false,
        message:
          "Unable to confirm the save. Check your connection and try again.",
      };
    }
  }

  return {
    ok: false,
    message: "Unable to save bank account. Please retry.",
  };
}

/**
 * Saves stablecoin wallets independently
 * of every bank receiving account.
 */
export async function saveStablecoinWallets(
  text: string,
): Promise<PaymentSettingsState> {
  const user = await requireUser();

  if (typeof text !== "string") {
    return {
      ok: false,
      message: "Invalid wallet information.",
    };
  }

  if (text.length > 2000) {
    return {
      ok: false,
      message: "Wallet details exceed 2000 characters.",
    };
  }

  const { wallets, errors } = parseWallets(text);

  if (errors.length > 0) {
    return {
      ok: false,
      message: errors.join("\n"),
    };
  }

  const normalized = wallets
    .map(
      (w) =>
        `${w.currency} | ${w.network} | ${w.address}`,
    )
    .join("\n");

  try {
    await db.user.update({
      where: { id: user.id },
      data: {
        cryptoWallets: normalized || null,
      },
    });

    return {
      ok: true,
      message: normalized
        ? "Stablecoin wallets saved successfully."
        : "Stablecoin wallets removed.",
      value: normalized,
    };
  } catch (error) {
    console.error(
      "Wallet save failed:",
      errorCode(error) ?? "unknown",
    );

    return {
      ok: false,
      message:
        "Unable to confirm the save. Check your connection and try again.",
    };
  }
}