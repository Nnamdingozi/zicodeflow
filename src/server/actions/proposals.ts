"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { newToken } from "@/lib/tokens";
import { toMinor } from "@/lib/money";
import { buildDefaultContent, buildDefaultItems } from "@/lib/proposal/content";

export async function createProposalFromSubmission(formData: FormData) {
  const user = await requireUser();
  const submissionId = String(formData.get("submissionId") ?? "");

  const submission = await db.onboardingSubmission.findFirst({
    where: { id: submissionId, userId: user.id },
    include: { proposal: { select: { id: true } } },
  });
  if (!submission) redirect("/dashboard");
  if (submission.proposal) redirect(`/dashboard/proposals/${submission.proposal.id}`);

  const owner = await db.user.findUniqueOrThrow({
    where: { id: user.id },
    select: { name: true, email: true, businessName: true },
  });

  const client = await db.client.upsert({
    where: { userId_email: { userId: user.id, email: submission.email } },
    update: {
      name: submission.name,
      company: submission.company,
      country: submission.country,
      currency: submission.currency,
    },
    create: {
      userId: user.id,
      name: submission.name,
      email: submission.email,
      company: submission.company,
      country: submission.country,
      currency: submission.currency,
    },
  });

  const answers = (submission.answers ?? {}) as unknown as Record<string, unknown>;

  const content = buildDefaultContent({
    businessName: owner.businessName || owner.name,
    ownerName: owner.name,
    ownerEmail: owner.email,
    clientName: submission.name,
    timeline: submission.timeline,
    answers,
  });
  const items = buildDefaultItems(answers);

  const proposal = await db.proposal.create({
    data: {
      userId: user.id,
      clientId: client.id,
      submissionId: submission.id,
      token: newToken(),
      title: `Website proposal for ${submission.company || submission.name}`,
      currency: submission.currency,
      totalMinor: 0,
      depositPercent: 50,
      content: JSON.parse(JSON.stringify(content)),
      items: {
        create: items.map((it, i) => ({
          description: it.description,
          quantity: it.quantity,
          unitMinor: 0,
          position: i,
        })),
      },
    },
  });

  await db.onboardingSubmission.update({
    where: { id: submission.id },
    data: { clientId: client.id, status: "CONVERTED" },
  });

  redirect(`/dashboard/proposals/${proposal.id}`);
}

/** Sets the price of the first line item (the base build) and recalculates the total. */
export async function setMainFee(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("proposalId") ?? "");
  const amount = Number(String(formData.get("amount") ?? "").replace(/,/g, ""));
  if (!Number.isFinite(amount) || amount < 0) return;

  const proposal = await db.proposal.findFirst({
    where: { id, userId: user.id },
    include: { items: { orderBy: { position: "asc" } } },
  });
  if (!proposal || proposal.status !== "DRAFT") return;

  const main = proposal.items[0];
  if (!main) return;

  const unitMinor = toMinor(amount, proposal.currency);
  if (unitMinor > 2_000_000_000) return; // stays inside the Int column

  const totalMinor = proposal.items.reduce(
    (sum, it) => sum + it.quantity * (it.id === main.id ? unitMinor : it.unitMinor),
    0,
  );
  if (totalMinor > 2_000_000_000) return;

  await db.$transaction([
    db.proposalItem.update({ where: { id: main.id }, data: { unitMinor } }),
    db.proposal.update({ where: { id: proposal.id }, data: { totalMinor } }),
  ]);

  revalidatePath(`/dashboard/proposals/${proposal.id}`);
}

/** Makes the public link live and sets the quote to be valid for 14 days. */
export async function markProposalSent(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("proposalId") ?? "");

  const proposal = await db.proposal.findFirst({ where: { id, userId: user.id } });
  if (!proposal || proposal.status !== "DRAFT") return;
  if (proposal.totalMinor <= 0) return; // a fee must be set first

  const now = new Date();
  await db.proposal.update({
    where: { id: proposal.id },
    data: {
      status: "SENT",
      sentAt: now,
      validUntil: proposal.validUntil ?? new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000),
    },
  });

  revalidatePath(`/dashboard/proposals/${proposal.id}`);
}