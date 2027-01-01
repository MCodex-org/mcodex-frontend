import { useCallback, useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { MailCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  getEmailVerificationTokenFromURL, isEmailVerified, sendVerificationEmail, verifyEmail,
} from "supertokens-web-js/recipe/emailverification";
import { useAuthStore } from "@/stores/authStore";
import { returnPath } from "@/lib/authRedirect";
import { AuthTitle } from "@/components/AuthLayout";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

export default function VerifyEmailPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = returnPath(location.state?.returnTo);
  const { user, needsVerification, initialize, logout } = useAuthStore();
  const token = getEmailVerificationTokenFromURL();
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const sent = useRef(false);
  const running = useRef(false);

  const run = useCallback(async action => {
    if (running.current) return;
    running.current = true;
    setPending(true);
    setError(null);
    try {
      if (action === "logout") {
        await logout();
      } else if (action === "send") {
        const result = await sendVerificationEmail();
        if (result.status === "OK") {
          setMessage("emailAuth.sent");
          setSeconds(60);
          return;
        }
      } else if (action === "confirm") {
        // Only a deliberate click should consume the link, never a mail scanner.
        const result = await verifyEmail();
        if (result.status !== "OK") {
          setError("emailAuth.invalid");
          return;
        }
        if (!user) {
          setMessage("emailAuth.verified");
          return;
        }
      } else if (!(await isEmailVerified()).isVerified) {
        if (action === "check") setError("emailAuth.waiting");
        return;
      }
      // Reload the current session's profile and permissions. A link may have
      // been opened in a different tab or for a different signed-in user.
      if (action !== "logout") await initialize();
      navigate("/login", { replace: true, state: { returnTo } });
    } catch {
      setError("browser.authFailed");
    } finally {
      running.current = false;
      setPending(false);
    }
  }, [user, initialize, logout, navigate, returnTo]);

  useEffect(() => {
    if (token || !user || !needsVerification) return;
    if (!sent.current) {
      sent.current = true;
      run("send");
    }
    const refresh = () => run("focus");
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [token, user, needsVerification, run]);

  useEffect(() => {
    if (!seconds) return;
    const timer = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  if (!token && !pending && (!user || !needsVerification)) {
    return <Navigate to="/login" replace state={{ returnTo }} />;
  }
  const complete = message === "emailAuth.verified";
  const invalid = error === "emailAuth.invalid";
  return (
    <>
      <MailCheck className="mb-5 size-9 text-highlight" aria-hidden />
      <AuthTitle>{t(complete ? "emailAuth.verified" : "emailAuth.verify")}</AuthTitle>
      {!complete && !invalid && (
        <p role="status" className="mt-3 text-sm leading-relaxed text-muted-foreground">
          {t(token ? "emailAuth.confirm" : message ?? "emailAuth.required")}
        </p>
      )}
      {error && <p role="alert" className="mt-4 text-sm text-destructive">{t(error)}</p>}
      <div className="mt-6 grid gap-3">
        {complete || invalid ? (
          <Button asChild><Link replace to="/login" state={{ returnTo }}>{t("gen.log_in")}</Link></Button>
        ) : token ? (
          <Button disabled={pending} onClick={() => run("confirm")}>
            {pending && <Spinner />}{t("emailAuth.verify")}
          </Button>
        ) : (
          <>
            <Button disabled={pending} onClick={() => run("check")}>
              {pending && <Spinner />}{t("emailAuth.check")}
            </Button>
            <Button variant="outline" disabled={pending || seconds > 0} onClick={() => run("send")}>
              {t("emailAuth.resend")}{seconds > 0 && ` (${seconds}s)`}
            </Button>
          </>
        )}
        {user && <Button variant="ghost" disabled={pending} onClick={() => run("logout")}>{t("gen.log_out")}</Button>}
      </div>
    </>
  );
}
