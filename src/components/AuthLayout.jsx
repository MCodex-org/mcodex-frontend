import { Suspense } from "react";
import { Loading } from "./ui/loading";
import { Outlet, ScrollRestoration } from "react-router-dom";
import { Brand } from "./Brand";
import { LanguageSelector, ThemeSwitch } from "./Preferences";
import { ContactLink, PolicyLinks } from "./SiteLinks";
import { useTranslation } from "react-i18next";

export default function AuthLayout() {
  const { t } = useTranslation();
  return (
    <main className="mc-ui auth-page relative isolate grid min-h-dvh bg-background text-foreground lg:grid-cols-[max(32rem,46%)_1fr]">
      <div className="flex min-w-0 flex-col">
        <header className="flex items-center justify-between gap-3 px-5 py-5 sm:px-10 sm:py-8">
          <Brand compact={false} />
          <div className="flex items-center gap-1">
            <ThemeSwitch />
            <LanguageSelector />
          </div>
        </header>
        <div className="flex flex-1 items-center justify-center px-6 pt-8 pb-12 sm:px-12">
          <div className="w-full max-w-[400px]">
            <Suspense fallback={<Loading />}>
              <Outlet />
            </Suspense>
          </div>
        </div>
        <footer className="grid justify-items-center gap-3 px-6 pb-6 text-center text-xs leading-relaxed text-muted-foreground">
          <PolicyLinks className="justify-center gap-x-3" />
          <ContactLink />
          <p className="max-w-md">{t("site.disclaimer")}</p>
        </footer>
      </div>
      <div className="posts-hero auth-art" aria-hidden="true" />
      <ScrollRestoration />
    </main>
  );
}

export function AuthTitle({ children }) {
  return (
    <>
      <title>{children + " · MCodex"}</title>
      <h1 className="text-[clamp(26px,8.5vw,32px)] leading-tight font-bold tracking-[-0.045em] text-balance sm:text-[38px]">
        <span className="relative pr-[0.28em] after:absolute after:right-0 after:bottom-[0.28em] after:size-[0.17em] after:bg-primary">{children}</span>
      </h1>
    </>
  );
}
