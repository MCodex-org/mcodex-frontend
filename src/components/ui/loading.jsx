import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { Spinner } from "./spinner";
import { Button } from "./button";

export function Loading({ className }) {
  const { t } = useTranslation();
  return (
    <div className={cn("mc-ui grid min-h-40 place-items-center", className)}>
      <Spinner aria-label={t("browser.loading")} className="size-7 text-primary" />
    </div>
  );
}

export function LoadFailure() {
  const { t } = useTranslation();
  return (
    <div role="alert" className="mc-ui flex min-h-40 flex-col items-center justify-center gap-3 text-center">
      <p>{t("site.loadFailed")}</p>
      <Button onClick={() => window.location.reload()}>{t("site.reload")}</Button>
    </div>
  );
}
