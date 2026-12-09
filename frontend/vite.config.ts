import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// in development the backend runs on port 8000.
// changeOrigin stays false so the login redirect comes back to this port
const backend = { target: "http://localhost:8000", changeOrigin: false };

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": backend,
      "/auth": backend,
    },
  },
});
