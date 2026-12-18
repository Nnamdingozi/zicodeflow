"use client";

import { useActionState } from "react";
import { submitOnboarding, type OnboardingState } from "@/server/actions/onboarding";
import { CURRENCIES, FEATURE_OPTIONS, PAGE_OPTIONS } from "@/lib/validation/onboarding";

const input = "w-full rounded-md border p-2";

function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium">{label}</span>
      {children}
      {hint && <span className="text-xs text-gray-500">{hint}</span>}
      {error && <span className="text-xs text-red-600">{error}</span>}
    </label>
  );
}

function Select({
  name,
  options,
  defaultValue,
  required,
}: {
  name: string;
  options: readonly string[];
  defaultValue?: string;
  required?: boolean;
}) {
  return (
    <select name={name} defaultValue={defaultValue ?? ""} required={required} className={input}>
      <option value="" disabled>
        Select...
      </option>
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}

const initial: OnboardingState = {};

export function OnboardingForm({ slug }: { slug: string }) {
  const [state, action, pending] = useActionState(submitOnboarding, initial);
  const v = (k: string) => state.values?.[k] ?? "";
  const e = state.errors ?? {};

  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="slug" value={slug} />
      {/* Honeypot: hidden from people */}
      <input name="fax" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />

      <h2 className="text-lg font-semibold">About you</h2>
      <Field label="Your name *" error={e.name}>
        <input name="name" defaultValue={v("name")} required className={input} />
      </Field>
      <Field label="Email *" error={e.email}>
        <input name="email" type="email" defaultValue={v("email")} required className={input} />
      </Field>
      <Field label="Business or company name" error={e.company}>
        <input name="company" defaultValue={v("company")} className={input} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Country *" error={e.country}>
          <input name="country" defaultValue={v("country")} required className={input} />
        </Field>
        <Field
          label="Your currency *"
          error={e.currency}
          hint="Your proposal will be shown in this currency."
        >
          <Select name="currency" options={CURRENCIES} defaultValue={v("currency")} required />
        </Field>
      </div>

      <h2 className="mt-4 text-lg font-semibold">Your project</h2>
      <Field label="What do you need? *" error={e.projectType}>
        <Select
          name="projectType"
          defaultValue={v("projectType")}
          required
          options={[
            "New website",
            "Redesign of an existing site",
            "Fixes and customization",
            "Online store",
            "Not sure yet",
          ]}
        />
      </Field>
      <Field label="What do you want this website to achieve? *" error={e.goals}>
        <textarea name="goals" rows={4} defaultValue={v("goals")} required className={input} />
      </Field>

      <fieldset className="flex flex-col gap-2 text-sm">
        <legend className="mb-1 font-medium">Which pages do you need?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {PAGE_OPTIONS.map((p) => (
            <label key={p} className="flex items-center gap-2">
              <input
                type="checkbox"
                name="pages"
                value={p}
                defaultChecked={state.pages?.includes(p)}
              />
              {p}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2 text-sm">
        <legend className="mb-1 font-medium">Which features do you need?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {FEATURE_OPTIONS.map((f) => (
            <label key={f} className="flex items-center gap-2">
              <input
                type="checkbox"
                name="features"
                value={f}
                defaultChecked={state.features?.includes(f)}
              />
              {f}
            </label>
          ))}
        </div>
      </fieldset>
      <Field
        label="Anything else you need that isn't listed?"
        hint="Tell us about any other features or requirements."
      >
        <textarea
          name="otherFeatures"
          rows={3}
          defaultValue={v("otherFeatures")}
          className={input}
        />
      </Field>
      <Field label="If you need a store, roughly how many products?">
        <Select
          name="productCount"
          defaultValue={v("productCount")}
          options={["1 to 10", "11 to 50", "51 to 200", "More than 200"]}
        />
      </Field>

      <Field label="Current website (if any)" error={e.websiteUrl}>
        <input name="websiteUrl" defaultValue={v("websiteUrl")} placeholder="https://" className={input} />
      </Field>
      <Field label="Do you already have a Squarespace plan?">
        <Select
          name="squarespacePlan"
          defaultValue={v("squarespacePlan")}
          options={["Yes", "No", "Not sure"]}
        />
      </Field>
      <Field label="Branding (logo, colors, fonts)">
        <Select
          name="brandReady"
          defaultValue={v("brandReady")}
          options={["Ready to go", "Logo only", "I need branding help"]}
        />
      </Field>
      <Field label="Website content (text and photos)">
        <Select
          name="contentReady"
          defaultValue={v("contentReady")}
          options={["Ready", "Partly ready", "I need help with content"]}
        />
      </Field>
      <Field label="Websites you like" hint="Paste links and tell us what you like about them.">
        <textarea name="inspiration" rows={3} defaultValue={v("inspiration")} className={input} />
      </Field>

      <h2 className="mt-4 text-lg font-semibold">Timing</h2>
      <Field label="Do you have a launch deadline?">
        <Select
          name="timeline"
          defaultValue={v("timeline")}
          options={[
            "As soon as possible",
            "Within a month",
            "1 to 2 months",
            "Flexible",
            "A specific date (tell us below)",
          ]}
        />
      </Field>
      <Field label="Anything else we should know?">
        <textarea name="notes" rows={3} defaultValue={v("notes")} className={input} />
      </Field>

      {state.message && <p className="text-sm text-red-600">{state.message}</p>}
      <button disabled={pending} className="rounded-md bg-black p-3 text-white disabled:opacity-50">
        {pending ? "Sending..." : "Send"}
      </button>
    </form>
  );
}