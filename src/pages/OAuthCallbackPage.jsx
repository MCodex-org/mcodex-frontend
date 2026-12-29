import { useEffect, useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AuthTitle } from "@/components/AuthLayout";
import AuthGuard from "@/components/AuthGuard";
import { Button } from "@/components/ui/button";
import { Loading } from "@/components/ui/loading";
import { useAuthStore } from "@/stores/authStore";
import { returnPath } from "@/lib/authRedirect";

export default function OAuthCallbackPage() {
  const { t } = useTranslation();
  const handleOAuthCallback = useAuthStore(state => state.handleOAuthCallback);
  const [result, setResult] = useState(null);
  const attempt = useRef(null);

  useEffect(() => {
    // A provider code is single-use, including when StrictMode replays this effect.
    attempt.current ??= handleOAuthCallback();
    attempt.current.then(setResult);
  }, [handleOAuthCallback]);

  if (!result) return <Loading />;
  const returnTo = returnPath(result.returnTo);
  if (result.success) return (
    <AuthGuard mode="guest" returnTo={returnTo}>
      <Navigate to="/login" replace state={{ returnTo }} />
    </AuthGuard>
  );
  return (
    <>
      <AuthTitle>{t("browser.signInFailed")}</AuthTitle>
      <p role="alert" className="my-5 text-muted-foreground">{t("browser.authFailed")}</p>
      <Button asChild>
        <Link to="/login" replace state={{ returnTo }}>{t("browser.retry")}</Link>
      </Button>
    </>
  );
}
