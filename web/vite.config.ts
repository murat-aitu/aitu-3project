import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// BASE_PATH задаёт подпапку для GitHub Pages (например /aitu-3project/); локально пусто.
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [react()],
})
