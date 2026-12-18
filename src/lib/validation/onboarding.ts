import { z } from "zod";

export const CURRENCIES = ["USD", "GBP", "EUR", "CAD", "AUD", "NGN", "GHS", "KES", "ZAR", "AED"] as const;

export const PAGE_OPTIONS = [
  "Home",
  "About",
  "Services",
  "Portfolio",
  "Blog",
  "Shop / Store",
  "Booking",
  "Contact",
] as const;

export const FEATURE_OPTIONS = [
  "Online booking / scheduling",
  "Online store (e-commerce)",
  "Blog",
  "Membership / paid content",
  "Newsletter / email signup",
  "Contact or custom forms",
  "Third-party integrations",
  "Custom code or advanced design",
  "Multi-language",
] as const;

const text = (max: number) => z.string().trim().max(max);

export const onboardingSchema = z.object({
  slug: z.string().trim().min(1).max(60),
  name: text(100).min(2, "Please enter your name"),
  email: text(200).email("Enter a valid email address"),
  company: text(150).optional(),
  country: text(80).min(2, "Please enter your country"),
  currency: z.enum(CURRENCIES, { message: "Pick a currency" }),
  websiteUrl: text(300).optional(),
  projectType: text(60).min(1, "Select a project type"),
  goals: text(3000).min(10, "Tell us a little about your goals"),
  pages: z.array(z.enum(PAGE_OPTIONS)).default([]),
  features: z.array(z.enum(FEATURE_OPTIONS)).default([]),
  otherFeatures: text(1500).optional(),
  productCount: text(40).optional(),
  squarespacePlan: text(40).optional(),
  brandReady: text(60).optional(),
  contentReady: text(60).optional(),
  inspiration: text(2000).optional(),
  timeline: text(60).optional(),
  notes: text(3000).optional(),
});

export type OnboardingInput = z.infer<typeof onboardingSchema>;