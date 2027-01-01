import { useEffect, useRef, useState } from "react";
import { CalendarDays, UserRoundCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { UserAvatar, VerifiedBadge } from "./UserAvatar";
import { DiscordIcon } from "./Brand";
import { ContactLink } from "./SiteLinks";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "./ui/dialog";

function ClaimProfile({ username }) {
  const { t } = useTranslation();
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm"><UserRoundCheck />{t("staff.claim")}</Button>
      </DialogTrigger>
      <DialogContent className="grid-cols-1">
        <DialogTitle className="pr-6 wrap-anywhere">{t("staff.claim")} · @{username}</DialogTitle>
        <DialogDescription className="wrap-anywhere">{t("staff.claimHint", { username })}</DialogDescription>
        <div className="grid gap-4 rounded-xl border border-border bg-card p-4 text-sm">
          <ContactLink />
          <a href={import.meta.env.VITE_DISCORD_INVITE_URL} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-2 font-medium hover:text-highlight">
            <DiscordIcon className="size-4 text-highlight" />{t("gen.discord_server")}
          </a>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ProfileHeader({ profile, children }) {
  const { t, i18n } = useTranslation();
  const name = profile.display_name || profile.username;
  const bio = profile.about?.trim();
  const joined = profile.created_at && new Date(profile.created_at).toLocaleDateString(
    i18n.resolvedLanguage, { year: "numeric", month: "long" }
  );

  return (
    <header className="posts-hero profile-hero">
      <div className="page-width grid grid-cols-[minmax(0,1fr)_auto] items-center gap-y-3 py-6 sm:min-h-64 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-x-7 sm:gap-y-4 sm:py-12">
        <UserAvatar profile={profile}
          className="size-20 bg-card shadow-xl ring-4 ring-background sm:row-span-2 sm:size-28 lg:size-32 [&_[data-slot=avatar-fallback]]:text-3xl" />
        <div className={bio ? "max-sm:col-span-full sm:self-end" : "max-sm:col-span-full sm:row-span-2"}>
          <h1 className="flex items-center gap-2 text-[28px] leading-tight font-bold tracking-[-0.04em] sm:text-4xl lg:text-[42px]">
            <span className="wrap-anywhere">{name}</span>
            {profile.verified && <VerifiedBadge className="size-5 sm:size-6" />}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-foreground/75 sm:mt-2">
            <span className="font-medium wrap-anywhere">@{profile.username}</span>
            {profile.staff_created && <span className="rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-highlight">
              {t("staff.created")}
            </span>}
            {profile.staff_created && <ClaimProfile username={profile.username} />}
            {joined && !profile.staff_created && (
              <time dateTime={profile.created_at} className="flex items-center gap-1.5 max-sm:text-xs sm:border-l sm:border-input sm:pl-4">
                <CalendarDays className="size-4 shrink-0" />{t("browser.joined", { date: joined })}
              </time>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 max-sm:col-start-2 max-sm:row-start-1 sm:row-span-2">
          {children}
        </div>
        {bio && <Biography bio={bio} />}
      </div>
    </header>
  );
}

function Biography({ bio }) {
  const { t } = useTranslation();
  const preview = useRef(null);
  const [truncated, setTruncated] = useState(false);

  useEffect(() => {
    const element = preview.current;
    const observer = new ResizeObserver(() => setTruncated(element.scrollHeight > element.clientHeight));
    observer.observe(element);
    return () => observer.disconnect();
  }, [bio]);
  return (
    <div className="col-span-full max-w-xl text-sm leading-relaxed wrap-anywhere sm:col-span-1 sm:col-start-2 sm:self-start sm:text-[15px]">
      <p ref={preview} className="line-clamp-3 whitespace-pre-wrap">{bio}</p>
      {truncated && (
        <Dialog>
          <DialogTrigger className="mt-1 cursor-pointer font-medium text-highlight capitalize hover:underline">{t("profile.more")}</DialogTrigger>
          <DialogContent aria-describedby={undefined} className="grid-cols-1">
            <DialogTitle>{t("profile.about_me")}</DialogTitle>
            <p className="text-sm leading-relaxed whitespace-pre-wrap wrap-anywhere">{bio}</p>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
