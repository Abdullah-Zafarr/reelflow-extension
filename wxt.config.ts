import { defineConfig } from 'wxt';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  vite: () => ({
    plugins: [tailwindcss()],
  }),
  manifest: {
    name: 'Background Play for Instagram Reels - Mini Player, Speed & Progress Bar',
    short_name: 'Reels BG Play',
    description:
      'Keep Instagram Reels playing across tabs (DM-safe). Adds a floating Picture-in-Picture mini player, seek bar, and ±0.25x speed.',
    version: '1.0.0',
    permissions: ['storage'],
    icons: {
      16: 'icon/16.png',
      48: 'icon/48.png',
      128: 'icon/128.png',
    },
    action: {
      default_title: 'Background Play for Instagram Reels',
      default_icon: {
        16: 'icon/16.png',
        48: 'icon/48.png',
        128: 'icon/128.png',
      },
    },
  },
});
