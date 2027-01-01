import { useState } from "react";
import { AtSign, ArrowRight, LogOut } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AuthTitle } from "@/components/AuthLayout";
import { UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useAuthStore } from "@/stores/authStore";
import { profileErrors } from "@/lib/profile";

export default function CreateProfilePage() {
  const { t } = useTranslation();
  const { createProfile, logout } = useAuthStore();
  const [draft, setDraft] = useState({ display_name: "", username: "" });
  const [pending, setPending] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState(null);
  const errors = submitted ? profileErrors(draft) : {};
  if (error === "browser.usernameTaken") errors.username = error;

  function change(event) {
    const { name, value } = event.target;
    setDraft(prev => ({ ...prev, [name]: name === "username" ? value.toLowerCase() : value }));
    if (name === "username" || error !== "browser.usernameTaken") setError(null);
  }

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setSubmitted(true);
    const invalid = Object.keys(profileErrors(draft))[0];
    if (invalid) {
      form.elements.namedItem(invalid).focus();
      return;
    }
    setPending("create");
    const result = await createProfile({ ...draft, display_name: draft.display_name.trim() });
    setPending(null);
    if (!result.success) {
      setError(result.code === "23505" ? "browser.usernameTaken" : "browser.createFailed");
      if (result.code === "23505") form.elements.username.focus();
    }
  }

  async function signOut() {
    setPending("logout");
    try {
      await logout();
    } catch {
      setError("browser.authFailed");
      setPending(null);
    }
  }

  return (
    <>
      <AuthTitle>{t("create_profile.complete_your_profile")}</AuthTitle>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">{t("browser.publicName")}</p>
      <div className="mt-6 flex items-center gap-3 rounded-xl border border-border bg-card p-4">
        <UserAvatar profile={draft} className="size-12 [&_[data-slot=avatar-fallback]]:text-lg" />
        <div className="min-w-0 wrap-anywhere">
          <p className="font-semibold">{draft.display_name.trim() || t("gen.display_name")}</p>
          <p className="text-sm text-muted-foreground">@{draft.username || t("gen.username").toLowerCase()}</p>
        </div>
      </div>
      <form className="mt-6" onSubmit={submit} noValidate>
        <fieldset disabled={!!pending} className="grid min-w-0 gap-5">
          <div className="space-y-2">
            <label className="block text-sm font-medium" htmlFor="display_name">{t("gen.display_name")}</label>
            <Input id="display_name" name="display_name" maxLength={30} autoComplete="nickname" required
              className="h-11 rounded-lg bg-card" value={draft.display_name} onChange={change}
              aria-invalid={!!errors.display_name} aria-describedby="display-hint" />
            <p id="display-hint" className={errors.display_name ? "text-sm text-destructive" : "text-[13px] text-muted-foreground"}>
              {t("browser.nameLength")}
            </p>
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium" htmlFor="username">{t("gen.username")}</label>
            <div className="relative">
              <AtSign aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input id="username" name="username" maxLength={30} autoCapitalize="none" spellCheck={false} required
                autoComplete="username" className="h-11 rounded-lg bg-card pl-9" value={draft.username} onChange={change}
                aria-invalid={!!errors.username} aria-describedby="username-hint" />
            </div>
            <p id="username-hint" aria-live="polite" className={errors.username ? "text-sm text-destructive" : "text-[13px] text-muted-foreground"}>
              {t(errors.username || "browser.usernameHelp")}
            </p>
          </div>
          {error === "browser.usernameTaken" && (
            <p className="text-sm text-muted-foreground">{t("staff.signupHint")}</p>
          )}
          {error && !errors.username && <p role="alert" className="text-sm text-destructive">{t(error)}</p>}
          <Button type="submit" className="h-11 text-[15px]">
            {t("create_profile.create_profile")}
            {pending === "create" ? <Spinner aria-label={t("browser.loading")} /> : <ArrowRight />}
          </Button>
          <Button type="button" variant="ghost" className="justify-self-center text-muted-foreground" onClick={signOut}>
            {pending === "logout" ? <Spinner aria-label={t("browser.loading")} /> : <LogOut />}{t("gen.log_out")}
          </Button>
        </fieldset>
      </form>
    </>
  );
}
