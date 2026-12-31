import process from "node:process";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { pageMetadata, renderPage } from "./src/lib/seo.js";

// Use the same HTML head for local deep links and Vercel's production handler.
const seo = {
  name: "mcodex-seo",
  async transformIndexHtml(html, context) {
    const path = new URL(context.originalUrl || "/", "http://localhost").pathname;
    const env = context.server?.config.env;
    return renderPage(html, await pageMetadata(path, { api: env?.VITE_SERVER_URL, cdn: env?.VITE_CDN_URL }));
  },
};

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

export default defineConfig(({ mode }) => ({
  define: { "import.meta.env.VERCEL_HOSTED": JSON.stringify(process.env.VERCEL === "1") },
  optimizeDeps: { entries: ["index.html"] },
  server: {
    proxy: {
      "/sitemap.xml": {
        target: loadEnv(mode, ".").VITE_SERVER_URL || "http://localhost:3000",
        changeOrigin: true,
      },
    },
  },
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
    seo,
    extraApi,
    react(),
    tailwindcss()
  ],
}));
