import { createPath, Navigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "@/stores/authStore";
import { authRedirect } from "@/lib/authRedirect";
import { Loading } from "./ui/loading";
import { Button } from "./ui/button";

export default function AuthGuard({ children, mode = "protected", returnTo }) {
  const { t } = useTranslation();
  const { user, profile, authLoading, profileLoading, profileError, fetchProfile, logout } = useAuthStore();
  const location = useLocation();

  const height = mode === "protected" ? "min-h-[calc(100dvh-4rem)]" : "min-h-40";
  if (authLoading || profileLoading) return <Loading className={height} />;
  if (user && profileError) {
    return (
      <div role="alert" className={`mc-ui grid ${height} place-content-center justify-items-center gap-4 bg-background text-foreground`}>
        <p>{t("browser.profileFailed")}</p>
        <Button onClick={fetchProfile}>{t("browser.retry")}</Button>
        <Button variant="ghost" onClick={logout}>{t("gen.log_out")}</Button>
      </div>
    );
  }

  const destination = mode === "protected" ? createPath(location) : returnTo ?? location.state?.returnTo;
  const redirect = authRedirect(mode, user, profile, destination);
  return redirect ? <Navigate replace {...redirect} /> : children;
}
