// import { db } from "@/lib/db";
// import { contactEmails } from "@/lib/contact";
// import { OnboardingForm } from "@/components/forms/onboarding-form";

// export const instant = false;

// export const metadata = { title: "Project onboarding | Zicode" };

// export default async function OnboardingPage({
//   searchParams,
// }: {
//   searchParams: Promise<{ u?: string }>;
// }) {
//   const { u } = await searchParams;
//   const slug = (u ?? "zicode").toLowerCase();

//   const owner = await db.user.findUnique({
//     where: { slug },
//     select: { email: true, publicEmail: true, secondaryEmail: true },
//   });
//   const emails = owner ? contactEmails(owner) : [];

//   return (
//     <main className="mx-auto max-w-2xl p-6 pb-16">
//       <h1 className="text-3xl font-semibold">Let&apos;s plan your website</h1>
//       <p className="mt-2 text-gray-600">
//         Tell us about your project. It takes about five minutes, and we&apos;ll send you a proposal
//         after reviewing your answers.
//       </p>
//       {emails.length > 0 && (
//         <p className="mb-8 mt-2 text-sm text-gray-500">
//           Questions? Email{" "}
//           {emails.map((e, i) => (
//             <span key={e}>
//               {i > 0 && " or "}
//               <a href={`mailto:${e}`} className="underline">
//                 {e}
//               </a>
//             </span>
//           ))}
//           .
//         </p>
//       )}
//       <div className={emails.length > 0 ? "" : "mt-8"}>
//         <OnboardingForm slug={slug} />
//       </div>
//     </main>
//   );
// }



import Image from "next/image";
import { db } from "@/lib/db";
import { contactEmails } from "@/lib/contact";
import { OnboardingForm } from "@/components/forms/onboarding-form";
import { PublicHeader } from "@/components/public-header";

export const instant = false;

export const metadata = {
  title: "Project onboarding | Zicode",
};

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ u?: string }>;
}) {
  const { u } = await searchParams;
  const slug = (u ?? "zicode").toLowerCase();

  const owner = await db.user.findUnique({
    where: { slug },
    select: {
      email: true,
      publicEmail: true,
      secondaryEmail: true,
    },
  });

  const emails = owner ? contactEmails(owner) : [];

  return (
    <main className="mx-auto max-w-2xl px-6 pb-16 pt-6">
     <PublicHeader className="max-w-2xl" />

      <h1 className="text-3xl font-semibold">
        Let&apos;s plan your website
      </h1>

      <p className="mt-2 text-gray-600">
        Tell us about your project. It takes about five minutes,
        and we&apos;ll send you a proposal after reviewing your answers.
      </p>

      {emails.length > 0 && (
        <p className="mb-8 mt-2 text-sm text-gray-500">
          Questions? Email{" "}
          {emails.map((e, i) => (
            <span key={e}>
              {i > 0 && " or "}
              <a href={`mailto:${e}`} className="underline">
                {e}
              </a>
            </span>
          ))}
          .
        </p>
      )}

      <div className={emails.length > 0 ? "" : "mt-8"}>
        <OnboardingForm slug={slug} />
      </div>
    </main>
  );
}
