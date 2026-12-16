import { defineConfig } from "vite";
import preact from "@preact/preset-vite";

// base "./" lets the built app be served from / or from /owner/ (demo server).
export default defineConfig({
  plugins: [preact()],
  base: "./",
  server: {
    port: 5174,
    fs: { allow: [".."] },
  },
  build: {
    outDir: "dist",
  },
});
