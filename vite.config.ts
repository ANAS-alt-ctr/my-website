import { defineConfig, loadEnv } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Load env file based on `mode` in the current working directory.
  // Set the third parameter to '' to load all env regardless of the `VITE_` prefix.
  const env = loadEnv(mode, (process as any).cwd(), '');

  return {
    plugins: [
      react(),
      basicSsl(),
      VitePWA({
        registerType: 'autoUpdate',
        manifest: {
          name: 'Organise Karo',
          short_name: 'OrganiseKaro',
          description: 'Your personal organization assistant',
          theme_color: '#4b4141',
          background_color: '#ffffff',
          display: 'standalone',
          start_url: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png'
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png'
            }
          ]
        }
      })
    ],
    define: {
      // Define global constants replacement.
      // This allows the code to use process.env.API_KEY as mandated,
      // while pulling the value from VITE_API_KEY or API_KEY in the Netlify environment.
      'process.env.API_KEY': JSON.stringify(env.VITE_API_KEY || env.API_KEY || 'AIzaSyB1hibvpJ_E5BlZUzWCd0Csehd9LFyD5Jk'),
      // Polyfill simple process.env checks if any other libraries rely on it
      'process.env': {},
    }
  };
});