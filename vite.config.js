import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/**
 * Writes /precache.json listing every built JS and CSS file, so the service worker
 * can make every page available offline after the first visit.
 */
function precacheManifest() {
  return {
    name: "precache-manifest",
    apply: "build",
    generateBundle(_, bundle) {
      // The translation catalog is large and rarely needed, so it is fetched on demand, not precached.
      const files = Object.keys(bundle).filter((f) => /\.(js|css)$/.test(f) && !/bibleCatalog/.test(f)).map((f) => `/${f}`);
      this.emitFile({ type: "asset", fileName: "precache.json", source: JSON.stringify(files) });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), precacheManifest()],
});
