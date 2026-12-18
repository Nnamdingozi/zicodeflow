export const metadata = { title: "Thank you | Zicode" };

export default function ThanksPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-3 p-6 text-center">
      <h1 className="text-2xl font-semibold">Thank you!</h1>
      <p className="text-gray-600">
        We&apos;ve received your details. You&apos;ll hear from us soon with a proposal.
      </p>
    </main>
  );
}