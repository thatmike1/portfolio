import { defineConfig } from "vite";
import { devtools } from "@tanstack/devtools-vite";

import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";

import viteReact from "@vitejs/plugin-react";

const config = defineConfig({
    resolve: { tsconfigPaths: true },
    // two dev servers in one checkout corrupt each other's optimised deps, so a
    // second one names its own cache: VITE_CACHE_DIR=/tmp/vite-b pnpm exec vite dev --port 3101
    cacheDir: process.env.VITE_CACHE_DIR || "node_modules/.vite",
    // nitro() is what makes the build deployable: it auto-detects the host
    // (vercel in CI, node-server locally) and emits the right output format.
    // one console event stream per sample would exhaust the browser's HTTP/1.1 connections
    plugins: [devtools({ consolePiping: { enabled: false } }), tanstackStart(), nitro(), viteReact()],
});

export default config;
