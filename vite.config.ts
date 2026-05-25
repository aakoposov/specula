import { defineConfig } from 'vite'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [

    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: [

      { find: '@', replacement: path.resolve(__dirname, './src') },

      { find: /^figma:asset\/(.*)$/, replacement: path.resolve(__dirname, './src/imports/$1') },
    ],
  },


  assetsInclude: ['**/*.svg', '**/*.csv'],


  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
    watch: {
      ignored: ['**/backend/venv/**', '**/node_modules/**'],
    },
  },
})
