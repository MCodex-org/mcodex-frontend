import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link2 } from "lucide-react";
import { useAuthStore } from "@/stores/authStore";
import { AuthTitle } from "./AuthLayout";
import { Button } from "./ui/button";
import { Spinner } from "./ui/spinner";

export default function ProfileLink({ confirm = false }) {
  const { t } = useTranslation();
  const { profile, pendingLink, startLink, confirmLink, cancelLink, logout } = useAuthStore();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function run(action) {
    setBusy(true);
    setFailed(false);
    try {
      await action();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  const methods = { google: "Google", github: "GitHub", emailpassword: t("auth.password") };
  return (
    <>
      <AuthTitle>{t("auth.link_title")}</AuthTitle>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
        {confirm
          ? t("auth.link_confirm", { method: methods[pendingLink.method], username: profile.username })
          : t("auth.link_intro")}
      </p>
      {failed && <p role="alert" className="mt-4 text-sm text-destructive">{t("auth.link_failed")}</p>}
      <div className="mt-6 grid gap-3">
        <Button className="h-11" disabled={busy} onClick={() => run(confirm ? confirmLink : startLink)}>
          {busy ? <Spinner aria-label={t("browser.loading")} /> : <Link2 />}
          {t(confirm ? "auth.link_title" : "gen.log_in")}
        </Button>
        <Button variant="ghost" disabled={busy} onClick={() => run(confirm ? cancelLink : logout)}>
          {t(confirm ? "browser.cancel" : "gen.log_out")}
        </Button>
      </div>
    </>
  );
}
