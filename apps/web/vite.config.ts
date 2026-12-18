import { fileURLToPath } from "node:url";

import solid from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { fileRoutes } from "filesystem-routing/vite";
import { defineConfig, lazyPlugins } from "vite-plus";

export default defineConfig({
  // `~/` imports, defined once in tsconfig.json.
  resolve: { tsconfigPaths: true },
  // Turnkey streaming SSR: no index.html and no entry files — the plugin
  // generates the entries around src/App.tsx, wrapped in src/Document.tsx.
  // `vite build` emits client assets to dist/client and the request handler
  // to dist/server, plus the Node server (dist/server/node.js) `npm start` runs.
  plugins: lazyPlugins(() => [
    solid({
      start: {
        middleware: "./src/middleware.ts",
        // Emit dist/server/node.js: a ready-to-run Node server (static
        // assets + the handler). Other platforms import dist/server/server.js.
        nodeServer: true,
        // Typed env is on by convention: ./env.ts is probed automatically.
        // (Set the top-level `env: false` option to opt out.)
      },
      // Set to false for a static shell + API server: pages render on the
      // client while server functions, sessions, and API routes keep working.
      ssr: true,
      // Dev-only: capture control at /__solid/diagnostics (see AGENTS.md).
      diagnostics: true,
      // The serverSetup module runs in the handler graph before any dispatch:
      // it registers the router's single-flight collector.
      serverFunctions: { serverSetup: "./src/server-config.ts" },
      // `extensions` makes @solidjs/vite-plugin also compile the `?pick=` route
      // modules the fileRoutes plugin emits (their ids end in a query string).
      extensions: [".jsx", ".tsx"],
    }),
    // `httpMethods` also scans route modules for GET/POST/... exports (API
    // routes); handler modules never enter the client bundle.
    fileRoutes({ httpMethods: true, types: true }),
    tailwindcss(),
  ]),
  // The Claude preview pane sets PORT to the port it opens. Take exactly that one:
  // counting up from a busy port could leave the preview on another session's server.
  server: {
    port: Number(process.env.PORT) || 3000,
    strictPort: Boolean(process.env.PORT),
  },
  // solid-sonner ships Solid source under the "solid" export condition; the
  // server must compile it too, or SSR loads its browser build and throws.
  ssr: { noExternal: ["solid-sonner"] },
  test: {
    globals: false,
    // Workers are reused across test files, which about halves the run. State a
    // test leaves behind can reach another file: see AGENTS.md, Tests.
    isolate: false,
    setupFiles: ["./vitest-setup.ts"],
    // Two projects because they need different halves of the framework:
    // component tests run in a DOM against the browser build, server-runtime
    // tests (the session suite) run in node against the real server build.
    projects: [
      {
        extends: true,
        test: {
          name: "client",
          environment: "jsdom",
          include: ["src/**/*.test.tsx", "src/components/**/*.test.ts", "src/lib/**/*.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "server",
          // environment:'node' projects get the server posture from the
          // plugin automatically (server conditions, framework inlined).
          environment: "node",
          include: ["src/server/**/*.test.ts"],
          alias: [
            // Tests run outside the turnkey server: the plugin's env module
            // is stubbed with the same contract (live process.env reads).
            {
              find: "virtual:solid-env/server",
              replacement: fileURLToPath(new URL("./vitest-env-server-stub.ts", import.meta.url)),
            },
          ],
        },
      },
    ],
  },
  build: {
    target: "esnext",
    assetsInlineLimit: 0,
  },
});
