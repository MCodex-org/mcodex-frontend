import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Local development only. Forward public Extra reads without any browser cookies or auth headers.
const extraApi = {
  name: "local-extra-api",
  configureServer(server) {
    server.middlewares.use("/__extra", async (req, res) => {
      const resource = /^\/(details|files)\/(minemev|redenmc|choculaterie)\/[\w-]+\/$/;
      const pathname = req.url.split("?")[0];
      if (req.method !== "GET" || (pathname !== "/search" && !resource.test(pathname))) {
        res.writeHead(404).end();
        return;
      }
      const controller = new AbortController();
      res.once("close", () => controller.abort());
      try {
        const response = await fetch("https://minemev.com/api" + req.url, {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]), redirect: "error",
        });
        const data = await response.json();
        res.writeHead(response.status, { "Content-Type": "application/json" }).end(JSON.stringify(data));
      } catch {
        res.writeHead(502).end();
      }
    });
  },
};

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  build: {
    rollupOptions: {
      output: {
        // Cache the framework and session SDK independently of application changes.
        manualChunks: {
          react: ["react", "react-dom/client", "react-router-dom"],
          auth: ["supertokens-web-js"],
        },
      },
    },
  },
  plugins: [
    extraApi,
    react(),
    tailwindcss()
  ],
});
