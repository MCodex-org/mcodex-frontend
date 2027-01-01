import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import router from "./router";
import { headTags, pageMetadata } from "./lib/seo";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { useAuthStore } from "./stores/authStore";
import { useMetaStore } from "./stores/metaStore";
import axios from "axios";
import "./index.css";
import { Loading } from "./components/ui/loading";
import { Analytics } from "@vercel/analytics/react";

// The server renders the first head. React owns titles after the router mounts.
let currentPath = window.location.pathname;
let navigation;
router.subscribe(({ location }) => {
  if (location.pathname === currentPath) return;
  currentPath = location.pathname;
  navigation?.abort();
  navigation = new AbortController();
  const { signal } = navigation;
  document.head.querySelectorAll("[data-seo]").forEach(tag => tag.remove());
  pageMetadata(currentPath, {
    api: import.meta.env.VITE_SERVER_URL, cdn: import.meta.env.VITE_CDN_URL, signal,
  }).then(page => {
    if (!signal.aborted) document.head.insertAdjacentHTML("beforeend", headTags(page));
  });
});

axios.defaults.withCredentials = true;
axios.interceptors.response.use(undefined, error => {
  if (error.response?.data?.claimValidationErrors?.some(claim => claim.id === "st-ev")) {
    useAuthStore.setState({ needsVerification: true, profile: null, profileError: false, linkRequired: false });
  }
  if (error.response?.data?.code === "ACCOUNT_BANNED") {
    useAuthStore.setState({ banned: true, profile: null });
  }
  return Promise.reject(error);
});
const root = createRoot(document.getElementById("root"));
root.render(<Loading className="min-h-dvh bg-background" />);
await Promise.all([
  useAuthStore.getState().initialize(),
  useMetaStore.getState().fetchMetaData(),
]);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: Infinity
    }
  }
});

document.head.querySelector("title[data-seo]")?.remove();
root.render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      {import.meta.env.VITE_QUERY_DEVTOOLS === "true" && <ReactQueryDevtools />}
    </QueryClientProvider>
    {import.meta.env.VERCEL_HOSTED && !currentPath.startsWith("/auth/") && <Analytics />}
  </StrictMode>
);
