/// <reference types="vitest/config" />
import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const MEDIAPIPE_PKG = 'node_modules/@mediapipe/tasks-vision';
/** Versioned so a library upgrade never pairs new loader code with a cached old engine. */
const MEDIAPIPE_WASM_DIR = `/mediapipe/wasm-${(JSON.parse(readFileSync(`${MEDIAPIPE_PKG}/package.json`, 'utf8')) as { version: string }).version}`;

/**
 * Serves (dev) and emits (build) MediaPipe's on-device vision engine at MEDIAPIPE_WASM_DIR, so the
 * camera features never depend on a third-party CDN at the venue. Models live in public/mediapipe.
 */
function mediapipeWasm(): Plugin {
  const dir = `${MEDIAPIPE_PKG}/wasm`;
  const files: Record<string, string> = {
    'vision_wasm_internal.js': 'text/javascript',
    'vision_wasm_internal.wasm': 'application/wasm',
  };
  return {
    name: 'mediapipe-wasm',
    configureServer(server) {
      server.middlewares.use(MEDIAPIPE_WASM_DIR, (req, res, next) => {
        const name = (req.url ?? '').split('?')[0]!.replace(/^\//, '');
        const type = files[name];
        if (!type) return next();
        res.setHeader('Content-Type', type);
        res.end(readFileSync(`${dir}/${name}`));
      });
    },
    generateBundle() {
      for (const name of Object.keys(files)) {
        this.emitFile({ type: 'asset', fileName: `${MEDIAPIPE_WASM_DIR.slice(1)}/${name}`, source: readFileSync(`${dir}/${name}`) });
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), mediapipeWasm()],
  define: { __MEDIAPIPE_WASM_DIR__: JSON.stringify(MEDIAPIPE_WASM_DIR) },
  build: { manifest: true },
  test: {
    environment: 'node',
    setupFiles: ['tests/setup.ts'],
    include: ['tests/unit/**/*.test.{ts,tsx}', 'tests/rules/**/*.test.ts'],
  },
});
