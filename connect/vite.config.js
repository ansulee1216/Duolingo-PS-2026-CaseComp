import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import designTool, { dsrcBabelPlugin } from './design-tool/plugin.js';

export default defineConfig(({ command }) => ({
  plugins: [
    react(command === 'serve' ? { babel: { plugins: [dsrcBabelPlugin] } } : {}),
    command === 'build' && viteSingleFile(),
    designTool(),
  ],
  build: { assetsInlineLimit: 100000000 },
  // Avatar portraits live in the repo-level public/ folder, shared with the Duos page
  server: { fs: { allow: ['..'] } },
}));
