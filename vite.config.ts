import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

// Large libraries that only some actions need (PDFs, or features of jsPDF the
// app does not use). They are kept on the device when first used.
const ON_DEMAND = ["jspdf.es.min", "html2canvas", "index.es", "purify.es"];

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // Only production builds have the service worker (src/pwa registers it).
    VitePWA({
      injectRegister: false,
      registerType: "prompt",
      manifest: {
        id: "/",
        name: "Dondzisa · Gestão",
        short_name: "Dondzisa",
        description:
          "Gestão de centros de explicação: estudantes, turmas, presenças, avaliações e mensalidades.",
        lang: "pt-MZ",
        start_url: "/dashboard",
        scope: "/",
        display: "standalone",
        background_color: "#f7f4f5",
        theme_color: "#D9123F",
        categories: ["education", "business"],
        icons: [
          { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "/icons/icon-maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
        shortcuts: [
          { name: "Estudantes", url: "/students" },
          { name: "Turmas", url: "/courses" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,woff2}", "assets/*.svg"],
        globIgnores: [
          "mockServiceWorker.js",
          "uploads/**",
          ...ON_DEMAND.map((name) => `assets/${name}-*.js`),
        ],
        // Every address is a route of the app; files are not.
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [/\/[^/]+\.[a-z0-9]+$/i],
        cleanupOutdatedCaches: true,
        // The first visit already works offline. Later versions wait until
        // the app puts them to use (src/pwa/updater.ts).
        clientsClaim: true,
        skipWaiting: false,
        // Only the app's own files. Data and student photos are private and
        // must not stay on the device.
        runtimeCaching: [
          {
            urlPattern: ({ url, sameOrigin }) =>
              sameOrigin && /^\/assets\/.+-[\w-]{8}\.js$/.test(url.pathname),
            handler: "CacheFirst",
            options: {
              cacheName: "on-demand",
              expiration: { maxEntries: 20, purgeOnQuotaError: true },
            },
          },
        ],
      },
    }),
  ],
});
