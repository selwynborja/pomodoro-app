import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Relative asset paths let the built app load from Electron's file:// URL.
  base: './',
  plugins: [react(), tailwindcss()],
});
