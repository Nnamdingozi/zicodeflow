import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  const users = await prisma.user.findMany({ select: { id: true, email: true } });
  console.log("Users found:", users);
  if (users.length !== 1) {
    console.log("Expected exactly 1 user. Aborting without deleting anything.");
    return;
  }
  await prisma.user.delete({ where: { id: users[0].id } });
  console.log("Deleted seeded owner:", users[0].email);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());