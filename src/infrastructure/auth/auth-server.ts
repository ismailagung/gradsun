import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { env } from "@/env";
import { prisma } from "@/infrastructure/prisma/client";

const baseOrigins = [env.BETTER_AUTH_URL, env.NEXT_PUBLIC_APP_URL];
const devStaticOrigins = Array.from(
  new Set([...baseOrigins, "http://localhost:3000", "http://127.0.0.1:3000"]),
);
const LAN_DEV_ORIGIN_REGEX =
  /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(:\d+)?$/;

const trustedOrigins =
  env.NODE_ENV === "production"
    ? Array.from(new Set(baseOrigins))
    : (request?: Request) => {
        const origin = request?.headers.get("origin");
        if (origin && LAN_DEV_ORIGIN_REGEX.test(origin)) {
          return Array.from(new Set([...devStaticOrigins, origin]));
        }
        return devStaticOrigins;
      };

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
