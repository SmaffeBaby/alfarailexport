import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const {
    DEV_API_URL = 'http://127.0.0.1:3011',
    DEV_SUPABASE_URL = 'http://127.0.0.1:56421',
  } = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [
      tailwindcss(),
      tanstackRouter({ target: 'react', tmpDir: './src/.tanstack/tmp' }),
      react(),
    ],
    server: {
      host: '127.0.0.1',
      port: 3010,
      strictPort: true,
      proxy: {
        '/api': DEV_API_URL,
        '^/supabase/storage/v1/object/(public/)?site-images/': {
          target: DEV_SUPABASE_URL,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/supabase(?=\/|$)/, ''),
          configure: (proxy) => {
            proxy.on('proxyRes', (response) => {
              response.headers['content-security-policy'] = 'sandbox'
              response.headers['x-content-type-options'] = 'nosniff'
            })
          },
        },
        '^/supabase/(auth|rest)/v1/': {
          target: DEV_SUPABASE_URL,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/supabase(?=\/|$)/, ''),
        },
      },
    },
  }
})
