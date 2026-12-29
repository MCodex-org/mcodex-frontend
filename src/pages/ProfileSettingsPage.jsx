import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import ProfileSettings from "@/components/ProfileSettings";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/authStore";

export default function ProfileSettingsPage() {
  const { t } = useTranslation();
  const profile = useAuthStore(state => state.profile);

  return (
    <div className="mc-ui profile-settings min-h-[calc(100dvh-4rem)] bg-background text-foreground">
      <title>{t("browser.profileSettings") + " · MCodex"}</title>
      <div className="page-width max-w-[1080px] pt-6 pb-16 sm:pt-10">
        <Link to="/dashboard" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-highlight">
          <ArrowLeft className="size-4" />{t("gen.dashboard")}
        </Link>
        <div className="mt-4 mb-6 flex items-center justify-between gap-3 sm:mb-8">
          <h1 className="text-3xl font-bold tracking-[-0.04em] sm:text-[40px] sm:leading-tight">
            {t("browser.profileSettings")}<span aria-hidden className="ml-1 inline-block size-[0.17em] bg-primary" />
          </h1>
          <Button asChild variant="outline">
            <Link to={`/u/${encodeURIComponent(profile.username)}`} aria-label={t("browser.viewProfile")} title={t("browser.viewProfile")}>
              <span className="hidden sm:inline">{t("browser.viewProfile")}</span><ArrowUpRight />
            </Link>
          </Button>
        </div>
        <ProfileSettings key={profile.id} profile={profile} />
      </div>
    </div>
  );
}
