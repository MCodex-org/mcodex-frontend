import { useState } from "react";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "@/stores/authStore";
import { returnPath } from "@/lib/authRedirect";
import { AuthTitle } from "./AuthLayout";
import { GoogleIcon, GitHubIcon } from "./ProviderIcons";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Spinner } from "./ui/spinner";

const providers = [
  { id: "google", name: "Google", icon: <GoogleIcon /> },
  { id: "github", name: "GitHub", icon: <GitHubIcon /> },
];

export default function AuthForm({ registering = false }) {
  const { t } = useTranslation();
  const { state } = useLocation();
  const returnTo = returnPath(state?.returnTo);
  const { authenticate, socialSignIn, pendingLink, cancelLink } = useAuthStore();
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(null);
  const [error, setError] = useState("");
  const visibilityLabel = t(visible ? "browser.hidePassword" : "browser.showPassword");

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending("email");
    setError("");
    try {
      const result = await authenticate(form.get("email").trim(), form.get("password"), registering);
      if (!result.success) {
        setError(result.code === "WRONG_CREDENTIALS_ERROR" ? t("browser.invalidLogin") : result.error || t("browser.authFailed"));
      }
    } catch {
      setError(t("browser.authFailed"));
    } finally {
      setPending(null);
    }
  }

  async function startProvider(provider) {
    setPending(provider);
    setError("");
    try {
      await socialSignIn(provider, returnTo);
    } catch {
      setError(t(`auth.error_${provider}_${registering ? "register" : "login"}`));
      setPending(null);
    }
  }

  return (
    <>
      <AuthTitle>{t(registering ? "auth.create_an_account" : "browser.welcomeBack")}</AuthTitle>
      <p className="mt-2 text-sm text-muted-foreground sm:text-[15px]">
        {pendingLink ? (
          <>
            {t("auth.link_sign_in")}{" "}
            <button type="button" className="font-medium text-highlight hover:underline" onClick={cancelLink}>
              {t("browser.cancel")}
            </button>
          </>
        ) : (
          <>
            {t(registering ? "auth.already_have_account" : "auth.new_to_mcodex")}{" "}
            <Link className="font-medium text-highlight hover:underline" replace state={{ returnTo }}
              to={registering ? "/login" : "/register"}>
              {t(registering ? "gen.log_in" : "auth.create_an_account")}
            </Link>
          </>
        )}
      </p>
      <form className="mt-8" onSubmit={submit} aria-busy={!!pending}>
        <fieldset disabled={!!pending} className="grid min-w-0 grid-cols-2 gap-3">
          {providers.map(({ id, name, icon }) => (
            <Button key={id} type="button" variant="outline" className="h-11"
              aria-label={t(`auth.${id}_sign_${registering ? "up" : "in"}`)} onClick={() => startProvider(id)}>
              {pending === id ? <Spinner aria-label={t("browser.loading")} /> : icon}{name}
            </Button>
          ))}
        </fieldset>
        <div className="my-6 flex items-center gap-4 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />{t("auth.or")}<span className="h-px flex-1 bg-border" />
        </div>
        <fieldset disabled={!!pending} className="grid min-w-0 gap-5">
          <div className="space-y-2">
            <label className="block text-sm font-medium" htmlFor="email">{t("auth.email")}</label>
            <div className="relative">
              <Mail aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input type="email" id="email" name="email" autoComplete="email" autoCapitalize="none" spellCheck={false}
                required className="h-11 rounded-lg bg-card pl-10" placeholder="you@example.com" />
            </div>
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium" htmlFor="password">{t("auth.password")}</label>
            <div className="relative">
              <LockKeyhole aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input type={visible ? "text" : "password"} id="password" name="password" required
                autoComplete={registering ? "new-password" : "current-password"}
                className="h-11 rounded-lg bg-card pr-12 pl-10" placeholder="••••••••" />
              <Button type="button" size="icon-sm" variant="ghost" aria-label={visibilityLabel} title={visibilityLabel}
                className="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground" onClick={() => setVisible(!visible)}>
                {visible ? <EyeOff /> : <Eye />}
              </Button>
            </div>
          </div>
          {!registering && (
            <Link className="-mt-2 justify-self-end text-sm font-medium text-highlight hover:underline"
              state={{ returnTo }} to="/auth/reset-password">{t("emailAuth.forgot")}</Link>
          )}
          {error && <p role="alert" className="text-sm text-destructive wrap-anywhere">{error}</p>}
          <Button type="submit" className="mt-1 h-11 text-[15px]" disabled={!!pending}>
            {t(registering ? "gen.register" : "gen.log_in")}
            {pending === "email" ? <Spinner aria-label={t("browser.loading")} /> : <ArrowRight />}
          </Button>
        </fieldset>
      </form>
    </>
  );
}
