import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "prompt",
      injectRegister: "script",
      manifest: {
        name: "Cereza Club",
        short_name: "Cereza Club",
        theme_color: "#6bd9ff",
        background_color: "#fff5cc",
        display: "fullscreen",
        icons: [192, 512].map((n) => ({
          src: "/icon" + n + ".png",
          sizes: n + "x" + n,
          type: "image/png",
        })),
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 6000000,
        globPatterns: ["**/*.{html,js,css,woff2,webp,svg,png}"],
      },
    }),
  ],
});
