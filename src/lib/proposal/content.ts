export type ProcessStep = { title: string; body: string };
export type Phase = { title: string; weeks: number; body: string };
export type SnapshotRow = { label: string; value: string };

export type ProposalContent = {
  businessName: string;
  ownerName: string;
  ownerEmail: string;
  intro: string;
  snapshot: SnapshotRow[];
  process: ProcessStep[];
  phases: Phase[];
  included: string[];
  assumptions: string[];
  nextSteps: string[];
};

type Answers = Record<string, unknown>;

function list(v: unknown): string[] {
  return Array.isArray(v) ? v.map(String).filter(Boolean) : [];
}

function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

export function buildDefaultContent(args: {
  businessName: string;
  ownerName: string;
  ownerEmail: string;
  clientName: string;
  timeline: string | null;
  answers: Answers;
}): ProposalContent {
  const a = args.answers;
  const pages = list(a.pages);
  const features = list(a.features);
  const first = args.clientName.split(" ")[0] || args.clientName;

  const snapshot: SnapshotRow[] = [];
  const add = (label: string, value: string) => {
    if (value) snapshot.push({ label, value });
  };
  add("Project", str(a.projectType));
  add("Goals", str(a.goals));
  add("Pages", pages.join(", "));
  add("Features", features.join(", "));
  add("Other requests", str(a.otherFeatures));
  add("Store size", str(a.productCount));
  add("Branding", str(a.brandReady));
  add("Content", str(a.contentReady));
  add("Launch deadline", args.timeline ?? "");

  const complex =
    pages.length >= 6 ||
    pages.some((p) => /shop|store/i.test(p)) ||
    features.some((f) => /store|membership|booking/i.test(f));

  return {
    businessName: args.businessName,
    ownerName: args.ownerName,
    ownerEmail: args.ownerEmail,
    intro: `Hi ${first}, thank you for sharing the details of your project. Below you will find what I heard from you, how we will work together, the timeline and the investment. I keep things as simple as possible so you get the very best experience and outcome for your website.`,
    snapshot,
    process: [
      {
        title: "Onboard",
        body: "This is the most time-intensive part. We will discuss your goals for the website, agree terms, and collect your assets in a shared Google Drive folder so we can move forward efficiently.",
      },
      {
        title: "Build",
        body: "Once the project begins, you will receive a homepage design first. After we refine it together, that style guides the development of all remaining pages. When you receive those, you have 2 rounds of full amends if needed. We use markup.io to communicate every change, so we can track exactly what needs to be done.",
      },
      {
        title: "Offboard",
        body: "The best part! Once you are happy with your website, you pay the remaining balance. I then provide comprehensive recorded training and 30 days of free email assistance.",
      },
    ],
    phases: [
      {
        title: "Homepage build",
        weeks: 1,
        body: "Collection of all required assets, setting up the project hub, preparing the staging area and building out the homepage.",
      },
      {
        title: "Wider site build-out",
        weeks: complex ? 3 : 2,
        body: "Development of all remaining pages, ready for your review with plenty of time left for our rounds of amends.",
      },
      {
        title: "Finalisation, training and handover",
        weeks: 1,
        body: "Domain and subscription setup, comprehensive recorded handover training and 30 days of free email support.",
      },
    ],
    included: [
      "Homepage design first, then the rest of the site in the same style",
      "2 rounds of full amends, tracked in markup.io",
      "A private staging site to review before launch",
      "Domain and subscription setup",
      "Comprehensive recorded handover training",
      "30 days of free email support after launch",
    ],
    assumptions: [
      "Your content (text and photos) and brand assets are shared in the Google Drive folder before the build starts.",
      "If content or feedback arrives late, the timeline moves by the same amount.",
      "Anything outside the scope in the fee summary, including extra rounds of amends, is quoted separately before any work begins.",
      "Squarespace plan and domain costs are paid by you directly to the provider.",
    ],
    nextSteps: [
      "Accept this proposal using the button at the end. This confirms the scope, timeline and fee above.",
      "Pay the deposit securely online. It reserves your spot on my calendar and locks in the rate quoted in this proposal.",
      "I will create a bespoke Google Drive folder that acts as the hub for our project, and we begin onboarding.",
    ],
  };
}

/** Starting line items: the base build, plus one line per requested feature, ready to price. */
export function buildDefaultItems(answers: Answers): { description: string; quantity: number }[] {
  const pages = list(answers.pages);
  const features = list(answers.features);
  const other = str(answers.otherFeatures);

  const items = [
    {
      description: pages.length
        ? `Squarespace website design and build (${pages.join(", ")})`
        : "Squarespace website design and build",
      quantity: 1,
    },
  ];
  for (const f of features) items.push({ description: f, quantity: 1 });
  if (other) {
    items.push({
      description: `Additional requests: ${other.length > 160 ? other.slice(0, 160) + "..." : other}`,
      quantity: 1,
    });
  }
  return items;
}