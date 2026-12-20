import Link from "next/link";
import { SignupForm } from "@/components/forms/signup-form";
import { CONTACT_EMAIL, SITE_NAME, signupOpen } from "@/lib/site";

export const instant = false;

export const metadata = { title: `Sign up | ${SITE_NAME}` };

export default function SignupPage() {
  const open = signupOpen();

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
      <Link href="/" className="text-sm text-gray-500 hover:underline">
        Back to home
      </Link>

      {open ? (
        <>
          <h1 className="text-2xl font-semibold">Create your account</h1>
          <p className="text-sm text-gray-500">Start sending proposals and getting paid.</p>
          <SignupForm />
        </>
      ) : (
        <>
          <h1 className="text-2xl font-semibold">Access by invitation</h1>
          <p className="text-sm leading-relaxed text-gray-600">
            {SITE_NAME} isn&apos;t open for public sign-up yet. To request access, email{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="underline">
              {CONTACT_EMAIL}
            </a>
            .
          </p>
        </>
      )}

      <p className="text-sm text-gray-500">
        Already have an account?{" "}
        <Link href="/login" className="underline">
          Log in
        </Link>
      </p>
    </main>
  );
}