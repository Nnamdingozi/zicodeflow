export type FeedbackKind = "request" | "reminder";

/** The wording of both feedback emails, shared by the daily job and the manual button. */
export function feedbackCopy(kind: FeedbackKind, a: { title: string; first: string }) {
  if (kind === "request") {
    return {
      subject: `How did we do, ${a.first}?`,
      paragraphs: [
        `Thank you again for choosing me for ${a.title}. I would love to hear how the project went for you.`,
        `It takes about a minute, and your feedback helps me improve.`,
      ],
      cta: "Share your feedback",
    };
  }
  return {
    subject: `A quick favour: how did we do?`,
    paragraphs: [
      `I hope you are enjoying your new website. If you have a minute, I would really value your feedback on ${a.title}.`,
    ],
    cta: "Share your feedback",
  };
}