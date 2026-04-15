import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import pkg from './package.json'

// https://vite.dev/config/
export default defineConfig({
  base: process.env.WITH_BASE === 'true' ?  `/${pkg.name}/` : '/',
  plugins: [vue()],
})
