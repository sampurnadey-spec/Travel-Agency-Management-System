import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: "./",
  // `npm run build` writes the finished site to ../app, which XAMPP serves.
  build: { outDir: "../app", emptyOutDir: true },
  // `npm run dev` forwards API calls to Apache so the login cookie keeps working.
  server: { proxy: { "/travel-agency": "http://localhost" } },
});
