
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3011,
    host: true,
    https: {} as any // Enable HTTPS with self-signed certificates
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true
  }
});
