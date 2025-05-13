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
      allowedHosts: [
        '192.168.50.77.nip.io',
        'https://www.wordsmithrpg.com/',
        'http://www.wordsmithrpg.com',
        'www.wordsmithrpg.com',
        'wordsmithrpg.com'
      ]
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            'vendor': [
              'react',
              'react-dom',
              'react-router-dom',
              '@mui/material',
              '@emotion/react',
              '@emotion/styled'
            ],
            'charts': [
              'chart.js',
              'react-chartjs-2'
            ],
            'google': [
              '@react-oauth/google',
              'google-auth-library',
              'gapi-script'
            ]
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
