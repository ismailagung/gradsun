import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { LoginForm } from "@/common/components/login-form";
import { getAuthenticatedStaffContext } from "@/modules/auth/services/session-context.service";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const tAuth = await getTranslations("auth");
  const tBrand = await getTranslations("nav");
  return {
    title: `${tAuth("loginTitle")} | ${tBrand("brand")}`,
    description: tAuth("loginSubtitle"),
  };
}

export default async function LoginPage() {
  const staff = await getAuthenticatedStaffContext();
  if (staff) {
    redirect("/admin");
  }

  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-muted/30 p-4 md:p-10">
      <div className="w-full max-w-sm md:max-w-4xl">
        <LoginForm />
      </div>
    </div>
  );
}
