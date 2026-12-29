import { mediaUrl } from "@/lib/media";
import { UserRound } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";

export function VerifiedBadge({ className }) {
  const { t } = useTranslation();
  const label = t("browser.verified");
  return (
    <svg viewBox="0 0 24 24" role="img" aria-label={label}
      className={cn("size-4 shrink-0 fill-primary text-primary-foreground", className)}>
      <title>{label}</title>
      <path d="M10.5 1.4a3.2 3.2 0 0 1 3 0l7 3.8A3 3 0 0 1 22 7.8v8.4a3 3 0 0 1-1.5 2.6l-7 3.8a3.2 3.2 0 0 1-3 0l-7-3.8A3 3 0 0 1 2 16.2V7.8a3 3 0 0 1 1.5-2.6z" />
      <path d="m7.5 12 3 3 6-6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function UserAvatar({ profile, size, className, previewUrl, onPreviewError }) {
  return (
    <Avatar size={size} className={className}>
      {(previewUrl || profile?.avatar_url) && (
        <AvatarImage src={previewUrl || mediaUrl(profile.avatar_url)}
          onLoadingStatusChange={status => {
            if (previewUrl && status === "error") onPreviewError?.();
          }}
          className="object-cover" alt="" />
      )}
      <AvatarFallback>
        {profile?.display_name?.slice(0, 1).toUpperCase() || <UserRound className="size-4" />}
      </AvatarFallback>
    </Avatar>
  );
}
