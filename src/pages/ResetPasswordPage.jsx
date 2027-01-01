import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { getResetPasswordTokenFromURL, sendPasswordResetEmail, submitNewPassword } from "supertokens-web-js/recipe/emailpassword";
import { useAuthStore } from "@/stores/authStore";
import { AuthTitle } from "@/components/AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

export default function ResetPasswordPage() {
  const { t } = useTranslation();
  const { state } = useLocation();
  const { user, logout } = useAuthStore();
  const resetting = !!getResetPasswordTokenFromURL();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState(null);
  const label = resetting ? "emailAuth.reset" : "emailAuth.sendReset";

  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    const fields = new FormData(event.currentTarget);
    setError("");
    if (resetting && fields.get("password") !== fields.get("confirm")) {
      setError(t("emailAuth.mismatch"));
      return;
    }
    setPending(true);
    try {
      const result = resetting
        ? await submitNewPassword({ formFields: [{ id: "password", value: fields.get("password") }] })
        : await sendPasswordResetEmail({ formFields: [{ id: "email", value: fields.get("email").trim() }] });
      if (result.status === "FIELD_ERROR") {
        setError(result.formFields[0]?.error || t("browser.authFailed"));
      } else if (result.status === "RESET_PASSWORD_INVALID_TOKEN_ERROR") {
        setStatus("invalid");
      } else if (resetting) {
        setStatus("changed");
        if (user) await logout();
      } else {
        setStatus("requested");
      }
    } catch {
      setError(t("browser.authFailed"));
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <AuthTitle>{t(resetting ? "emailAuth.reset" : "emailAuth.forgot")}</AuthTitle>
      <p role="status" className="mt-3 text-sm leading-relaxed text-muted-foreground">
        {t(`emailAuth.${status || (resetting ? "choose" : "request")}`)}
      </p>
      {!status && (
        <form className="mt-6 grid gap-5" onSubmit={submit}>
          {resetting ? (
            <>
              <label className="grid gap-2 text-sm font-medium">
                {t("emailAuth.newPassword")}
                <Input type="password" name="password" required autoComplete="new-password" className="h-11 bg-card" />
              </label>
              <label className="grid gap-2 text-sm font-medium">
                {t("emailAuth.repeat")}
                <Input type="password" name="confirm" required autoComplete="new-password" className="h-11 bg-card" />
              </label>
            </>
          ) : (
            <label className="grid gap-2 text-sm font-medium">
              {t("auth.email")}
              <Input type="email" name="email" required autoComplete="email" className="h-11 bg-card" />
            </label>
          )}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="h-11" disabled={pending}>{pending && <Spinner />}{t(label)}</Button>
        </form>
      )}
      {status === "invalid" && (
        <Button asChild className="mt-5 w-full">
          <Link to="/auth/reset-password" replace state={state} onClick={() => setStatus(null)}>{t("emailAuth.forgot")}</Link>
        </Button>
      )}
      <Button asChild variant="ghost" className="mt-4 w-full">
        <Link to="/login" replace state={state}>{t("gen.log_in")}</Link>
      </Button>
    </>
  );
}
