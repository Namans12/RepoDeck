import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const apiPort = process.env.API_PORT ?? "3001";

export default defineConfig({
  plugins: [react()],
  server: {
    // A fixed address lets Vite notice when another app already uses the port.
    host: "127.0.0.1",
    // The app calls /api on its own address, and Vite passes it to the API.
    proxy: { "/api": `http://127.0.0.1:${apiPort}` },
  },
});
