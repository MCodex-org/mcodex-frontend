// Return destinations come from router history or the current OAuth attempt.
export function returnPath(value) {
  const fallback = "/dashboard";
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) return fallback;
  try {
    const url = new URL(value, "https://mcodex.invalid");
    const path = decodeURIComponent(url.pathname);
    if (url.origin !== "https://mcodex.invalid" || path.startsWith("//") || path.includes("\\") ||
        /^\/(login|register|createprofile|auth)(\/|$)/i.test(path)) return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}

export function authRedirect(mode, user, profile, destination) {
  const returnTo = returnPath(destination);
  if (!user) {
    return mode === "guest" ? null : { to: "/login", state: { returnTo } };
  }
  if (!profile) {
    return mode === "setup" ? null : { to: "/createprofile", state: { returnTo } };
  }
  return mode === "protected" ? null : { to: returnTo };
}
