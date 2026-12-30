import { useSyncExternalStore } from "react";
import { ArrowUp } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "./ui/button";

function subscribe(onScroll) {
  window.addEventListener("scroll", onScroll, { passive: true });
  return () => window.removeEventListener("scroll", onScroll);
}

export default function BackToTop({ mainRef }) {
  const { t } = useTranslation();
  const visible = useSyncExternalStore(subscribe, () => window.scrollY > 500);
  if (!visible) return null;

  function scrollToTop() {
    mainRef.current?.focus({ preventScroll: true });
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reducedMotion ? "instant" : "smooth" });
  }

  const label = t("site.backToTop");
  return (
    <div className="mc-ui back-to-top sticky z-10 h-0">
      <Button type="button" size="icon" aria-label={label} title={label} onClick={scrollToTop}
        className="absolute right-4 bottom-2.5 size-11 rounded-full shadow-lg shadow-black/20 sm:right-6 motion-safe:hover:-translate-y-0.5">
        <ArrowUp className="size-5" aria-hidden="true" />
      </Button>
    </div>
  );
}
