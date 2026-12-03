import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { versionInfo, versionPlugin } from "./vite.version.mjs";
import { LEAN_PATH } from "./src/leanPaths.js";

// App.jsx is loaded lazily (src/Root.jsx) so the trial door does not download the signed-in shell. Everywhere else needs it at
// once, so index.html preloads App's chunk and the chunks it imports, for every path that is not the trial: the two arrive
// together instead of one after the other. Build only; the dev server has no chunks.
function preloadApp() {
  return {
    name: "mcz-preload-app",
    transformIndexHtml: {
      order: "post",
      handler(html, ctx) {
        if (!ctx.bundle) return html;
        const chunks = Object.values(ctx.bundle).filter((c) => c.type === "chunk");
        const isApp = (id) => !!id && id.replace(/\\/g, "/").endsWith("/src/App.jsx");
        const app = chunks.find((c) => isApp(c.facadeModuleId) || (c.moduleIds || Object.keys(c.modules || {})).some(isApp));
        const entry = chunks.find((c) => c.isEntry);
        if (!app || !entry) return html;
        const have = new Set([entry.fileName, ...(entry.imports || [])]);
        const files = [app.fileName, ...(app.imports || [])].filter((f) => !have.has(f));
        const script = `<script>(function(){if(${LEAN_PATH}.test(location.pathname))return;${JSON.stringify(files.map((f) => "/" + f))}.forEach(function(h){var l=document.createElement("link");l.rel="modulepreload";l.crossOrigin="";l.href=h;document.head.appendChild(l)})})()</script>`;
        return html.replace("</head>", `    ${script}\n  </head>`);
      },
    },
  };
}

const VERSION = versionInfo();

export default defineConfig({
  plugins: [react(), versionPlugin(VERSION), preloadApp()],
  // Module workers: the mastering worker loads its MP3 encoder on first use.
  worker: { format: "es" },
  define: { __MCZ_VERSION__: JSON.stringify(VERSION) },
  server: { port: 5173 },
});
