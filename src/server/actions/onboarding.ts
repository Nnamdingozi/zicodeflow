"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { onboardingSchema } from "@/lib/validation/onboarding";
import { notifyNewSubmission } from "@/server/services/notifications";

export type OnboardingState = {
  errors?: Record<string, string>;
  message?: string;
  values?: Record<string, string>;
  pages?: string[];
  features?: string[];
};

export async function submitOnboarding(
  _prev: OnboardingState,
  formData: FormData,
): Promise<OnboardingState> {
  // Honeypot: real people never see this field, bots fill it in.
  if (formData.get("fax")) redirect("/onboarding/thanks");

  const values: Record<string, string> = {};
  formData.forEach((v, k) => {
    if (typeof v === "string") values[k] = v;
  });
  const pages = formData.getAll("pages").map(String);
  const features = formData.getAll("features").map(String);

  const parsed = onboardingSchema.safeParse({ ...values, pages, features });
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!errors[key]) errors[key] = issue.message;
    }
    return { errors, message: "Please fix the highlighted fields.", values, pages, features };
  }
  const d = parsed.data;

  console.log("DEBUG onboarding slug received:", JSON.stringify(d.slug));

  const owner = await db.user.findUnique({
    where: { slug: d.slug },
    select: {
      id: true,
      email: true,
      businessName: true,
      telegramChatId: true,
      notifyEmail: true,
      notifyTelegram: true,
    },
  });
  if (!owner) return { message: "This form link is not valid.", values, pages, features };

  const answers = {
    projectType: d.projectType,
    goals: d.goals,
    pages: d.pages,
    features: d.features,
    otherFeatures: d.otherFeatures || null,
    productCount: d.productCount || null,
    squarespacePlan: d.squarespacePlan || null,
    brandReady: d.brandReady || null,
    contentReady: d.contentReady || null,
    inspiration: d.inspiration || null,
    notes: d.notes || null,
  };

  let saved;
  try {
    saved = await db.onboardingSubmission.create({
      data: {
        userId: owner.id,
        name: d.name,
        email: d.email.toLowerCase(),
        company: d.company || null,
        country: d.country,
        currency: d.currency,
        websiteUrl: d.websiteUrl || null,
        timeline: d.timeline || null,
        answers,
      },
    });
  } catch (e) {
    console.error("Onboarding submit failed", e);
    return { message: "Something went wrong. Please try again.", values, pages, features };
  }

  // A failed notification must never break the client's submission.
  try {
    await notifyNewSubmission({
      owner,
      submission: {
        name: saved.name,
        email: saved.email,
        company: saved.company,
        country: saved.country,
        currency: saved.currency,
        websiteUrl: saved.websiteUrl,
        timeline: saved.timeline,
        answers,
      },
    });
  } catch (e) {
    console.error("Notification failed", e);
  }

  redirect("/onboarding/thanks");
}