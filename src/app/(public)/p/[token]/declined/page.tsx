import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { contactEmails } from "@/lib/contact";

export const instant = false;

export const metadata = { title: "Thank you", robots: { index: false, follow: false } };

export default async function DeclinedPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const p = await db.proposal.findUnique({
    where: { token },
    include: {
      user: {
        select: {
          email: true,
          publicEmail: true,
          secondaryEmail: true,
          businessName: true,
          name: true,
        },
      },
    },
  });
  if (!p) notFound();
  if (p.status !== "DECLINED") redirect(`/p/${token}`);

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-3 p-6 text-center">
      <h1 className="text-2xl font-semibold">Thank you for letting us know</h1>
      <p className="text-gray-600">
        We appreciate you taking the time. If anything changes, you can reach{" "}
        {p.user.businessName || p.user.name} at {contactEmails(p.user).join(" or ")}.
      </p>
    </main>
  );
}