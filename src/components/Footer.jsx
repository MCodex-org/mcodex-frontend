import { useTranslation } from "react-i18next";
import { Brand, DiscordLink } from "./Brand";
import { ContactLink, PolicyLinks } from "./SiteLinks";

export default function Footer() {
  const { t } = useTranslation();
  return (
    <footer className="mc-ui border-t border-border bg-card text-sm text-muted-foreground">
      <div className="page-width py-7">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
          <Brand compact={false} />
          <PolicyLinks className="max-lg:order-last max-lg:w-full" />
          <div className="flex items-center gap-3"><ContactLink /><DiscordLink /></div>
        </div>
        <div className="mt-5 flex flex-col justify-between gap-3 border-t border-border pt-5 text-[13px] leading-relaxed lg:flex-row">
          <p>{t("site.disclaimer")}</p>
          <p className="shrink-0">© {new Date().getFullYear()} MCodex · {t("footer.all_rights_reserved")}</p>
        </div>
      </div>
    </footer>
  );
}
