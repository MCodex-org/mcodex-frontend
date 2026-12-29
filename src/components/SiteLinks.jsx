import { Mail } from "lucide-react";
import { useTranslation } from "react-i18next";
import { NavLink } from "react-router-dom";
import { cn } from "@/lib/utils";

const email = "contact@mcodex.org";

export function ContactLink() {
  const { t } = useTranslation();
  return (
    <a href={"mailto:" + email} title={t("site.contact")}
      className="inline-flex items-center gap-2 font-medium text-foreground hover:text-highlight">
      <Mail className="size-4 shrink-0 text-highlight" />{email}
    </a>
  );
}

export function PolicyLinks({ className }) {
  const { t } = useTranslation();
  return (
    <nav aria-label={t("site.policies")} className={cn("flex flex-wrap gap-x-5 gap-y-2", className)}>
      {["terms", "privacy", "cookies"].map(key => (
        <NavLink key={key} to={"/" + key} className="hover:text-highlight aria-[current=page]:text-highlight">
          {t("site." + key)}
        </NavLink>
      ))}
    </nav>
  );
}
