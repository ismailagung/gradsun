import { ArrowUpRight, Mail, MapPin } from "lucide-react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { GeneralSettingsRepository } from "@/modules/settings/repositories/general-settings.repository";
import { GetGeneralSettingsUseCase } from "@/modules/settings/use-cases/get-general-settings.use-case";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("contactPage");
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
  };
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
      <path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1" />
    </svg>
  );
}

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
    </svg>
  );
}

function YouTubeIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
      <polygon points="10 15 15 12 10 9 10 15" fill="currentColor" />
    </svg>
  );
}

export default async function ContactPage() {
  const t = await getTranslations("contactPage");

  const settingsRepo = new GeneralSettingsRepository();
  const settingsUseCase = new GetGeneralSettingsUseCase(settingsRepo);
  const settings = await settingsUseCase.execute();

  const footer = settings.footer;

  const channels: Array<{
    id: string;
    category: string;
    title: string;
    href: string;
    icon: React.ReactNode;
    actionLabel: string;
  }> = [];

  if (footer.showInstagram && footer.instagramUrl) {
    channels.push({
      id: "instagram",
      category: t("categoryInstagram"),
      title: footer.instagramHandle || "@gradsun.studio",
      href: footer.instagramUrl,
      icon: <InstagramIcon className="size-5" />,
      actionLabel: t("cardActionLink"),
    });
  }

  if (footer.showWhatsapp && footer.whatsappUrl) {
    const ownerName = footer.ownerName;
    const suffix = ownerName ? ` ${t("ownerSuffix", { owner: ownerName })}` : "";
    channels.push({
      id: "whatsapp",
      category: t("categoryWhatsapp"),
      title: `${footer.whatsappNumber || "+62 812-3456-7890"}${suffix}`,
      href: footer.whatsappUrl,
      icon: <WhatsAppIcon className="size-5" />,
      actionLabel: t("cardActionChat"),
    });
  }

  if (footer.showTiktok && footer.tiktokUrl) {
    channels.push({
      id: "tiktok",
      category: t("categoryTiktok"),
      title: footer.tiktokHandle || "@gradsun.studio",
      href: footer.tiktokUrl,
      icon: <TikTokIcon className="size-5" />,
      actionLabel: t("cardActionLink"),
    });
  }

  if (footer.showYoutube && footer.youtubeUrl) {
    channels.push({
      id: "youtube",
      category: t("categoryYoutube"),
      title: footer.youtubeHandle || "@gradsun.studio",
      href: footer.youtubeUrl,
      icon: <YouTubeIcon className="size-5" />,
      actionLabel: t("cardActionLink"),
    });
  }

  if (footer.showEmail && footer.email) {
    channels.push({
      id: "email",
      category: t("categoryEmail"),
      title: footer.email,
      href: `mailto:${footer.email}`,
      icon: <Mail className="size-5" />,
      actionLabel: t("cardActionEmail"),
    });
  }

  if (footer.showBasecamp && footer.basecampAddress) {
    channels.push({
      id: "basecamp",
      category: t("categoryBasecamp"),
      title: footer.basecampAddress,
      href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(footer.basecampAddress)}`,
      icon: <MapPin className="size-5" />,
      actionLabel: t("cardActionLocation"),
    });
  }

  return (
    <div className="flex-1 bg-background text-foreground py-10 sm:py-24 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-xl space-y-8 sm:space-y-12">
        {/* Editorial Header Section */}
        <div className="space-y-4">
          <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-muted-foreground font-semibold">
            {t("eyebrow")}
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-foreground leading-[1.1]">
            {t("title")}
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed pt-1">
            {t("subtitle")}
          </p>
        </div>

        {/* Social / Contact Cards Stack */}
        {channels.length > 0 ? (
          <div className="flex flex-col gap-3.5 w-full">
            {channels.map((channel) => (
              <a
                key={channel.id}
                href={channel.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative flex items-center justify-between gap-3 p-3.5 sm:p-4.5 rounded-xl border border-border bg-card hover:bg-muted/40 hover:border-border/80 transition-all duration-200"
              >
                <div className="flex items-center gap-3.5 sm:gap-4 min-w-0 flex-1">
                  {/* Boxed Icon */}
                  <div className="size-11 sm:size-12 rounded-lg border border-border bg-muted/30 flex items-center justify-center shrink-0 text-foreground group-hover:text-primary group-hover:border-primary/40 transition-colors">
                    {channel.icon}
                  </div>

                  {/* Channel Meta */}
                  <div className="space-y-0.5 min-w-0">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground block font-medium group-hover:text-primary transition-colors">
                      {channel.category}
                    </span>
                    <span className="text-sm sm:text-base font-semibold text-foreground tracking-tight block break-words">
                      {channel.title}
                    </span>
                  </div>
                </div>

                {/* External Action Cue */}
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground group-hover:text-foreground transition-colors pr-1 shrink-0">
                  <span className="hidden sm:inline text-[11px] font-mono">
                    {channel.actionLabel}
                  </span>
                  <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </a>
            ))}
          </div>
        ) : (
          <div className="p-8 rounded-xl border border-dashed border-border bg-card text-center w-full">
            <p className="text-xs text-muted-foreground">{t("emptyChannels")}</p>
          </div>
        )}
      </div>
    </div>
  );
}
