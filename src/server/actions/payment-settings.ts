"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { parseWallets } from "@/lib/crypto-wallets";

export type PaymentSettingsState = { ok?: boolean; message?: string };

export async function savePaymentSettings(
  _prev: PaymentSettingsState,
  formData: FormData,
): Promise<PaymentSettingsState> {
  const user = await requireUser();
  const bank = String(formData.get("bankInstructions") ?? "").trim().slice(0, 1500);
  const walletsText = String(formData.get("cryptoWallets") ?? "").trim().slice(0, 2000);

  const { wallets, errors } = parseWallets(walletsText);
  if (errors.length > 0) return { ok: false, message: errors.join(" ") };

  const normalized = wallets.map((w) => `${w.currency} | ${w.network} | ${w.address}`).join("\n");

  await db.user.update({
    where: { id: user.id },
    data: { bankInstructions: bank || null, cryptoWallets: normalized || null },
  });

  revalidatePath("/dashboard/settings/payments");
  return { ok: true, message: "Saved." };
}