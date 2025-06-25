import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'
import path from 'path'
import { viteStaticCopy } from 'vite-plugin-static-copy'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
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
    plugins: [
      react(),
      viteStaticCopy({
        targets: [
          {
            src: 'src/data',
            dest: './'
          }
        ]
      })
    ],
    server: {
      host: '0.0.0.0', // Allow access from any IP
      allowedHosts: [
        '192.168.50.108.nip.io',
        'www.wordsmithrpg.com',
        'wordsmithrpg.com',
        'localhost',
        '127.0.0.1'
      ],
      cors: {
        origin: [
          'https://192.168.50.108.nip.io',
          'http://192.168.50.108.nip.io',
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
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, Accept, Origin, X-Requested-With',
        'Cross-Origin-Opener-Policy': 'unsafe-none',
        'Cross-Origin-Embedder-Policy': 'unsafe-none'
      }
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            // Split React and React DOM into separate chunks
            'react-core': ['react', 'react-dom'],
            // Split React Router into its own chunk
            'react-router': ['react-router-dom'],
            // Bundle all MUI and Emotion packages together
            'mui-bundle': ['@mui/material', '@mui/icons-material', '@emotion/react', '@emotion/styled', '@mui/x-charts'],
            // Keep charts separate
            'charts': ['chart.js', 'react-chartjs-2'],
            // Keep Google-related packages together
            'google': ['@react-oauth/google', 'google-auth-library', 'gapi-script'],
            // Split utility libraries
            'utils': ['date-fns', 'uuid']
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
