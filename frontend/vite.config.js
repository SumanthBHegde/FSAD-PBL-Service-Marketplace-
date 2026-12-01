import { defineConfig } from "vite";

// Forward /api calls to the backend so the auth cookie works without CORS.
export default defineConfig({
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:5000",
        // If the backend stops in the middle of a response (for example an /api/events stream
        // during a restart), close the browser's side too, so EventSource notices and reconnects.
        configure: (proxy) => proxy.on("proxyRes", (proxyRes, req, res) => {
          proxyRes.on("close", () => { if (!proxyRes.complete) res.destroy(); });
        })
      }
    }
  }
});
