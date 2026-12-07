import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { env } from "@/env";
import { prisma } from "@/infrastructure/prisma/client";

const baseOrigins = [env.BETTER_AUTH_URL, env.NEXT_PUBLIC_APP_URL];
const trustedOrigins =
  env.NODE_ENV === "production"
    ? Array.from(new Set(baseOrigins))
    : Array.from(new Set([...baseOrigins, "http://localhost:3000", "http://127.0.0.1:3000"]));

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  trustedOrigins,
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
  },
  // Password changes must go through permission-checked Clean Architecture actions
  // so protected superadmin credentials remain immutable.
  disabledPaths: ["/change-password", "/set-password", "/reset-password"],
});
