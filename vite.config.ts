import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

const BASE_PATH = process.env.GITHUB_PAGES === 'true' ? '/starlight-storybook/' : '/';

export default defineConfig({
  base: BASE_PATH,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      registerType: 'prompt',
      injectManifest: {
        // 排除 .m4a，避免 Workbox precache 以 200 回應破壞 iOS Safari Range 206 音檔播放
        globPatterns: ['**/*.{js,css,html,svg,png,webp,ico}'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
      },
      manifest: {
        name: '星光故事書',
        short_name: '星光故事書',
        description: '低刺激互動繪本與爸爸睡前聲音陪伴',
        theme_color: '#1e294b',
        background_color: '#141c36',
        display: 'standalone',
        orientation: 'any',
        lang: 'zh-TW',
        icons: [
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
    }),
  ],
});
