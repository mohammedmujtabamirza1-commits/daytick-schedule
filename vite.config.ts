import fs from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'

/**
 * Injects the exact relative paths of all built assets into dist/sw.js
 * so offline caching works cleanly on both root domains (Vercel)
 * and repository subpaths (GitHub Pages).
 */
function pwaRelativePrecachePlugin(): Plugin {
  let outDir = 'dist'
  const builtFiles = new Set<string>()

  return {
    name: 'pwa-relative-precache',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir
    },
    generateBundle(_options, bundle) {
      for (const fileName of Object.keys(bundle)) {
        if (fileName === 'sw.js' || fileName.endsWith('.map')) continue
        builtFiles.add(`./${fileName.replace(/^\/+/, '')}`)
      }
    },
    closeBundle() {
      const swPath = path.resolve(outDir, 'sw.js')
      if (!fs.existsSync(swPath)) return

      const baseAssets = [
        './',
        './index.html',
        './manifest.json',
        './icons/icon.svg',
        './icons/icon-192.png',
        './icons/icon-512.png',
        './icons/icon-maskable-512.png',
      ]

      const allAssets = Array.from(new Set([...baseAssets, ...builtFiles]))
      const buildVersion = Date.now().toString(36)

      let swCode = fs.readFileSync(swPath, 'utf-8')
      swCode = swCode.replace(
        "const CACHE_NAME = 'daytick-cache-dev';",
        `const CACHE_NAME = 'daytick-cache-${buildVersion}';`
      )
      swCode = swCode.replace(
        /\/\*__PRECACHE_START__\*\/[\s\S]*?\/\*__PRECACHE_END__\*\//,
        JSON.stringify(allAssets, null, 2)
      )

      fs.writeFileSync(swPath, swCode, 'utf-8')
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), pwaRelativePrecachePlugin()],
})
