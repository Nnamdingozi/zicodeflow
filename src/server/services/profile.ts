import "server-only";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";

function slugify(s: string) {
  return (
    s
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 30) || "studio"
  );
}

/** Gives a new account its public onboarding slug and a default business name the first time it is needed. */
export async function ensureProfile(userId: string) {
  const u = await db.user.findUnique({
    where: { id: userId },
    select: { name: true, slug: true, businessName: true },
  });
  if (!u) return null;
  if (u.slug && u.businessName) return { slug: u.slug, businessName: u.businessName };

  const businessName = u.businessName || u.name;
  let slug = u.slug;
  for (let attempt = 0; !slug && attempt < 5; attempt++) {
    const base = slugify(u.name);
    const candidate = attempt === 0 ? base : `${base}-${randomBytes(2).toString("hex")}`;
    const taken = await db.user.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!taken) slug = candidate;
  }
  if (!slug) slug = `studio-${randomBytes(4).toString("hex")}`;

  await db.user.update({ where: { id: userId }, data: { slug, businessName } });
  return { slug, businessName };
}