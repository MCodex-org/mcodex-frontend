import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import router from "./router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { useAuthStore } from "./stores/authStore";
import { useMetaStore } from "./stores/metaStore";
import axios from "axios";
import "./index.css";
import { Loading } from "./components/ui/loading";
import { Analytics } from "@vercel/analytics/react";

axios.defaults.withCredentials = true;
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

root.render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      {import.meta.env.VITE_QUERY_DEVTOOLS === "true" && <ReactQueryDevtools />}
    </QueryClientProvider>
    <Analytics />
  </StrictMode>
);
