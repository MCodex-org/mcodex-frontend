// Keep the one-time proof in this tab across the provider redirect. Never put
// it in a URL, OAuth state, or persistent local storage.
const key = "mcodex.profileLink";

export function readProfileLink() {
  try {
    const link = JSON.parse(sessionStorage.getItem(key));
    if (link?.expires > Date.now() && /^[a-f0-9]{64}$/.test(link.token) &&
        ["emailpassword", "google", "github"].includes(link.method)) return link;
    sessionStorage.removeItem(key);
  } catch {
    // Normal sign-in still works when browser storage is unavailable.
  }
  return null;
}

export function saveProfileLink({ token, method }) {
  const link = { token, method, expires: Date.now() + 10 * 60 * 1000 };
  sessionStorage.setItem(key, JSON.stringify(link));
  return link;
}

export function clearProfileLink() {
  sessionStorage.removeItem(key);
}
