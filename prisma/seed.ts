import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  const user = await prisma.user.upsert({
    where: { email: "myzicoded@gmail.com" }, // <- your real email
    update: {},
    create: {
      email: "myzicoded@gmail.com", // <- same email
      name: "Ngozi Nnamdi",
      businessName: "Zicode",
      slug: "zicoded",
    },
  });
  console.log("Owner ready:", user.id, user.email);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());