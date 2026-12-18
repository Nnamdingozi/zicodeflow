type ContactSource = {
    email: string;
    publicEmail: string | null;
    secondaryEmail: string | null;
  };
  
  /** The addresses clients should see, in order. Falls back to the login email when none are set. */
  export function contactEmails(u: ContactSource): string[] {
    const list = [u.publicEmail, u.secondaryEmail]
      .map((s) => s?.trim())
      .filter((s): s is string => Boolean(s));
    const unique = Array.from(new Set(list));
    return unique.length > 0 ? unique : [u.email];
  }