import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// ⚠️ IMPORTANT: Replace `your-username` and `mental-math` if your repo name differs
export default defineConfig({
  plugins: [react()],
  base: '/mental-math/',
})
