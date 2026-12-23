// @ts-check
import { defineConfig, fontProviders } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

// https://astro.build/config
export default defineConfig({
  site: "https://staytruemx.com",
  // Se descargan al compilar y se sirven desde el propio dominio.
  // global.css las usa por su cssVariable.
  fonts: [
    {
      provider: fontProviders.google(),
      name: "Inter",
      cssVariable: "--astro-inter",
      weights: ["400 700"],
      styles: ["normal"],
    },
    {
      provider: fontProviders.google(),
      name: "DM Serif Display",
      cssVariable: "--astro-dm-serif",
      styles: ["normal"],
      fallbacks: ["Georgia", "serif"],
    },
    {
      provider: fontProviders.google(),
      name: "Yellowtail",
      cssVariable: "--astro-yellowtail",
      styles: ["normal"],
      fallbacks: ["cursive"],
    },
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});