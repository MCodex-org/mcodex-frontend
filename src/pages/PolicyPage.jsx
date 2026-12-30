import { Cookie, FileText, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ContactLink, PolicyLinks } from "@/components/SiteLinks";
import { policies } from "@/i18n/policies";

const icons = { terms: FileText, privacy: ShieldCheck, cookies: Cookie };
const updated = new Date("2026-12-30T00:00:00Z");

export default function PolicyPage({ policy }) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage;
  const { intro, sections } = (policies[language] ?? policies.en)[policy];
  const Icon = icons[policy];
  const title = t("site." + policy);
  return (
    <div className="mc-ui page-width grid max-w-5xl items-start gap-8 pt-8 pb-16 sm:pt-14 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-16">
      <title>{title + " · MCodex"}</title>
      <aside className="text-sm lg:sticky lg:top-24">
        <h2 className="mb-3 hidden px-3 font-semibold lg:block">{t("site.policies")}</h2>
        <PolicyLinks className="gap-1 text-muted-foreground lg:flex-col [&>a]:rounded-lg [&>a]:px-3 [&>a]:py-2.5 [&>a]:font-medium [&>a]:hover:bg-muted [&>a[aria-current]]:bg-primary/10" />
        <div className="mt-5 hidden border-t border-border px-3 pt-5 lg:block"><ContactLink /></div>
      </aside>
      <article className="min-w-0">
        <header className="border-b border-border pb-7">
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-highlight"><Icon className="size-5" /></span>
            {t("site.updated", { date: updated.toLocaleDateString(language, { dateStyle: "long", timeZone: "UTC" }) })}
          </div>
          <h1 className="mt-5 text-3xl font-bold tracking-[-0.035em] text-balance sm:text-5xl">{title}</h1>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">{intro}</p>
        </header>
        {sections.map(([heading, ...paragraphs], index) => (
          <section key={heading} className="mt-8">
            <h2 className="flex items-baseline gap-3 text-xl font-semibold tracking-tight">
              <span aria-hidden className="font-mono text-sm text-highlight">{String(index + 1).padStart(2, "0")}</span>
              {heading}
            </h2>
            {paragraphs.map((text, i) => <p key={i} className="mt-3 leading-7 text-foreground/80 wrap-anywhere">{text}</p>)}
          </section>
        ))}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-5 text-sm">
          <h2 className="font-semibold">{t("site.contact")}</h2>
          <ContactLink />
        </div>
      </article>
    </div>
  );
}
