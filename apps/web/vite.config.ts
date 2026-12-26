import { fileURLToPath } from "node:url";

import solid from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { fileRoutes } from "filesystem-routing/vite";
import { defineConfig, lazyPlugins } from "vite-plus";

// Set by the browser scripts below and in package.json. Without it, `vp test`
// and `vp run ready` skip the browser projects: they need an installed Chromium
// and take several times as long as all the other tests.
const browserTests = Boolean(process.env.BROWSER_TESTS);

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
    // Two projects because they need different halves of the framework:
    // component tests run in a DOM against the browser build, server-runtime
    // tests (the session suite) run in node against the real server build.
    // The browser tests are a third: see browserProject.
    projects: [
      {
        extends: true,
        test: {
          name: "client",
          environment: "jsdom",
          setupFiles: ["./vitest-setup.ts"],
          include: ["src/**/*.test.tsx", "src/components/**/*.test.ts", "src/lib/**/*.test.ts"],
          exclude: ["**/*.browser.test.tsx"],
        },
      },
      {
        extends: true,
        test: {
          name: "server",
          // environment:'node' projects get the server posture from the
          // plugin automatically (server conditions, framework inlined).
          environment: "node",
          setupFiles: ["./vitest-setup.ts"],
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
      ...(browserTests ? [await browserProject()] : []),
    ],
  },
  run: {
    tasks: {
      // Never cached: one writes the images the other compares with.
      "screenshots:save": {
        command: "BROWSER_TESTS=1 vp test --project screenshots --update",
        cache: false,
      },
      "screenshots:compare": {
        // The JSON is for scripts/screenshot-report.ts.
        command:
          "BROWSER_TESTS=1 vp test --project screenshots --reporter=default --reporter=json --outputFile.json=.vitest/screenshots.json",
        cache: false,
      },
    },
  },
  build: {
    target: "esnext",
    assetsInlineLimit: 0,
  },
});

// Real Chromium, for what jsdom can't do: focus, scrolling, touch, paint. A
// test's file name picks where it runs: `*.browser.test.tsx` on a desktop
// screen, `*.phone.browser.test.tsx` on a touch screen, and
// `*.screenshot.browser.test.tsx` for the screenshots.
async function browserProject() {
  const { playwright } = await import("vite-plus/test/browser-playwright");
  return {
    extends: true as const,
    test: {
      name: "browser",
      // Each file gets a fresh page: focus, scroll and touch are shared state.
      isolate: true,
      // Not vitest-setup.ts: its jsdom stubs would switch off the real thing.
      setupFiles: ["./vitest-browser-setup.ts"],
      browser: {
        enabled: true,
        headless: true,
        provider: playwright(),
        expect: {
          toMatchScreenshot: {
            // Both images come from the same machine, so any difference counts;
            // the blur behind a drawer can move a pixel by itself.
            comparatorOptions: { threshold: 0, includeAA: true, allowedMismatchedPixels: 10 },
            // Git-ignored: see AGENTS.md, Tests.
            resolveScreenshotPath: ({ root, arg, ext }: Record<"root" | "arg" | "ext", string>) =>
              `${root}/.vitest/references/${arg}${ext}`,
          },
        },
        instances: [
          {
            browser: "chromium" as const,
            name: "desktop",
            viewport: { width: 1280, height: 800 },
            include: ["src/**/*.browser.test.tsx"],
            exclude: ["**/*.phone.browser.test.tsx", "**/*.screenshot.browser.test.tsx"],
          },
          {
            browser: "chromium" as const,
            name: "phone",
            viewport: { width: 390, height: 844 },
            include: ["src/**/*.phone.browser.test.tsx"],
            provider: playwright({ contextOptions: { hasTouch: true, isMobile: true } }),
          },
          {
            browser: "chromium" as const,
            name: "screenshots",
            viewport: { width: 720, height: 600 },
            include: ["src/**/*.screenshot.browser.test.tsx"],
          },
        ],
      },
    },
  };
}
