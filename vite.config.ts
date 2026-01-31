import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// PDF dosyalarını doğru MIME type ile servis etmek için özel plugin
const pdfPlugin = (): any => {
  return {
    name: 'pdf-plugin',
    configureServer(server: any) {
      server.middlewares.use((req: any, res: any, next: any) => {
        if (req.url && req.url.endsWith('.pdf')) {
          res.setHeader('Content-Type', 'application/pdf');
          res.setHeader('Content-Disposition', 'inline');
        }
        next();
      });
    }
  };
};

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), pdfPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    // Production optimizations
    sourcemap: false,
    minify: 'terser', // More aggressive minification for production
    terserOptions: {
      compress: {
        drop_console: true, // Remove console.logs in production
        drop_debugger: true,
        pure_funcs: ['console.log', 'console.debug', 'console.info']
      }
    },
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          supabase: ['@supabase/supabase-js'],
          ui: ['@mui/material', '@mui/icons-material', '@emotion/react', '@emotion/styled'],
          forms: ['react-hook-form', '@hookform/resolvers', 'zod']
        },
        // Asset naming for better caching
        assetFileNames: (assetInfo) => {
          const info = assetInfo.name?.split('.');
          const ext = info?.[info.length - 1];
          
          // Favicon dosyaları root'ta kalmalı
          if (/^(favicon|apple-touch-icon|android-chrome|site\.webmanifest).*$/i.test(assetInfo.name || '')) {
            return `[name][extname]`;
          }
          
          if (/\.(png|jpe?g|svg|gif|webp|ico)$/i.test(assetInfo.name || '')) {
            return `assets/images/[name]-[hash][extname]`;
          } else if (/\.pdf$/i.test(assetInfo.name || '')) {
            return `assets/documents/[name]-[hash][extname]`;
          } else if (/\.css$/i.test(assetInfo.name || '')) {
            return `assets/css/[name]-[hash][extname]`;
          }
          return `assets/[name]-[hash][extname]`;
        }
      }
    },
    chunkSizeWarningLimit: 1000,
    // Optimize assets
    assetsInlineLimit: 4096, // Inline assets smaller than 4kb
    cssCodeSplit: true, // Split CSS for better caching
  },
  server: {
    port: 5173,
    strictPort: true,
    fs: {
      // PDF dosyalarının erişimine izin ver
      allow: ['..']
    }
  },
  // PDF dosyalarının doğru MIME type ile servis edilmesi
  assetsInclude: ['**/*.pdf'],
  optimizeDeps: {
    exclude: ['lucide-react'],
    include: ['react', 'react-dom', 'react-router-dom']
  },
});
