import { resolve } from 'node:path'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import type { Plugin } from 'vite'

const PRODUCTION_CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "connect-src 'self' https://staticimgly.com",
  "worker-src 'self' blob:"
].join('; ')

/** 開發時保留 Vite HMR 所需來源；打包時替換為嚴格 CSP */
function productionCsp(): Plugin {
  return {
    name: 'joysnap-production-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(/content="default-src[^"]*"/, `content="${PRODUCTION_CSP}"`)
    }
  }
}

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
    build: {
      rollupOptions: {
        input: { index: resolve(__dirname, 'electron/main/index.ts') }
      }
    }
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
    build: {
      rollupOptions: {
        input: { index: resolve(__dirname, 'electron/preload/index.ts') }
      }
    }
  },
  renderer: {
    root: __dirname,
    plugins: [react(), tailwindcss(), productionCsp()],
    // cross-origin isolation：讓 WASM 可使用 SharedArrayBuffer／多執行緒
    server: {
      headers: {
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Embedder-Policy': 'credentialless'
      }
    },
    resolve: {
      alias: { '@': resolve(__dirname, 'src') }
    },
    build: {
      rollupOptions: {
        input: { index: resolve(__dirname, 'index.html') }
      }
    }
  }
})
