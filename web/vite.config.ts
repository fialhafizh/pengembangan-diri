/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: "/pengembangan-diri/",
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["apple-touch-icon.png"],
      manifest: {
        name: "Pengembangan Diri",
        short_name: "Pengembangan Diri",
        description: "Latihan tes potensi, Tes IQ, simulasi SKD CPNS, DISC, dan MBTI.",
        lang: "id",
        start_url: "/pengembangan-diri/",
        scope: "/pengembangan-diri/",
        display: "standalone",
        background_color: "#f6f7fb",
        theme_color: "#f6f7fb",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        // Kerangka aplikasi + manifest data di-precache; bank soal (±8 MB)
        // disimpan saat pertama dibuka, lalu diperbarui di latar belakang.
        globPatterns: ["**/*.{js,css,html,woff2}", "icon-*.png", "data/manifest.json"],
        globIgnores: ["data/bank/**", "data/cpns/**", "data/img/**", "data/personality/**"],
        navigateFallback: "index.html",
        // Situs Ibadah & Produktif di /pengembangan-diri/ibadah/ punya service worker sendiri: jangan dibajak.
        navigateFallbackDenylist: [/^\/pengembangan-diri\/ibadah(\/|$)/],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes("/pengembangan-diri/data/"),
            handler: "StaleWhileRevalidate",
            options: { cacheName: "pd-data", expiration: { maxEntries: 2000 } },
          },
        ],
      },
    }),
  ],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/**/*.test.{ts,tsx}"],
  },
});
