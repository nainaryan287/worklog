import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig({ plugins: [react(), tailwind(), VitePWA({ registerType: 'autoUpdate', manifest: {
  name: 'Worklog', short_name: 'Worklog', display: 'standalone', background_color: '#0B0D0E', theme_color: '#0B0D0E',
  icons: [192, 512].map(s => ({ src: `icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png' })) } })] })
