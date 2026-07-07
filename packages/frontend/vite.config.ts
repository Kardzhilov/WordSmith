import { defineConfig, loadEnv, type Plugin, type PluginOption, type UserConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import fs from 'fs'
import path from 'path'
import { viteStaticCopy } from 'vite-plugin-static-copy'

/**
 * Vite 8 does not transform JSON files into JS modules in dev mode,
 * causing Firefox to block them due to MIME type mismatch (application/json
 * instead of application/javascript). This plugin adds a middleware that
 * intercepts JSON ?import requests and wraps them as ES modules.
 */
function jsonModulePlugin(): Plugin {
  return {
    name: 'json-module-fix',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url ?? ''
        if (/\.json\?.*import/.test(url) || /\.json\?import$/.test(url)) {
          const cleanPath = url.replace(/\?.*$/, '')
          const filePath = path.resolve(process.cwd(), cleanPath.slice(1))
          if (fs.existsSync(filePath)) {
            const content = fs.readFileSync(filePath, 'utf-8')
            const code = `export default ${content}`
            res.setHeader('Content-Type', 'text/javascript')
            res.setHeader('Cache-Control', 'no-cache')
            res.end(code)
            return
          }
        }
        next()
      })
    },
  }
}

/**
 * Serve generated docs-processed/ files in dev mode.
 *
 * Vite 8 skips gitignored directories when serving public/ assets,
 * so docs-processed/ (which is in .gitignore) needs an explicit
 * middleware to be served during development.
 */
function docsProcessedPlugin(): Plugin {
  const MIME: Record<string, string> = { '.md': 'text/markdown', '.json': 'application/json' }
  return {
    name: 'serve-docs-processed',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = (req.url ?? '').replace(/\?.*$/, '')
        if (!url.startsWith('/docs-processed/')) return next()
        const filePath = path.join(process.cwd(), 'public', url)
        if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) return next()
        const ext = path.extname(filePath)
        res.setHeader('Content-Type', MIME[ext] ?? 'application/octet-stream')
        res.setHeader('Cache-Control', 'no-cache')
        fs.createReadStream(filePath).pipe(res)
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }): UserConfig => {
  // Load env variables from .env file
  const env = loadEnv(mode, process.cwd(), '')
  
  // Load secret variables from .secrets file if it exists
  const secretsPath = path.resolve(process.cwd(), '.secrets')
  if (fs.existsSync(secretsPath)) {
    const secretsContent = fs.readFileSync(secretsPath, 'utf-8')
    const secrets = secretsContent
      .split('\n')
      .filter(line => line.trim() && !line.startsWith('#'))
      .reduce((acc: Record<string, string>, line: string) => {
        const [key, ...valueParts] = line.split('=')
        const value = valueParts.join('=').trim().replace(/^['"]|['"]$/g, '')
        if (key && value) {
          acc[key.trim()] = value
          // Also add to process.env for loadEnv to pick it up
          process.env[key.trim()] = value
        }
        return acc
      }, {})
    
    // Merge secrets with env
    Object.assign(env, secrets)
  } else {
    console.warn('No .secrets file found. Using default empty credentials from .env')
  }

  return {
    plugins: ([
      docsProcessedPlugin(),
      jsonModulePlugin(),
      react(),
      viteStaticCopy({
        targets: [
          {
            src: 'src/data',
            dest: './'
          }
        ]
      }),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.ico', 'feather-pen.png', 'icons/favicon-16x16.png', 'icons/favicon-32x32.png'],
        manifest: {
          name: 'WordSmith — TTRPG Companion',
          short_name: 'WordSmith',
          description: 'A TTRPG companion app for character management, party tracking, and game mastering.',
          theme_color: '#2a7a6e',
          background_color: '#f5f0e8',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/icons/android-chrome-192x192.png',
              sizes: '192x192',
              type: 'image/png',
            },
            {
              src: '/icons/android-chrome-512x512.png',
              sizes: '512x512',
              type: 'image/png',
            },
            {
              src: '/icons/android-chrome-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
          shortcuts: [
            {
              name: 'Characters',
              short_name: 'Characters',
              description: 'Jump to your character roster',
              url: '/characters',
              icons: [{ src: '/icons/android-chrome-192x192.png', sizes: '192x192' }],
            },
            {
              name: 'Party',
              short_name: 'Party',
              description: 'Open the active party screen',
              url: '/characters/party',
              icons: [{ src: '/icons/android-chrome-192x192.png', sizes: '192x192' }],
            },
            {
              name: 'Game Master',
              short_name: 'GM',
              description: 'Open Game Master tools',
              url: '/game-master',
              icons: [{ src: '/icons/android-chrome-192x192.png', sizes: '192x192' }],
            },
            {
              name: 'Rules',
              short_name: 'Rules',
              description: 'Browse the rules reference',
              url: '/rules',
              icons: [{ src: '/icons/android-chrome-192x192.png', sizes: '192x192' }],
            },
          ],
        },
        workbox: {
          // New SW takes over immediately on install
          clientsClaim: true,
          skipWaiting: true,
          globPatterns: ['**/*.{js,css,html,ico,svg,woff2}'],
          // Exclude large docs images from precaching — cache them lazily at runtime
          globIgnores: ['docs/_images/**', 'docs-processed/_images/**'],
          // Pre-cache rules docs for offline reading
          additionalManifestEntries: [],
          runtimeCaching: [
            {
              // Cache pre-processed rules markdown files for offline access
              urlPattern: /\/docs-processed\/.*\.md$/,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'rules-docs',
                expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 * 30 },
              },
            },
            {
              // Lazily cache docs images (accessed via rules pages)
              urlPattern: /\/docs-processed\/_images\/.*/,
              handler: 'CacheFirst',
              options: {
                cacheName: 'docs-images',
                expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 * 30 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
          ],
        },
      }),
    ] as PluginOption[]),
    server: {
      host: '0.0.0.0', // Allow access from any IP
      allowedHosts: true,
      proxy: {
        '/api': {
          target: process.env.VITE_API_PROXY_TARGET ?? 'http://localhost:3000',
          changeOrigin: true,
        },
      },
      cors: {
        origin: [
          'https://192.168.50.24.nip.io',
          'http://192.168.50.24.nip.io',
          'https://www.wordsmithrpg.com',
          'http://www.wordsmithrpg.com',
          'https://wordsmithrpg.com',
          'http://wordsmithrpg.com'
        ],
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'Origin', 'X-Requested-With']
      },
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, Accept, Origin, X-Requested-With'
      }
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            const chunks: Record<string, string[]> = {
              'react-core': ['react', 'react-dom'],
              'react-router': ['react-router-dom'],
              'mui-bundle': ['@mui/material', '@mui/icons-material', '@emotion/react', '@emotion/styled', '@mui/x-charts'],
              'charts': ['chart.js', 'react-chartjs-2'],
              'utils': ['date-fns', 'uuid']
            }
            for (const [name, deps] of Object.entries(chunks)) {
              if (deps.some(dep => id.includes(`node_modules/${dep}/`))) {
                return name
              }
            }
          }
        }
      }
    },
    define: {
      // Make env variables available to the client-side code
      // This will expose all variables with VITE_ prefix
      ...Object.keys(env).reduce((acc: Record<string, string>, key: string) => {
        if (key.startsWith('VITE_')) {
          acc[`import.meta.env.${key}`] = JSON.stringify(env[key])
        }
        return acc
      }, {})
    }
  }
})
