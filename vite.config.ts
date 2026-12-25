/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Rutas relativas: funciona en la raíz de un dominio y en usuario.github.io/repositorio/.
  base: './',
  plugins: [react()],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1400,
    rollupOptions: {
      output: {
        // El motor 3D va en trozos propios: la interfaz aparece antes y el navegador los cachea por separado.
        manualChunks(id) {
          // Ayudantes internos de Vite/Rollup: con la interfaz, no dentro del motor 3D.
          if (id.includes('vite/preload-helper') || id.includes('commonjsHelpers')) return 'react';
          if (!id.includes('node_modules')) return undefined;
          if (/[\\/]node_modules[\\/](react|react-dom|scheduler|zustand|use-sync-external-store)[\\/]/.test(id)) return 'react';
          if (/[\\/]node_modules[\\/]three[\\/]/.test(id)) return 'three';
          if (/[\\/]node_modules[\\/](@react-three|camera-controls|three-stdlib|three-mesh-bvh|troika|maath|@monogrid|detect-gpu|postprocessing|n8ao)/.test(id)) return 'r3f';
          return undefined;
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
